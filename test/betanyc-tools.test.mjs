// whats_changed and about_betanyc, the two tools BetaNYC is adding to each of its MCP servers
// (betanyc-ai-workspace platform/system/whats-changed-standard.md § 7). They read this repo's
// WHATS-CHANGED.md and fixed text, and never make a request: fetch is replaced with one that
// fails the test if it is called.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { callTool, TOOLS } from "../dist/tools.js";
import { SHARED_MODULE_VERSION } from "../dist/betanyc-tools.js";

globalThis.fetch = async (url) => {
  throw new Error(`whats_changed and about_betanyc must not fetch, but fetched ${url}`);
};

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
const whatsChanged = readFileSync(new URL("../WHATS-CHANGED.md", import.meta.url), "utf8");
const PAGE = "https://betanyc.github.io/mta-mcp/whats-changed.html";
const REPO = "https://github.com/BetaNYC/mta-mcp";
// Dated entries only: the tool leaves out an "## Unreleased:" entry (the version waiting for its date).
const entryCount = (whatsChanged.match(/^## [0-9]{4}-[0-9]{2}-[0-9]{2}: /gm) ?? []).length;
const unreleased = (whatsChanged.match(/^## Unreleased: /gm) ?? []).length;

const textOf = (r) => r.content[0].text;

test("both shared tools are advertised, read-only, with an output schema", () => {
  for (const name of ["whats_changed", "about_betanyc"]) {
    const t = TOOLS.find((x) => x.name === name);
    assert.ok(t, name);
    assert.equal(t.outputSchema.type, "object", name);
    assert.equal(t.annotations.readOnlyHint, true, name);
    assert.equal(t.inputSchema.additionalProperties, false, name);
  }
});

test("whats_changed answers from this repo's WHATS-CHANGED.md, with every entry valid", async () => {
  const r = await callTool("whats_changed", { limit: 50 });
  assert.notEqual(r.isError, true, textOf(r));
  const s = r.structuredContent;
  assert.deepEqual(s.server, { name: "mta-mcp", version: pkg.version });
  assert.equal(s.source, PAGE);
  assert.equal(s.history_begins, "2026-09-17");
  assert.equal(s.total_matching, entryCount);
  assert.equal(s.returned, entryCount);
  if (unreleased) assert.match(s.note, /not released yet/, "the note says an unreleased entry is left out");
  else assert.equal(s.note, null, "no entry was left out for an error");
  assert.doesNotMatch(s.note ?? "", /error/, "no entry was left out for an error");
  for (const e of s.entries) {
    assert.ok(e.url.startsWith(`${PAGE}#${e.date}-`), e.url);
    for (const l of e.links) assert.match(l.url, /^https:\/\//, `${e.title}: ${l.url}`);
  }
});

test("the version in package.json has its own MCP entry, dated or Unreleased (release protocol)", async () => {
  assert.ok(unreleased <= 1);
  assert.match(whatsChanged, new RegExp(`- \\*\\*MCP version:\\*\\* \\[mta-mcp ${pkg.version.replace(/\./g, "\\.")}\\]`));
  const r = await callTool("whats_changed", { tag: "mcp", limit: 50 });
  assert.equal(r.structuredContent.filters.tag, "MCP", "any case is accepted; answers use the canonical spelling");
  assert.ok(r.structuredContent.returned >= 5);
});

test("whats_changed filters: Correction entries carry advice for people who used the old answers", async () => {
  const r = await callTool("whats_changed", { tag: "Correction" });
  assert.ok(r.structuredContent.returned >= 2);
  for (const e of r.structuredContent.entries) {
    assert.ok(e.tags.includes("Correction"));
    assert.ok(e.if_you_used_the_old_numbers, e.title);
  }
  const since = await callTool("whats_changed", { since: "2026-10-01" });
  for (const e of since.structuredContent.entries) assert.ok(e.date >= "2026-10-01", e.date);
});

test("whats_changed rejects bad arguments by name", async () => {
  for (const [args, re] of [
    [{ since: "last week" }, /since must be a real date/],
    [{ tag: "Elevators" }, /tag must be one of/],
    [{ limit: 51 }, /limit must be a whole number from 1 to 50/],
    [{ route_id: "6" }, /does not accept 'route_id'/],
  ]) {
    const r = await callTool("whats_changed", args);
    assert.equal(r.isError, true, JSON.stringify(args));
    assert.match(textOf(r), re);
  }
});

test("about_betanyc names the server, its version, and where to report a bug or ask for a new feature", async () => {
  const r = await callTool("about_betanyc", {});
  assert.notEqual(r.isError, true, textOf(r));
  const s = r.structuredContent;
  assert.deepEqual(s.server, {
    name: "mta-mcp",
    version: pkg.version,
    repository: REPO,
    shared_module_version: SHARED_MODULE_VERSION,
  });
  assert.equal(s.built_by, "BetaNYC, a project of the Fund for the City of New York");
  assert.deepEqual(s.bugs_and_requests, { issues: `${REPO}/issues`, new_issue: `${REPO}/issues/new` });
  assert.equal(s.whats_changed, PAGE);
  const bad = await callTool("about_betanyc", { verbose: true });
  assert.equal(bad.isError, true);
  assert.match(textOf(bad), /takes no parameters/);
});

test("over stdio, the SDK client accepts the shared answers against their output schemas", async () => {
  // Client.callTool validates structuredContent against the outputSchema from tools/list
  // and throws when it does not match, so this is the MCP contract checked end to end.
  // None of these calls reaches MTA; the server makes a request only for the four MTA tools.
  const transport = new StdioClientTransport({ env: { BETANYC_NOTICES: "off" }, command: process.execPath, args: ["dist/index.js"], stderr: "ignore" });
  const client = new Client({ name: "betanyc-tools-test", version: "0" });
  await client.connect(transport);
  try {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 7);
    const wc = await client.callTool({ name: "whats_changed", arguments: { limit: 3 } });
    assert.equal(wc.structuredContent.returned, 3);
    const about = await client.callTool({ name: "about_betanyc", arguments: {} });
    assert.equal(about.structuredContent.server.version, pkg.version);
    const data = await client.callTool({ name: "about_data", arguments: {} });
    assert.equal(data.structuredContent.contact_email, "lab@beta.nyc");
    assert.match(client.getInstructions() ?? "", /about_data/, "the server's instructions say when to call about_data");
  } finally {
    await client.close();
  }
});

test("every published page under docs/ links to the What's changed page", async () => {
  // GitHub Pages builds main:/docs with Jekyll, so each .md there is a published page too.
  const { readdirSync } = await import("node:fs");
  const dir = new URL("../docs/", import.meta.url);
  const pages = readdirSync(dir).filter((f) => f.endsWith(".md") || f.endsWith(".html"));
  assert.ok(pages.length >= 6, pages.join(", "));
  for (const f of pages) {
    const body = readFileSync(new URL(f, dir), "utf8");
    assert.match(body, /whats-changed\.html/, f);
  }
});
