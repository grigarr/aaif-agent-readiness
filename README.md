# aaif.io agent-readiness

Fixes for the [isitagentready.com](https://isitagentready.com) scan of
aaif.io / the new `aaif-website` Worker site.

## Layout

- **`nextjs/`** — drop-in App Router routes + WebMCP component for the
  [aaif-website](https://aaif-website.aaif.workers.dev) Next.js repo. See
  [`nextjs/README.md`](./nextjs/README.md).
- **`dns/`** — DNS-AID records and DNSSEC enablement for the aaif.io
  Cloudflare zone. See [`dns/README.md`](./dns/README.md). **Can be applied
  today**, independent of the site cutover.

## Check status matrix

| Check | Where fixed | Passes on workers.dev scan | Passes on aaif.io scan |
| --- | --- | --- | --- |
| DNS-AID + DNSSEC | `dns/` (zone change, apply now) | never (wildcard `*.workers.dev` HTTPS record, no DNSSEC control) | after DS record propagates |
| API catalog (RFC 9727) | `nextjs/` | after deploy | after cutover |
| OAuth/OIDC discovery (RFC 8414) | intentionally skipped — no protected APIs, nothing to auth against | n/a | n/a |
| OAuth protected resource (RFC 9728) | intentionally skipped — same reason | n/a | n/a |
| Auth.md (`text/markdown`, self-contained no-auth) | `nextjs/` | after deploy | after cutover |
| MCP server card (SEP-1649) | `nextjs/` | after deploy | after cutover |
| Agent skills index (v0.2.0) | `nextjs/` | after deploy | after cutover |
| WebMCP | `nextjs/` (`WebMcpProvider` in root layout) | after deploy | after cutover |

Current state observed (2026-07-13):

- `aaif.io` — WordPress origin, all well-known endpoints 404, DNSSEC off,
  no `_agents` records.
- `aaif-website.aaif.workers.dev` — Next.js on Workers; `/auth.md` and
  `/mcp` fall through to the CMS catch-all and return HTML; no well-known
  routes; no WebMCP on page load.

## Validate

```sh
curl -s https://isitagentready.com/api/scan \
  -H 'content-type: application/json' \
  -d '{"url": "https://aaif-website.aaif.workers.dev"}' | jq .
# and post-cutover:
#   -d '{"url": "https://aaif.io"}'
```
