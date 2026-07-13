/**
 * Shared helpers and constants for agent-discovery endpoints.
 *
 * All metadata derives its origin from the incoming request, so the same
 * code passes agent-readiness scans on https://aaif-website.aaif.workers.dev
 * today and on https://aaif.io after cutover, with no changes.
 */

export const CANONICAL_ORIGIN = "https://aaif.io";
export const SITE_NAME = "Agentic AI Foundation (AAIF)";
export const SERVER_VERSION = "1.0.0";
export const MCP_PROTOCOL_VERSION = "2025-06-18";

/** Origin of the incoming request (workers.dev during dev, aaif.io in prod). */
export function requestOrigin(request: Request): string {
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

/** JSON response with CORS + cache headers appropriate for discovery docs. */
export function discoveryJson(
  body: unknown,
  contentType = "application/json; charset=utf-8",
): Response {
  return new Response(JSON.stringify(body, null, 2) + "\n", {
    status: 200,
    headers: {
      "content-type": contentType,
      "access-control-allow-origin": "*",
      "cache-control": "public, max-age=300",
    },
  });
}

/** Markdown response for auth.md / SKILL.md documents. */
export function markdown(body: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "access-control-allow-origin": "*",
      "cache-control": "public, max-age=300",
    },
  });
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Founding projects hosted by the foundation (used by the MCP server). */
export const AAIF_PROJECTS = [
  {
    name: "Model Context Protocol (MCP)",
    description:
      "An open protocol that standardizes how applications provide context to LLMs — connecting AI applications to external data sources and tools.",
    website: "https://modelcontextprotocol.io",
    github: "https://github.com/modelcontextprotocol",
  },
  {
    name: "goose",
    description:
      "An open-source, extensible AI agent that automates engineering tasks, from code migrations to test generation.",
    website: "https://block.github.io/goose/",
    github: "https://github.com/block/goose",
  },
  {
    name: "AGNTCY",
    description:
      "An open-source collective building the infrastructure for the Internet of Agents: agent discovery, identity, and composition.",
    website: "https://agntcy.org",
    github: "https://github.com/agntcy",
  },
];

/** SKILL.md published in the agent-skills discovery index. */
export function skillMd(origin: string): string {
  return `---
name: aaif-website
description: Interact with the Agentic AI Foundation (AAIF) website as an AI agent - discovery endpoints, MCP server, and hosted project information.
license: CC-BY-4.0
---

# AAIF Website Agent Skill

The Agentic AI Foundation (AAIF) is a directed fund under the Linux
Foundation that hosts open-source agentic AI projects, including the
Model Context Protocol (MCP), goose, and AGNTCY.

## Discovery endpoints

| Resource | URL |
| --- | --- |
| Agent skills index | ${origin}/.well-known/agent-skills/index.json |
| API catalog (RFC 9727) | ${origin}/.well-known/api-catalog |
| MCP server card | ${origin}/.well-known/mcp/server-card.json |
| Agent access guide | ${origin}/auth.md |

## MCP server

A public, read-only MCP server (Streamable HTTP transport) is available at:

    ${origin}/mcp

Tools:

- about_aaif - overview of the foundation, its mission, and governance.
- list_projects - the open-source projects hosted by the foundation.
- get_agent_discovery - machine-readable map of all discovery endpoints.

No authentication is required for read-only access. Send JSON-RPC 2.0
requests via HTTP POST with Accept: application/json.

## DNS discovery

DNS-AID records are published under the _agents namespace of aaif.io
(_index._agents.aaif.io, _mcp._agents.aaif.io) as SVCB/HTTPS records,
signed with DNSSEC.

## Conduct

- All content is public; no registration or credentials are needed.
- Respect robots.txt for bulk crawling.
`;
}

/**
 * auth.md body (https://workos.com/auth-md convention).
 *
 * This site has no protected APIs, so the document is intentionally
 * self-contained: it identifies the agent audience and states that no
 * registration or credentials are required. Per the Auth.md guidance,
 * OAuth discovery metadata is only published when there is something to
 * authenticate against.
 */
export function authMd(origin: string): string {
  return `# aaif.io auth.md

Agent access guide for the Agentic AI Foundation (AAIF) website, following
the [Auth.md](https://workos.com/auth-md) convention.

## Who this is for

AI agents and automated clients that want to interact with ${origin}
programmatically.

## Authentication: none required

This site publishes public information about the foundation and its hosted
projects. **There are no protected APIs and no agent registration.** All
content — including the read-only MCP server at \`${origin}/mcp\` — is
available without credentials.

Because there is nothing to authenticate against, this site intentionally
does not publish OAuth/OIDC discovery metadata
(\`/.well-known/oauth-authorization-server\`,
\`/.well-known/oauth-protected-resource\`). If authenticated agent APIs are
ever introduced, that metadata and a registration flow will be added here
first.

## Discovery documents

- MCP Server Card: \`${origin}/.well-known/mcp/server-card.json\`
- API catalog (RFC 9727): \`${origin}/.well-known/api-catalog\`
- Agent skills index: \`${origin}/.well-known/agent-skills/index.json\`

## Conduct

- Read access is unrestricted; please respect \`robots.txt\` for bulk
  crawling.
- Questions about agent access: see https://aaif.io for current contact
  channels.
`;
}
