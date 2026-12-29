#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { connectNotices } from "./betanyc-tools.js";
import { INSTRUCTIONS, TOOLS, callTool } from "./tools.js";
import { VERSION } from "./mta.js";
import { startupNotice } from "./freshness.js";

const server = new Server(
  { name: "mta-mcp", version: VERSION },
  { capabilities: { tools: {} }, instructions: INSTRUCTIONS }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) =>
  callTool(request.params.name, request.params.arguments)
);

// Snapshot dates go to stderr. stdout is the MCP stdio channel, so nothing
// else may write there. Reading the dates touches only the files in data/.
const startedAt = new Date().toISOString();
for (const line of startupNotice(Date.now())) {
  process.stderr.write(`mta-mcp ${startedAt} snapshot_check: ${line}\n`);
}

// Nothing is fetched from MTA here. The server makes an upstream request only in direct
// response to a tool call — no warm-up, no prefetch, no background poll.
// Short notes from BetaNYC (mcp-server#158): read in the background, never part of the data. BETANYC_NOTICES
// turns them down or off; off makes no request. The words about it go to stderr: stdout is the protocol's.
const transport = connectNotices(new StdioServerTransport(), { serverName: "mta-mcp", version: VERSION, repoUrl: "https://github.com/BetaNYC/mta-mcp" });
await server.connect(transport);
