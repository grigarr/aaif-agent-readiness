import {
  discoveryJson,
  MCP_PROTOCOL_VERSION,
  requestOrigin,
  SERVER_VERSION,
} from "@/lib/agent-discovery";

/**
 * MCP Server Card (SEP-1649).
 * https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2127
 */
export async function GET(request: Request) {
  const origin = requestOrigin(request);

  return discoveryJson({
    $schema:
      "https://static.modelcontextprotocol.io/schemas/draft/server-card.json",
    protocolVersion: MCP_PROTOCOL_VERSION,
    serverInfo: {
      name: "io.aaif/website",
      title: "Agentic AI Foundation Website MCP Server",
      version: SERVER_VERSION,
    },
    // Top-level endpoint plus transports[] for schema-draft compatibility.
    endpoint: `${origin}/mcp`,
    transports: [
      {
        type: "streamable-http",
        url: `${origin}/mcp`,
      },
    ],
    capabilities: {
      tools: { listChanged: false },
    },
    authentication: {
      required: false,
    },
    description:
      "Read-only MCP server exposing information about the Agentic AI Foundation and its hosted projects (MCP, goose, AGNTCY).",
    documentationUrl: `${origin}/auth.md`,
  });
}
