import { discoveryJson, requestOrigin } from "@/lib/agent-discovery";

/**
 * RFC 9727 API catalog. Served as application/linkset+json (RFC 9264).
 */
export async function GET(request: Request) {
  const origin = requestOrigin(request);

  return discoveryJson(
    {
      linkset: [
        {
          anchor: `${origin}/mcp`,
          "service-desc": [
            {
              href: `${origin}/.well-known/mcp/server-card.json`,
              type: "application/json",
            },
          ],
          "service-doc": [
            {
              href: "https://modelcontextprotocol.io/docs/getting-started/intro",
              type: "text/html",
            },
            { href: `${origin}/auth.md`, type: "text/markdown" },
          ],
          status: [{ href: `${origin}/mcp/health` }],
        },
      ],
    },
    "application/linkset+json",
  );
}
