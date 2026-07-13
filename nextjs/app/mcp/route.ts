import {
  AAIF_PROJECTS,
  MCP_PROTOCOL_VERSION,
  requestOrigin,
  SERVER_VERSION,
} from "@/lib/agent-discovery";

/**
 * Minimal, read-only MCP server (Streamable HTTP transport, JSON responses).
 * Implements: initialize, ping, tools/list, tools/call.
 * https://modelcontextprotocol.io/specification/2025-06-18/basic/transports
 */

type JsonRpcRequest = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id, authorization",
  "access-control-allow-methods": "POST, GET, DELETE, OPTIONS",
};

function rpcResult(id: JsonRpcRequest["id"], result: unknown): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, result }), {
    status: 200,
    headers: JSON_HEADERS,
  });
}

function rpcError(
  id: JsonRpcRequest["id"],
  code: number,
  message: string,
  status = 200,
): Response {
  return new Response(
    JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }),
    { status, headers: JSON_HEADERS },
  );
}

function textContent(text: string) {
  return { content: [{ type: "text", text }], isError: false };
}

const TOOLS = [
  {
    name: "about_aaif",
    description:
      "Overview of the Agentic AI Foundation (AAIF): mission, governance, and how to get involved.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "list_projects",
    description:
      "List the open-source projects hosted by the Agentic AI Foundation, with descriptions and links.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_agent_discovery",
    description:
      "Machine-readable map of all agent discovery endpoints published by this site (well-known URIs, auth.md, DNS-AID names).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

function callTool(name: string, origin: string) {
  switch (name) {
    case "about_aaif":
      return textContent(
        [
          "The Agentic AI Foundation (AAIF) is a directed fund under the Linux Foundation",
          "dedicated to advancing open, interoperable agentic AI. It provides neutral,",
          "community-driven governance for foundational agentic AI projects, including the",
          "Model Context Protocol (MCP), goose, and AGNTCY.",
          "",
          "Website: https://aaif.io",
          "X/Twitter: @AgenticAIFdn",
        ].join("\n"),
      );
    case "list_projects":
      return textContent(JSON.stringify(AAIF_PROJECTS, null, 2));
    case "get_agent_discovery":
      return textContent(
        JSON.stringify(
          {
            mcp_endpoint: `${origin}/mcp`,
            server_card: `${origin}/.well-known/mcp/server-card.json`,
            api_catalog: `${origin}/.well-known/api-catalog`,
            agent_skills_index: `${origin}/.well-known/agent-skills/index.json`,
            auth_md: `${origin}/auth.md`,
            authentication: "none required; all content is public",
            dns_aid: [
              "_index._agents.aaif.io (HTTPS record)",
              "_mcp._agents.aaif.io (SVCB record)",
            ],
          },
          null,
          2,
        ),
      );
    default:
      return null;
  }
}

export async function POST(request: Request) {
  const origin = requestOrigin(request);

  let body: JsonRpcRequest | JsonRpcRequest[];
  try {
    body = await request.json();
  } catch {
    return rpcError(null, -32700, "Parse error", 400);
  }
  if (Array.isArray(body)) {
    return rpcError(null, -32600, "Batch requests are not supported", 400);
  }

  const { id, method, params } = body;

  // Notifications get a 202 with no body.
  if (id === undefined && method?.startsWith("notifications/")) {
    return new Response(null, { status: 202, headers: JSON_HEADERS });
  }

  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: "io.aaif/website",
          title: "Agentic AI Foundation Website MCP Server",
          version: SERVER_VERSION,
        },
        instructions:
          "Read-only tools describing the Agentic AI Foundation and its hosted projects. No authentication required.",
      });
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: TOOLS });
    case "tools/call": {
      const name = (params?.name as string) ?? "";
      const result = callTool(name, origin);
      if (!result) return rpcError(id, -32602, `Unknown tool: ${name}`);
      return rpcResult(id, result);
    }
    default:
      return rpcError(id, -32601, `Method not found: ${method}`);
  }
}

// This stateless server does not offer an SSE stream.
export async function GET() {
  return new Response(null, { status: 405, headers: { ...JSON_HEADERS, allow: "POST, DELETE, OPTIONS" } });
}

// Session teardown is a no-op for a stateless server.
export async function DELETE() {
  return new Response(null, { status: 200, headers: JSON_HEADERS });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: JSON_HEADERS });
}
