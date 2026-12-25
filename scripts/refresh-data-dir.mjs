#!/usr/bin/env node
// Refresh the three saved lists into a folder outside the repository, for a server that reads them
// from MTA_DATA_DIR (src/data-files.ts). mcp.beta.nyc runs this every night.
//
//   npm run build && node scripts/refresh-data-dir.mjs /path/to/folder
//
// It makes three requests, one after the other: MTA's static subway GTFS, then the two data.ny.gov
// data sets. It never touches MTA's live feeds, and nothing in data/ here changes. The new files are
// made in a side folder and pass the same checks the server makes before they replace the old ones,
// so a failed or half-empty download leaves the last good set in place.
// The last line printed is one line for a report. Exit: 0 replaced, 1 kept the old set, 2 usage.

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

/** Run the two update scripts into `out`. */
function pull(out) {
  for (const script of ["update-stations.mjs", "update-accessibility-data.mjs"]) {
    execFileSync(process.execPath, [join(HERE, script), "--out-dir", out], {
      stdio: ["ignore", "ignore", "inherit"],
      timeout: 5 * 60_000,
    });
  }
}

export async function refreshInto(dir, pullInto = pull) {
  const { DATA_FILES, loadData } = await import("../dist/data-files.js");
  const target = resolve(dir);
  mkdirSync(target, { recursive: true });
  const work = mkdtempSync(join(target, ".new-"));
  try {
    pullInto(work);
    let why = null;
    const { set, from } = loadData(work, (line) => (why = line.split(": ").slice(1).join(": ")));
    if (from !== "refreshed") throw new Error(why);
    const missing = set.station_ada.coverage?.missing_from_dataset?.length ?? 0;
    if (missing > 25) throw new Error(`${missing} stations have no accessibility row`);
    for (const { file } of Object.values(DATA_FILES)) renameSync(join(work, file), join(target, file));
    return `OK (${set.stations.count} stations, ${set.equipment.count} elevators and escalators)`;
  } finally {
    // Only the side folder this run made.
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir || dir.startsWith("-")) {
    process.stderr.write("usage: node scripts/refresh-data-dir.mjs /path/to/folder\n");
    process.exit(2);
  }
  try {
    process.stdout.write(`mta lists: ${await refreshInto(dir)}\n`);
  } catch (err) {
    process.stdout.write(`mta lists: FAIL (${String(err.message).split("\n")[0]}; old lists kept)\n`);
    process.exit(1);
  }
}
