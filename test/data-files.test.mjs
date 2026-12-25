import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DATA_DIR } from "../scripts/data-checksums.mjs";
import { refreshInto } from "../scripts/refresh-data-dir.mjs";
import { text } from "../scripts/update-accessibility-data.mjs";
import { DATA_FILES, loadData } from "../dist/data-files.js";

// A refreshed copy of the saved lists, outside the repository (MTA_DATA_DIR). No network.

const read = (dir, f) => JSON.parse(readFileSync(join(dir, f), "utf8"));

/** A folder holding a copy of the bundled lists, one day newer, after `change`. */
function copyOfData(change = {}) {
  const dir = mkdtempSync(join(tmpdir(), "mta-data-"));
  fill(dir, change);
  return dir;
}
function fill(dir, change = {}) {
  for (const { file } of Object.values(DATA_FILES)) {
    const d = read(DATA_DIR, file);
    const later = (t) => new Date(Date.parse(t) + 86_400_000).toISOString();
    d.generated_at = later(d.generated_at);
    if (d.source) d.source.data_pulled_at = later(d.source.data_pulled_at);
    change[file]?.(d);
    writeFileSync(join(dir, file), JSON.stringify(d));
  }
}
function load(dir) {
  const lines = [];
  const r = loadData(dir, (l) => lines.push(l));
  return { ...r, log: lines.join("\n") };
}

test("with no MTA_DATA_DIR the bundled lists answer, quietly", () => {
  const r = load(undefined);
  assert.equal(r.from, "bundled");
  assert.equal(r.log, "");
});

test("a refreshed copy is used, all three files of it", () => {
  const dir = copyOfData({ "stations.json": (d) => (d.stations[0].stop_name = "Renamed St") });
  const r = load(dir);
  assert.equal(r.from, "refreshed");
  assert.equal(r.set.stations.stations[0].stop_name, "Renamed St");
  assert.equal(r.set.equipment.source.data_pulled_at, read(dir, "equipment.json").source.data_pulled_at);
  rmSync(dir, { recursive: true });
});

test("a bad refreshed copy is passed over whole, and the log says why", () => {
  const cases = [
    [{ "equipment.json": (d) => (d.equipment = d.equipment.slice(0, 100)) }, /equipment\.json has 100 rows/],
    [{ "stations.json": (d) => (d.generated_at = "2020-01-01T00:00:00Z") }, /stations\.json is older than the bundled copy/],
    [{ "station_ada.json": (d) => (d.source.data_pulled_at = "soon") }, /no readable date/],
    [{ "station_ada.json": (d) => delete d.stations }, /no list of stations/],
    [{ "stations.json": (d) => (d.route_membership = false) }, /has no routes/],
  ];
  for (const [change, why] of cases) {
    const dir = copyOfData(change);
    const r = load(dir);
    assert.equal(r.from, "bundled");
    assert.match(r.log, why);
    assert.equal(r.set.stations.generated_at, read(DATA_DIR, "stations.json").generated_at, "no mix of old and new files");
    rmSync(dir, { recursive: true });
  }
  assert.equal(load("/no/such/folder").from, "bundled");
  const broken = copyOfData();
  writeFileSync(join(broken, "equipment.json"), "{ half a fi");
  assert.equal(load(broken).from, "bundled");
  rmSync(broken, { recursive: true });
});

test("a refresh replaces the old set only when the new one passes", async () => {
  const dir = copyOfData();
  const before = readFileSync(join(dir, "equipment.json"), "utf8");
  await assert.rejects(
    refreshInto(dir, (work) => fill(work, { "equipment.json": (d) => (d.equipment = []) })),
    /equipment\.json has 0 rows/
  );
  await assert.rejects(refreshInto(dir, () => { throw new Error("data.ny.gov returned 503"); }), /503/);
  assert.equal(readFileSync(join(dir, "equipment.json"), "utf8"), before, "the last good set is still there");

  const line = await refreshInto(dir, (work) => fill(work, { "stations.json": (d) => (d.stations[0].stop_name = "New Name") }));
  assert.match(line, /^OK \(496 stations, \d+ elevators and escalators\)$/);
  assert.equal(read(dir, "stations.json").stations[0].stop_name, "New Name");
  assert.deepEqual(readdirSync(dir).filter((f) => f.startsWith(".new-")), [], "no side folder left behind");
  rmSync(dir, { recursive: true });
  assert.equal(existsSync(join(DATA_DIR, "SHA256SUMS")), true);
});

test('data.ny.gov\'s "NaN" in an empty text field is not a note from MTA', () => {
  assert.equal(text("NaN"), null);
  assert.equal(text(" "), null);
  assert.equal(text("Uptown only"), "Uptown only");
  for (const s of read(DATA_DIR, "station_ada.json").stations) assert.notEqual(s.ada_notes, "NaN");
});
