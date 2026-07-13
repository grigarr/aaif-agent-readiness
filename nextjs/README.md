# Agent-discovery drop-in for aaif-website (Next.js App Router)

Copy `app/`, `components/`, and `lib/` into the `aaif-website` repo (merge
with the existing `app/` directory), then mount the WebMCP provider in the
root layout:

```tsx
// app/layout.tsx
import WebMcpProvider from "@/components/WebMcpProvider";

// inside <body>:
<WebMcpProvider />
```

Assumes the `@/*` path alias points at the project root (adjust imports to
`@/src/lib/...` or relative paths if the repo uses `src/`).

## What it adds

| Route | Purpose |
| --- | --- |
| `/.well-known/api-catalog` | RFC 9727 API catalog (`application/linkset+json`) |
| `/.well-known/mcp/server-card.json` | MCP Server Card (SEP-1649) |
| `/.well-known/agent-skills/index.json` | Agent Skills Discovery index (v0.2.0, digest auto-computed) |
| `/.well-known/agent-skills/aaif-website/SKILL.md` | The skill artifact |
| `/auth.md` | Self-contained Auth.md served as `text/markdown` (overrides the CMS catch-all) |
| `/mcp` | Minimal read-only MCP server (Streamable HTTP, JSON responses) |
| `/mcp/health` | Status endpoint referenced by the API catalog |
| `components/WebMcpProvider.tsx` | WebMCP `navigator.modelContext` tool registration on page load |

All metadata derives its origin from the request, so scans pass on
`https://aaif-website.aaif.workers.dev` now and on `https://aaif.io` after
cutover without changes.

## No OAuth metadata — intentional

The site has no protected APIs, so there is nothing to authenticate
against. Publishing `/.well-known/oauth-authorization-server` or
`/.well-known/oauth-protected-resource` pointing at nonexistent endpoints
would mislead agents, so those checks are intentionally left as "not
found". `/auth.md` is self-contained and says exactly that, per the Auth.md
guidance for services without OAuth. If authenticated agent APIs are ever
added, publish the RFC 8414 / RFC 9728 documents then.

## Smoke test (after deploy)

```sh
B=https://aaif-website.aaif.workers.dev
curl -si $B/.well-known/api-catalog | grep -i '^content-type'   # linkset+json
curl -si $B/auth.md | grep -i '^content-type'                    # text/markdown
curl -s $B/.well-known/agent-skills/index.json | jq .
curl -s $B/mcp -X POST -H 'content-type: application/json' \
  -H 'accept: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | jq .
```
