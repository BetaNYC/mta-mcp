# Tool reference

Every tool, every parameter, and every field in every answer. The
[README](../README.md#tools-reference) has the short version with examples.
Elevators and escalators have their own page:
[docs/accessibility.md](accessibility.md).

This page describes the code in `src/tools.ts` and `src/mta.ts`. If the two
ever disagree, the code is right and this page needs fixing.

## Rules that apply to every tool

- **Unknown parameters are rejected.** A misspelled parameter returns an error
  naming it and listing the accepted ones. It is never silently ignored.
- **Dates are `YYYY-MM-DD`** and read as a full day in New York time
  (midnight to midnight, America/New_York). A day that does not exist, such
  as `2026-02-30`, is an error.
- **A `route_id` must be one the bundled station list knows.** A route no
  station is served by (`"T"`, `"SIR"`, `"ZZZ"`) is an error that lists the
  known ids, so a typo can't read as "no alerts". `"SIR"` points to `"SI"`.
- **The feeds keep no history.** MTA's feeds list only what is live now. For
  a date before the feed's own day, `check_route_on_date` gives
  `disrupted: null` rather than `false`. All three date tools add a
  `past_date_note`, even when they found something: what ended is gone.
- **Answers are compact JSON,** one line with no indentation, to save tokens.
  In a sample of four answers from the fixtures, that cut 13 to 34 percent of
  the characters.
- **Errors come back as text starting with `Error:`,** with `isError: true`:
  one plain sentence on what went wrong and what to try. A wrong argument is
  named (`'date' is required`). When MTA's feed fails, the sentence says whether
  it timed out, could not be reached, or answered with an HTTP error, and what
  to do; MTA's own response follows after "The source said:", cut to 500
  characters. No stack trace is ever included.
- **Every tool is marked read-only.** Each carries MCP `annotations` with a
  `title`, `readOnlyHint: true`, and `openWorldHint`: `true` for the three
  tools that read MTA's live feeds, `false` for `resolve_station`, which reads
  only the bundled snapshots. An app can use these to skip asking before a call.
- **Nothing is fetched until a tool is called,** and a fetched feed is reused
  for 60 seconds. See [Responsible use](../README.md#responsible-use).

These rules, and the provenance below, are for the four MTA tools.
[`whats_changed`, `about_betanyc` and `about_data`](#whats_changed-about_betanyc-and-about_data) answer
in plain text with `structuredContent` and never fetch.

## Provenance on every answer

Every tool that reads a live feed adds these fields:

| Field | Meaning |
|---|---|
| `fetched_at` | When the feed was downloaded from MTA (ISO 8601, UTC). A cached answer shows the original download time |
| `feed_timestamp` | The feed's own timestamp, in epoch seconds, if it has one. Service alerts do. The elevator feeds don't, so it's `null` there |
| `feed_timestamp_iso` | The same, as ISO 8601 |
| `may_not_be_realtime` | Always `true`. MTA publishes no refresh cadence, and the cache alone can add a minute |
| `staleness_note` | The same point, in words, with the cache length |
| `data_source` | The feed or feeds this answer read, with a link: the service-alerts feed, the elevator and escalator feeds, or both |
| `data_provenance` | One entry per source the answer used, feed or bundled file. Each `text` starts "BetaNYC modified this data:", says what BetaNYC did to that source, and names MTA's own feed or file as the official record, the same way `about_data` does. Each entry also has `id` (the `about_data` topic), `source`, `publisher`, `source_url`, `as_of`, `as_of_kind`, `retrieved_at` and `changed_by_betanyc` (`kind: "modified-by-betanyc"` and `detail`) |
| `disclaimer` | That this is unofficial and riders should confirm at mta.info. Required by MTA's terms |

`resolve_station` reads no feed, so it has a `station_data` block instead,
plus `data_source` (the bundled station list and ADA status, with links),
`data_provenance` and `disclaimer`. Its station list is one BetaNYC built
from MTA's GTFS file: each station's `routes` is worked out by BetaNYC, and the
order of the candidates and each `score` are BetaNYC's own ranking.

## Lists come in pages

`get_service_alerts`, `resolve_station` and `get_accessibility_outages` take
`limit` and `offset`:

| Tool | Default `limit` | Maximum |
|---|---|---|
| `get_service_alerts` | 20 | 100 |
| `resolve_station` | 10 | 50 |
| `get_accessibility_outages` | 50 | 200 |

A `limit` over the maximum is an error, not a quiet cut. The counts
(`alert_count`, `disrupting_alert_count`, `match_count`, `outage_count`) always
cover every match, not just the page. Each answer has a `paging` block:
`total`, `returned`, `offset`, `limit`, `next_offset` (`null` on the last
page) and `showing`, a sentence like "Showing 20 of 63 alerts (1 to 20). More
are available: call again with offset 20."

Paging is not stable across feed refreshes: a fetched feed is reused for up
to 60 seconds, so page 2 can come from a newer copy than page 1, and an alert
or outage can move between pages, show up twice, or be skipped. For a full
list, ask for one large page (`limit` up to the maximum) rather than many
small ones.

`check_route_on_date` is not paged: its answer is about one route on one day,
and `disrupted` has to rest on every matching alert.

Answers that use a bundled data.ny.gov snapshot also carry `ada_data` (station
ADA status) or `inventory_data` (the elevator and escalator inventory):
`data_pulled_at`, `source_url`, and a note on what the data does and doesn't
say. Those snapshots are never fetched at runtime. See
[data-sources.md](data-sources.md).

Every answer that uses a bundled snapshot also carries:

| Field | Meaning |
|---|---|
| `snapshot_as_of` | The New York date each snapshot it used was pulled, keyed `stations`, `station_ada`, `equipment`. `null` if the file has no readable date |
| `snapshot_warning` | `null` while every snapshot it used is within its threshold. Otherwise one or two sentences giving each old snapshot's date and age and the command to refresh it, e.g. *"Station accessibility data is from 2026-09-22 (47 days old). Run `npm run accessibility-data` in your mta-mcp folder to refresh."* |

The thresholds are 30 days for `station_ada` and `equipment` and 90 for
`stations`. A file with no readable date always gets a warning. Only the
files an answer actually read are listed: `stations` for every tool except
`get_accessibility_outages` without `stop_id`; `station_ada` whenever a
station is resolved; `equipment` for `get_accessibility_outages` with
`station` or `stop_id`, and for `check_route_on_date` with
`include_accessibility`. An unfiltered or route-only
`get_accessibility_outages` reads none, so its `snapshot_as_of` is `{}`. An
unknown `stop_id` is an error, and its message gives the station list's date
and the refresh command. See
[Keep your data current](../README.md#keep-your-data-current).

## The alert fields

`check_route_on_date` and `get_service_alerts` describe each alert with these
fields. The top-level fields are MTA's, with MTA's values. What BetaNYC works
out from them is in the alert's `betanyc` object, so the two are never mixed
up: MTA's terms say an app must not modify or delete the data, so MTA's values
stay as MTA published them. `about_data` still says "BetaNYC modified this data",
under BetaNYC's own stricter rule; [terms-compliance.md](terms-compliance.md#four-more-obligations-however-this-is-run)
explains both. Before 0.3.0 the `betanyc` fields sat beside MTA's.

| Field | Meaning |
|---|---|
| `entity_id` | MTA's id for the alert. `lmm:planned_work:…` is scheduled work, `lmm:alert:…` is a live incident. Include it in bug reports |
| `alert_type` | MTA's status, like `"Planned - Part Suspended"` |
| `routes` | Every route the alert names |
| `header_text` | MTA's headline, in the English version where MTA gives one (otherwise MTA's first version). Routes appear as `[6]` |
| `description_text` | MTA's longer text, chosen the same way, or `null` |
| `human_readable_active_period` | MTA's own wording for when it applies, like `"Sep 18 - Oct 19, Fri 9:30 PM to Mon 5:00 AM"`. Use this in anything a person reads |
| `affected_stops` | Stations MTA tagged, as `{stop_id, stop_name}`, from `informed_entity`. When you asked about one route, only that route's stops. Empty if MTA tagged none |
| `active_periods` | MTA's raw periods, as `{start, end}` in epoch seconds. A missing `start` or `end` means open-ended |
| `betanyc` | BetaNYC's reading of the alert, not MTA's data. The fields below |

In `betanyc`:

| Field | Meaning |
|---|---|
| `effect` | What the status means for riders, from BetaNYC's table. See [Effects](#effects) |
| `counts_as_disruption` | Whether this alert makes the route "disrupted" |
| `planned` | `true` if the id starts `lmm:planned_work:`. That's an observed pattern, not something MTA documents |
| `alert_type_recognized` | `false` if this server doesn't know that status yet |
| `applies_on_date` | `true` if the alert applies on the date you asked about. `null` if that can't be said: a live alert with no end time, asked about a later date. See below |
| `open_ended` | `true` if MTA gave no end time for the period that reaches your date, or no period at all |
| `date_note` | With `open_ended: true`, a plain sentence saying how the date was read. Otherwise `null` |

An alert is listed for a date if any of its periods overlaps that day in New
York time. A period with no end runs on, and an alert with no periods at all
reaches every date. The
[GTFS-realtime reference](https://gtfs.org/documentation/realtime/reference/#message-timerange)
says a period with no end "ends at plus infinity", that `active_period` is the
"Time when the alert should be shown to the user", and that an alert with no
period "will be shown as long as it appears in the feed". So no end time means
"show it until MTA takes it out of the feed". It does not say the problem will
last. MTA's [own notes](https://github.com/nymta/gtfs-documentation) say
nothing more. MTA does send these: a live "Delays" alert had a start and no
end on 2026-11-19.

So BetaNYC reads an alert with no end time this way:

| The alert | Asked about | `applies_on_date` |
|---|---|---|
| Any alert whose period with an end reaches the date | any date | `true` |
| Planned work (`planned: true`) with no end | any date it reaches | `true`, with a note |
| A live alert with no end | today or earlier | `true`, with a note |
| A live alert with no end | a later date | `null`: current when the feed was read, not a forecast for that date |

"Today" is the day in New York when the feed was read. An alert with
`applies_on_date: null` is still listed, so you can see it. It isn't counted
as a disruption on that date, and it isn't ruled out either.

`affected_stops` deliberately ignores MTA's `affected_stations` field, which
lists the whole route. See [CONTEXT.md](../CONTEXT.md#the-traps-in-vocabulary-terms).

## Effects

| `alert_type` | `effect` | Counts as disruption |
|---|---|---|
| `Planned - Stops Skipped`, `Stops Skipped` | `reduced` | yes |
| `Planned - Part Suspended`, `Part Suspended` | `reduced` | yes |
| `Planned - Suspended` | `reduced` | yes |
| `Reduced Service` | `reduced` | yes |
| `Planned - Reroute` | `changed` | yes |
| `Boarding Change` | `changed` | yes |
| `Special Schedule` | `changed` | yes |
| `Delays`, `Expect Delays` | `delay` | yes |
| `Planned - Express to Local` | `added_at_local_stops` | no |
| `Extra Service` | `added` | no |
| `Station Notice` | `informational` | no |
| `Information Outage` | `informational` | no |
| anything else | `unknown` | yes |

The first 11 statuses were seen in a full feed pull on 2026-09-16. Live
(unplanned) alerts carry the same statuses without the `Planned - ` prefix, so
`Stops Skipped` and `Part Suspended` mean what their planned twins mean. Two
more turned up in a pull on 2026-12-13 ([#34](https://github.com/BetaNYC/mta-mcp/issues/34)):
`Information Outage` is "informational" because trains run and only real-time
arrival information is missing (its text says so), and `Expect Delays` is a
warning that service may slow. MTA's own table has 35, so more will turn up. An `unknown` status also applies to every
station on the route, since we can't trust station tags on a status we don't
understand.

## `check_route_on_date`

Is a route disrupted on a date, optionally at one station?

### Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| `route_id` | string | yes | Route as MTA writes it: `"6"`, `"6X"`, `"A"`, `"SI"` |
| `date` | string | yes | `YYYY-MM-DD` |
| `stop_id` | string | no | GTFS parent-station id. Wins over `station` if you pass both |
| `station` | string | no | Station name, matched among the stations `route_id` serves |
| `include_accessibility` | boolean | no | Also list elevator and escalator outages at the station that day. Needs `stop_id` or `station`. One extra request, so it's off by default |

### How the station is found

- **`stop_id`** is looked up in the bundled station list. An unknown id is an
  error, so a typo can't widen the answer to the whole route.
- **`station`** is matched by name among stations on `route_id` (see
  [resolve_station](#resolve_station) for the scoring). If one station scores
  highest, it's used, even for a partial name: `"14 St"` on the 6 picks
  `14 St-Union Sq`, because no station on the 6 is named exactly `14 St`.
  Check `station.stop_name` in the answer. If two or more tie, or none match,
  you get the non-answer below.

### The answer

| Field | Meaning |
|---|---|
| `route_id`, `date` | What you asked |
| `disrupted` | `true` if any relevant alert counts as a disruption and applies on the date. `null`, neither yes nor no, in three cases: the only such alerts are live ones with no end time and the date is later than today; no alert applies and the date is before the feed's own day, which the live feed cannot show; or the route does not serve the station and no alert on the route names it. Otherwise `false` |
| `disrupted_note` | Why `disrupted` is `null`, or, when a relevant alert has `applies_on_date: null`, a sentence naming it and saying it was not counted. For a station the route does not serve, it names a station of the same name on the route, if there is one. Otherwise `null` |
| `station` | `{stop_id, stop_name, routes, accessibility}` for the station used, or `null`. `accessibility` is MTA's ADA status; see [docs/accessibility.md](accessibility.md#station-accessibility) |
| `station_matched_by` | `"stop_id"`, `"station name, narrowed to route …"`, or `null` |
| `station_serves_route` | Whether that station is on this route in MTA's schedule data. `null` with no station |
| `station_level_detail` | `true` only if there was at least one alert and every one named its stations |
| `station_level_detail_note` | What `station_level_detail` means for this answer, in words |
| `alert_count` | Alerts on this route that day |
| `unknown_alert_types` | Statuses this server didn't recognize. Non-empty means the effect table needs updating |
| `alerts` | The alerts, with the [alert fields](#the-alert-fields) plus the three below |
| `accessibility_note` | With a station, what `station.accessibility` means and doesn't. Otherwise `null` |
| `accessibility_outages` | With `include_accessibility: true`, the station's elevator and escalator outages that day, with MTA's alternate routes. Otherwise `null`. Fields in [docs/accessibility.md](accessibility.md#elevators-in-check_route_on_date) |

Extra fields in each alert's `betanyc` object:

| Field | Meaning |
|---|---|
| `affects_this_station` | `true` if MTA tagged your station. `null` if you didn't ask about a station |
| `relevant_to_station` | Whether the alert counts toward your station's answer. `true` if MTA tagged it, if the alert tags no stations at all, or if its status is unknown |
| `station_level_detail` | Whether this alert names any stations on this route |

**How `disrupted` is decided.** With no station, any disrupting alert on the
route that applies on the date makes it `true`. With a station, only alerts with
`relevant_to_station: true` count. So an alert that names other stations and
not yours is left out, but an alert that names no stations is counted, because
it could affect anywhere on the route.

### The non-answer

If the station name can't be narrowed to one station, you get this instead,
with no `disrupted` field:

| Field | Meaning |
|---|---|
| `resolved` | `false` |
| `reason` | Which case this is: no station has that name, the name exists but not on this route, or several stations on this route tie |
| `candidate_count` | How many stations match, all of them |
| `candidates_showing` | Which stations `candidate_count` counts, and how to get the rest. For a tie: "Showing 10 of 26 stations on route F tied for the best match to 'St'.", then that `resolve_station` with the same name and route lists those 26 first and then weaker matches, so its `match_count` can be larger. When the name is on other routes only, the count is every name match |
| `candidates` | The first 10 matching stations at most, with their routes, scores, and ADA status. `candidate_count` gives the full number |
| `snapshot_as_of` | The dates of the bundled station list and ADA status this answer came from |
| `data_source`, `data_provenance`, `disclaimer` | The bundled station list and ADA status, with links, what BetaNYC did to each, and the usual disclaimer |

The list is cut to 10, so a common name (`"St"`, `"Av"`) can match more
stations than it shows; `resolve_station` with the same name pages through
all of them. Pick one and call again with its `stop_id`.

No feed is read for this answer: it comes from the bundled files alone, so it
has no `fetched_at`. With `include_accessibility`, no elevator request is made
until the station is resolved.

## `get_service_alerts`

Every alert active on a date, with optional filters.

### Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| `route_id` | string | no | Only alerts naming this route |
| `date` | string | no | `YYYY-MM-DD`. Defaults to today in New York |
| `alert_type` | string | no | Exact MTA status, like `"Planned - Stops Skipped"`. Must match exactly |
| `planned_only` | boolean | no | Only scheduled work (`lmm:planned_work:` ids) |
| `effect` | string | no | One of `reduced`, `changed`, `delay`, `informational`, `added`, `added_at_local_stops`, `unknown` |
| `limit` | integer | no | Most alerts to return, 1 to 100. Default 20 |
| `offset` | integer | no | Skip this many first. Default 0 |

All filters combine. With none, you get every alert on every route that day,
20 at a time. On 2026-09-22 all of them came to about 20,000 tokens, so filter
when you can.

### The answer

| Field | Meaning |
|---|---|
| `date` | The date used |
| `filters` | The filters applied |
| `alert_count` | Alerts that match, on every page |
| `past_date_note` | For a date before the feed's own day, a sentence saying the counts cover only alerts still live: an alert that ended was removed from the feed. `null` otherwise |
| `disrupting_alert_count` | How many of those count as disruptions and apply on the date |
| `unknown_on_date_count` | How many have `applies_on_date: null`: live alerts with no end time, asked about a later date. They may or may not apply then. This counts alerts whose **date** is undecided, of any type. It does not count unrecognized types: see `unrecognized_on_date_count` |
| `unrecognized_on_date_count` | How many have an `alert_type` this server doesn't recognize (effect `unknown`) and apply on the date (`applies_on_date: true`). Alerts whose date is undecided are in `unknown_on_date_count` instead |
| `paging` | This page: `total`, `returned`, `offset`, `limit`, `next_offset`, `showing` |
| `unknown_alert_types` | Statuses this server didn't recognize |
| `known_alert_types` | Every status in the effect table, so you can see what `alert_type` accepts |
| `alerts` | The alerts, with the [alert fields](#the-alert-fields) |

With `route_id`, each alert's `affected_stops` shows only that route's stops,
but `routes` still lists every route the alert names.

## `resolve_station`

Turns a station name into GTFS ids. Reads the bundled station list and makes
no network call.

### Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| `query` | string | yes | Station name or part of one |
| `route_id` | string | no | Only stations this route serves |
| `limit` | integer | no | Most candidates to return, 1 to 50. Default 10 |
| `offset` | integer | no | Skip this many first. Default 0 |

### How names are matched

The query and each station name are lowercased and split into words, with
punctuation removed. Then:

| Score | When |
|---|---|
| 100 | Same words, same order |
| 80 | The station's name starts with your words |
| 60 | Your words appear together somewhere in the name |
| 40 | All your words appear, in any order |

Matches are sorted by score, then shorter names first, then by `stop_id`, and
returned 10 at a time.

### The answer

| Field | Meaning |
|---|---|
| `query`, `route_id` | What you asked |
| `match_count` | Every station that matches (before 0.4.0 it stopped at 10) |
| `paging` | This page: `total`, `returned`, `offset`, `limit`, `next_offset`, `showing` |
| `unambiguous` | `true` if there's one candidate, or the first scores higher than the second |
| `candidates` | `{stop_id, stop_name, lat, lon, routes, score, accessibility}`, best first |
| `note` | With no match, that no station matched (and, with `route_id`, whether the name is on other routes); when it's ambiguous, what to do. Otherwise `null` |
| `station_data` | When and where the station list came from: `generated_at`, `source_url`, `station_count`, `route_membership`, and a note |
| `ada_data` | When and where the ADA status came from, and what it means |

`accessibility` is `{status, mta_notes}`, plus `accessible_direction` for a
partially accessible station: MTA's label for that side, like `"Manhattan"`.
Lead with `mta_notes`. `status` is `fully_accessible`,
`partially_accessible`, `not_accessible`, or `unknown`. At 14 St-Union Sq, the
4/5/6 station is `not_accessible` and the other two are `fully_accessible`,
because the status is per station. Full detail in
[docs/accessibility.md](accessibility.md#station-accessibility).

`routes` comes from MTA's regular schedule, so it can include more than the
map shows. `628` (68 St–Hunter College) lists the 4, because the 4 runs local
there overnight.

## `get_accessibility_outages`

Elevator and escalator outages. Documented in full, including its known gaps,
in [docs/accessibility.md](accessibility.md).

| Parameter | Type | Required | Description |
|---|---|---|---|
| `station` | string | no | Station name, matched loosely |
| `stop_id` | string | no | GTFS parent-station id. Rows are placed by equipment ID from MTA's inventory, with name matching as a fallback. Outages elsewhere in the station's complex go to `complex_outages`, and name matches that belong to another station to `other_station_outages` |
| `route_id` | string | no | Only rows whose `trainno` includes this route. `6X`, `7X`, and `FX` count as `6`, `7`, and `F`; `GS`, `FS`, and `H` count as `S` |
| `date` | string | no | `YYYY-MM-DD`. Outages in effect now or scheduled whose window overlaps that day in New York time |
| `upcoming` | boolean | no | `false` (default) for outages in effect now, `true` for scheduled ones |
| `limit` | integer | no | Most outages to return, 1 to 200. Default 50 |
| `offset` | integer | no | Skip this many first. Default 0 |

`date` with `upcoming: true` is an error. `upcoming: false`, the default, is
accepted with `date`. A date query reads the current feed alone, which relies on
that feed containing every scheduled outage; MTA doesn't document that.

Each outage row is MTA's row, with MTA's fields and values, plus a `betanyc`
object holding, where they apply, `matched_by` (`"equipment id"`, `"name"`,
or `"partial name"`), `match_note`, and `inventory` (`stop_ids`,
`ada_compliant`, `redundant_elevator`, `alternative_route`). These are
BetaNYC's additions, kept apart from MTA's fields as on the alerts; before
0.3.0 they sat beside them. Fields with nothing to say are left out, as is
`betanyc` when it would be empty. `inventory` comes only with `station` or
`stop_id`. Alongside the rows,
the answer has `date`, `route_id`, `route_tokens_matched`, `route_note`,
`station_accessibility`, `rows_without_station`, `no_match_note`,
`date_caveats`, `complex_outages`, `other_station_outages`, `inventory_data`,
and `ada_data`. Each is described in
[docs/accessibility.md](accessibility.md#the-answer).

**Before relying on it:** no listed outage doesn't mean a station is usable,
the ADA status and alternate routes come from dated snapshots, and the dates
are MTA's estimates. Read the [gaps](accessibility.md#gaps) first.

## `whats_changed`, `about_betanyc` and `about_data`

The three tools BetaNYC is adding to each of its MCP servers, with the same
names, inputs, and output in each. They come from `src/betanyc-tools.ts`, a copy of the
BetaNYC workspace's `scripts/mcp_shared/betanyc-tools.ts`; change it there,
never here. None makes a request.

`whats_changed` reads [WHATS-CHANGED.md](../WHATS-CHANGED.md) from the
repository root and returns its entries, newest first. Parameters, all
optional: `since` (`YYYY-MM-DD`; also keeps an older entry with an update on
or after that date), `tag` (`Site`, `Data`, `MCP` or `Correction`, any case),
and `limit` (1 to 50, default 10). An entry waiting for its release date
(`## Unreleased:`) is left out, and `note` says so. Each entry has `date`,
`title`, `url`, `tags`, `summary`, `if_you_used_the_old_numbers`,
`who_it_affects`, `mcp_version`, `more_detail`, `updates`, and `links`.

`about_betanyc` takes no parameters. It returns the server's name, version,
repository and shared-module version, who built it, BetaNYC's links, and
where to report a bug or ask for a feature.

`about_data` reads [DATA-SOURCES.json](../DATA-SOURCES.json) from the
repository root and says, for each kind of data, what it is, who publishes it,
whether it is MTA's record or changed by BetaNYC (`official`,
`figures_official`, `changed_by_betanyc`), how it reaches the server, how
current it is on this copy (`as_of`, `as_of_status`), coverage and known
gaps, terms and credit line, where to check a figure, where to report an
error, the tools that use it, caveats, and corrections. One optional
parameter, `topic`: `service-alerts`, `elevator-outages`, `stations`,
`station-accessibility`, `elevator-inventory`, a tool name (the sources behind
that tool), or `all`. The two MTA feeds report `as_of_status: "live"`; the
three snapshots report the same pull times as `snapshot_as_of`. The answer
also gives `contact_email`, lab@beta.nyc, for questions or error reports
about the data.

All three answer in plain text plus `structuredContent` that matches the
`outputSchema` they declare, and an unknown parameter is an error, as for the
other four.

---

[mta-mcp home](https://betanyc.github.io/mta-mcp/) · [What's changed](https://betanyc.github.io/mta-mcp/whats-changed.html) · [Code on GitHub](https://github.com/BetaNYC/mta-mcp)
