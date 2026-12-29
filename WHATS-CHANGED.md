# What's changed

This page lists the changes to mta-mcp that a reader would notice: new tools, new data, changes to the website, and corrections when the server gave a wrong answer. Newest first. Routine data refreshes are not listed.

- **History begins:** 2026-09-17, the first version. Corrections made before this date may be missing.
- **Data refresh:** Service alerts and elevator and escalator outages come from MTA's live feeds each time a tool is called. Station names, each station's accessibility status and MTA's elevator inventory are snapshots kept in the repository and refreshed by hand when needed.
- **Update 2026-12-25:** BetaNYC's server, mcp.beta.nyc, now refreshes its copy of those three lists every night. In your own copy you still refresh them.

mta-mcp is not published to npm. You run it from your own copy of the repository, so a change reaches you when you update that copy and rebuild it. To report a bug in this server or ask for a new feature, [open an issue on GitHub](https://github.com/BetaNYC/mta-mcp/issues).

## Unreleased: The server can show short notes from BetaNYC

- **Tags:** MCP
- **What changed:** This tool can show short notes from BetaNYC. Urgent notes tell you when a data source is down, when maintenance is planned, or when there is a newer version. We recommend keeping these on. Without them, you may not know an answer is out of date. News notes are limited. They share BetaNYC events and calls to take part, like NYC Open Data Week. To turn off news, set BETANYC_NOTICES to "urgent". To turn off everything, set it to "off". The tool only downloads our list of notes. It never sends us your question. Also new: a server can answer from BetaNYC's copies of Checkbook NYC's data, faster than before, and add things up. Spending: totals by year, agency, payee or category. Contracts: search by vendor name, each contract counted once, with subcontracts. Budget and revenue: totals by year or agency. NYCHA's budget, revenue and spending are new, and so is the spending of the Economic Development Corporation (NYCEDC). NYCHA's spending goes back to 2010. Each answer gives the day the data was downloaded, says that BetaNYC changed the data, and links to the official record. Names and notes are as Checkbook NYC publishes them. The spending copies have every field; the contracts copies leave some out. You can still ask for the live data. Two things to know. Contract files have no fiscal year, so the server uses the contracts' dates, and says so. NYCEDC's payments are also in the City's spending, so never add the two. Payroll still comes from Checkbook NYC when you ask.
- **Who it affects:** Anyone who runs this server on their own computer.
- **MCP version:** [mta-mcp 0.8.0](CHANGELOG.md)
- **More detail:** [How the notes work](README.md#notes-from-betanyc)

## 2026-12-25: Three stations we listed as not fully accessible now are

- **Tags:** MCP, Data, Correction
- **What changed:** The saved lists of stations, station accessibility and elevators were three months old. They are now up to date, and BetaNYC's server refreshes them every night. MTA now lists 137 St-City College on the 1, and 149 St-Hostos on the 2, 4 and 5, as fully accessible. Our old list said 137 St was accessible uptown only and 149 St was not accessible. One station has a new name: Jamaica Center-York College, which was Jamaica Center-Parsons/Archer. MTA also rewrote its directions for riders when an elevator is out at 161 St-Yankee Stadium. The server also knows four more kinds of alert that MTA uses on holidays, such as a Sunday schedule or a line that does not run that day.
- **If you used the old numbers:** If you asked whether 137 St-City College or 149 St-Hostos is accessible, or for a way around an elevator that is out at 161 St-Yankee Stadium, ask again. Live alerts and live elevator outages were not affected.
- **Who it affects:** Riders who need an elevator, and anyone planning an event near these stations.
- **MCP version:** [mta-mcp 0.7.0](CHANGELOG.md#070--2026-12-25)
- **More detail:** [Keep your data current](README.md#keep-your-data-current)

## 2026-12-23: The route check no longer gives an all-clear it cannot back up

- **Tags:** MCP, Correction
- **What changed:** In four cases the route check said a train was not disrupted when the server had no way to know. A date that does not exist, such as February 30, was read as a day in March. A route that does not exist, such as "T" or "SIR", found no alerts and so looked clear; it is now refused, and "SIR" points you to "SI", the Staten Island Railway's id. A date in the past found only the alerts still posted today, because MTA's feed keeps no history; now the answer says it cannot tell. A station the route does not stop at, such as the A train's 125 St asked about for the 6, was answered for the route; now the answer says the 6 does not stop there and names the 6's own 125 St. The elevator tool also said a station had no outage when you named a route that does not stop there; it now says so and counts the outages it left out. An outage MTA sent with no route was counted on every line; it is now placed by MTA's own equipment list. The station search said "more than one station matches" when none did.
- **If you used the old numbers:** If you were told a route was not disrupted on a past date, on a date that does not exist, on a route id you typed by hand, or at a station that route does not serve, ask again. Answers for real routes, real stations on them, and today or later are unchanged.
- **Who it affects:** Anyone who asked about a past date, typed a route id or station by hand, or asked about elevators by route.
- **MCP version:** [mta-mcp 0.6.0](CHANGELOG.md#060--2026-12-23)
- **More detail:** [Rules that apply to every tool](docs/tools.md#rules-that-apply-to-every-tool)

## 2026-11-19: A live delay is no longer counted on a later date

- **Tags:** MCP, Correction
- **What changed:** When MTA posts a live alert, such as a delay, it often gives a start time and no end time. That means "show this until we take it down", not "this will last". The route check used to count such an alert as a disruption on any later date you asked about, so on a Thursday it said a delay from that morning would also hit the train on Sunday. Now a live alert with no end time counts only for today. Asked about a later day, it is still listed, with a note that it is current now and not a forecast, and the answer says it cannot tell yes or no from that alert alone. Planned work with no end time still counts on later dates, because MTA scheduled it.
- **If you used the old numbers:** If you asked about a future date and were told a route was disrupted because of a live delay or other live alert with no end time, ask again. Answers about today, and about planned work, are unchanged.
- **Who it affects:** Anyone planning a trip or an event for a later date who asked whether a route was disrupted.
- **MCP version:** [mta-mcp 0.5.0](CHANGELOG.md#050--2026-11-19)
- **More detail:** [How an alert's date is read](docs/tools.md#the-alert-fields)

## 2026-11-19: Lists come in pages, and elevator answers name the right source

- **Tags:** MCP, Correction
- **What changed:** Long answers now come in pages. The tools for service alerts and for elevator and escalator outages used to give you every alert or outage at once. Now they give you one page: 20 alerts or 50 outages, and station matches 10 at a time. Each answer says "Showing N of M" and how to get the next page; your AI app can ask for the next page, or for up to 100 alerts or 200 outages at once. The totals always count everything, not just the page. When a station name matches several stations, the route check lists 10 of them at most, says how many there are in all, and says it read only the station list kept in the repository, not MTA's live feed. When MTA's feed sends a web page instead of data, for example during maintenance, the answer now says so in a plain sentence. Every answer now says what BetaNYC did to MTA's data and names MTA's own feed or file as the official record, as the where-does-this-come-from tool already did: for example, the station list is one BetaNYC built from MTA's schedule file, and the order of station matches and their scores are BetaNYC's. Answers about elevators and escalators now name the feed they came from, MTA's elevator and escalator outage feeds; they used to name the service-alerts feed by mistake. A station search now says how many stations match in all; it used to stop counting at 10. Every tool now tells your AI app that it only reads and never changes anything, and whether it reaches out to MTA's live feeds or answers from the copies kept in the repository. When something goes wrong, the answer is one plain sentence saying what happened and what to try. The copies of MTA's station and elevator data kept in the repository now carry a checksum, so a damaged or hand-edited copy is caught.
- **If you used the old numbers:** If you cited where an elevator or escalator answer came from, the source was MTA's elevator and escalator outage feeds, not the service-alerts feed. If you relied on a station search's match count, it was never more than 10; search again for the full count. No alert, outage or station figure was wrong.
- **Who it affects:** Anyone who quoted the data source of an elevator or escalator answer, or who reads the full list of alerts or outages: ask for the next page to see the rest.
- **MCP version:** [mta-mcp 0.4.0](CHANGELOG.md#040--2026-11-19)
- **More detail:** [Tool reference](docs/tools.md) · [Lists come in pages](docs/tools.md#lists-come-in-pages)

## 2026-11-16: Ask where the data comes from, and BetaNYC's additions are marked

- **Tags:** MCP
- **What changed:** Every answer now keeps what BetaNYC adds apart from MTA's own information. For a service alert, BetaNYC's reading, such as whether it counts as a disruption and what it means for riders, sits in a separate part of the answer labeled betanyc. For an elevator or escalator outage, the same part holds how BetaNYC placed it at a station and the details from MTA's equipment list, including MTA's alternate route. That way BetaNYC's work is never mistaken for MTA's data. If you use these answers in your own tools, read those fields from their new place. A new tool lets your AI assistant answer "where does this come from?" for any answer from this server. It names the source behind each kind of data: MTA's live feeds for service alerts and elevator outages, and MTA's station list, station accessibility status and elevator inventory, which this server keeps as dated copies. For each, it says whether the figures are MTA's own record or have been changed by BetaNYC, how current they are on your copy, where to check a figure at MTA, and where to report a mistake. It also gives BetaNYC's address for questions about the data, lab@beta.nyc.
- **MCP version:** [mta-mcp 0.3.0](CHANGELOG.md#030--2026-11-16)
- **More detail:** [Where the data comes from](DATA-SOURCES.json) · [Data sources](docs/data-sources.md)

## 2026-11-12: A What's changed page, and two tools that explain the server

- **Tags:** Site, MCP
- **What changed:** The website has a new page that lists every change a reader would notice. Two new tools let your AI assistant answer "what's new in this server?" and "who built this?" with links to BetaNYC and to the place to report a bug in this server or ask for a new feature. Version 0.2.0 is the first new version number since 0.1.0, so it also carries the September and October changes listed below.
- **MCP version:** [mta-mcp 0.2.0](CHANGELOG.md#020--2026-11-12)
- **More detail:** [What's changed on the website](https://betanyc.github.io/mta-mcp/whats-changed.html) · [Release notes](CHANGELOG.md#020--2026-11-12)

## 2026-10-12: Answers warn when the station and elevator data are old

- **Tags:** MCP, Data
- **What changed:** Station names, accessibility status and the elevator inventory come from copies of MTA's data kept in the repository, and nothing updates them on its own. Every answer that uses one now gives the date it was pulled, and warns when the station accessibility or elevator copy is more than 30 days old or the station list more than 90 days old.
- **MCP version:** [mta-mcp](CHANGELOG.md) as built from the main branch from October 12, 2026 on. The version number was still 0.1.0; the release notes list this under 0.2.0.
- **More detail:** [Pull request](https://github.com/BetaNYC/mta-mcp/pull/5) · [Keep your data current](https://github.com/BetaNYC/mta-mcp#keep-your-data-current)

## 2026-09-23: Station accessibility status, and MTA's routes around broken elevators

- **Tags:** MCP, Data
- **What changed:** Every station the server looks up now says whether MTA lists it as fully accessible, partly accessible or not accessible. When you ask about one station, each elevator or escalator outage there carries MTA's own alternate route, and outages are placed at the station by MTA's equipment number first, with names only as a fallback. A route check can also include the station's elevator outages that day.
- **MCP version:** [mta-mcp](CHANGELOG.md) as built from the main branch from September 23, 2026 on. The version number was still 0.1.0; the release notes list this under 0.2.0.
- **More detail:** [Pull request](https://github.com/BetaNYC/mta-mcp/pull/2) · [Elevators, escalators and accessibility](docs/accessibility.md) · [Data sources](docs/data-sources.md)

## 2026-09-23: Some elevator outages were missed or shown at the wrong station

- **Tags:** MCP, Correction
- **What changed:** From September 17 to September 23, 2026, MTA's elevator feed spelled some stations differently from the station list, and the server did not match them. Searches for Bedford Park Blvd and 42 St-Port Authority returned no outages when there were some. Matching by name also put some outages at a different station with a similar name: against the saved feeds, 13 such pairings were wrong. The fixes on September 23 match the different spellings and place outages by MTA's equipment number first.
- **If you used the old numbers:** If you checked elevators or escalators at a station during that week, for example to tell people which station to use, check the station again with the current version. Elevator status changes often, so an answer from that week is out of date in any case.
- **MCP version:** [mta-mcp](CHANGELOG.md) as built from the main branch from September 23, 2026 on. The version number was still 0.1.0; the release notes list this under 0.2.0.
- **More detail:** [The first fix](https://github.com/BetaNYC/mta-mcp/pull/1) · [The second fix](https://github.com/BetaNYC/mta-mcp/pull/2) · [Elevators, escalators and accessibility](docs/accessibility.md)

## 2026-09-23: Service alerts that gave no dates were left out of every date

- **Tags:** MCP, Correction
- **What changed:** From September 17 to September 23, 2026, a service alert that gave no dates was counted as active on no date at all, so a route check could miss it. The GTFS-realtime reference says such an alert is active all the time, and since September 23 the server counts it on every date.
- **If you used the old numbers:** If you checked a route for a date during that week and the answer said it was not disrupted, check it again with the current version. The record does not show whether MTA's feed carried an alert with no dates that week.
- **MCP version:** [mta-mcp](CHANGELOG.md) as built from the main branch from September 23, 2026 on. The version number was still 0.1.0; the release notes list this under 0.2.0.
- **More detail:** [The fix](https://github.com/BetaNYC/mta-mcp/pull/1)

## 2026-09-23: Elevator outages by date and by line, and a way to use the tools without MCP

- **Tags:** MCP
- **What changed:** The elevator and escalator tool can now list outages for a given date or a given subway line, and says what to try next when a search finds nothing. A skill for Claude Code runs the same tools from the command line, with no MCP server. Every tool now returns shorter answers.
- **MCP version:** [mta-mcp](CHANGELOG.md) as built from the main branch from September 23, 2026 on. The version number was still 0.1.0; the release notes list this under 0.2.0.
- **More detail:** [Pull request](https://github.com/BetaNYC/mta-mcp/pull/1) · [Every tool and field](docs/tools.md) · [The skill](skills/README.md)

## 2026-09-21: A website for the server

- **Tags:** Site
- **What changed:** The website went live, with what the server does and cannot do, worked examples, how to run it, and other subway servers to try for live arrivals.
- **More detail:** [The website](https://betanyc.github.io/mta-mcp/)

## 2026-09-17: First version, with four tools for subway alerts, elevators and stations

- **Tags:** MCP
- **What changed:** The first version went up on GitHub. Its four tools check whether a subway line is disrupted on a date at a station, list the service alerts for a date, find a station by name, and list elevator and escalator outages. It is not on npm, because MTA's data terms rule out a published package.
- **MCP version:** [mta-mcp 0.1.0](CHANGELOG.md#010--2026-09-17)
- **More detail:** [Release notes](CHANGELOG.md#010--2026-09-17) · [Why this is not on npm](docs/terms-compliance.md)
