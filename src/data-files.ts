// Where the three saved lists (stations, station ADA status, elevator inventory) are read from.
//
// They ship in data/. A server that refreshes its own copy (mcp.beta.nyc does, every night, with
// scripts/refresh-data-dir.mjs) sets MTA_DATA_DIR to that folder. The three files are one set: the
// two data.ny.gov files are joined to the station list when they are made, so a set is used whole
// or not at all. A set that is missing, unreadable, too small or older than the bundled one is
// passed over, with a line on stderr, and the bundled set answers. This makes no network request.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const DATA_FILES = {
  stations: { file: "stations.json", rows: "stations" },
  station_ada: { file: "station_ada.json", rows: "stations" },
  equipment: { file: "equipment.json", rows: "equipment" },
} as const;

type Name = keyof typeof DATA_FILES;
type DataSet = Record<Name, any>;

/** The smallest share of the bundled rows a refreshed file may have. */
const MIN_SHARE = 0.9;

const NAMES = Object.keys(DATA_FILES) as Name[];
const BUNDLED_DIR = fileURLToPath(new URL("../data/", import.meta.url));

const pulledAt = (d: any): number => Date.parse(d?.source?.data_pulled_at ?? d?.generated_at ?? "");

function readSet(dir: string): DataSet {
  return Object.fromEntries(
    NAMES.map((n) => [n, JSON.parse(readFileSync(join(dir, DATA_FILES[n].file), "utf8"))])
  ) as DataSet;
}

/** Why a refreshed set must not be used, or null when it may. */
export function whyNot(set: DataSet, bundled: DataSet): string | null {
  for (const n of NAMES) {
    const { file, rows } = DATA_FILES[n];
    const got = set[n]?.[rows];
    if (!Array.isArray(got)) return `${file} has no list of ${rows}`;
    const had = bundled[n][rows].length;
    if (got.length < had * MIN_SHARE) return `${file} has ${got.length} rows; the bundled copy has ${had}`;
    const at = pulledAt(set[n]);
    if (Number.isNaN(at)) return `${file} has no readable date`;
    if (at < pulledAt(bundled[n])) return `${file} is older than the bundled copy`;
  }
  if (set.stations.route_membership !== true) return "stations.json has no routes";
  return null;
}

export function loadData(
  dir: string | undefined = process.env.MTA_DATA_DIR,
  log: (line: string) => void = (line) => process.stderr.write(`mta-mcp data: ${line}\n`)
): { set: DataSet; from: "bundled" | "refreshed" } {
  const bundled = readSet(BUNDLED_DIR);
  if (!dir) return { set: bundled, from: "bundled" };
  let why: string | null;
  try {
    const set = readSet(dir);
    why = whyNot(set, bundled);
    if (why === null) return { set, from: "refreshed" };
  } catch (e) {
    why = e instanceof Error ? e.message : String(e);
  }
  log(`MTA_DATA_DIR not used, answering from the bundled copy: ${why}`);
  return { set: bundled, from: "bundled" };
}

export const DATA = loadData().set;
