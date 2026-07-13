"use client";

import { useEffect } from "react";

/**
 * WebMCP tool registration (https://webmachinelearning.github.io/webmcp/).
 *
 * Renders nothing. Mount once in the root layout so tools register on every
 * page load:
 *
 *   // app/layout.tsx
 *   import WebMcpProvider from "@/components/WebMcpProvider";
 *   ...
 *   <body>
 *     <WebMcpProvider />
 *     {children}
 *   </body>
 *
 * Uses navigator.modelContext.registerTool() when available, with a
 * fallback to the earlier provideContext() API.
 */

type ToolContent = { content: Array<{ type: "text"; text: string }> };

type WebMcpTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (args: Record<string, unknown>) => Promise<ToolContent>;
};

function text(t: string): ToolContent {
  return { content: [{ type: "text", text: t }] };
}

function buildTools(): WebMcpTool[] {
  return [
    {
      name: "read_page",
      description:
        "Read the main textual content of the current aaif.io page, including the title and headings.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      async execute() {
        const main =
          document.querySelector("main") ?? document.body;
        const content = (main.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 8000);
        return text(
          `Title: ${document.title}\nURL: ${location.href}\n\n${content}`,
        );
      },
    },
    {
      name: "list_page_links",
      description:
        "List the navigable links (text and URL) on the current aaif.io page.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      async execute() {
        const seen = new Set<string>();
        const links: Array<{ text: string; href: string }> = [];
        for (const a of Array.from(document.querySelectorAll("a[href]"))) {
          const href = (a as HTMLAnchorElement).href;
          const label = (a.textContent ?? "").replace(/\s+/g, " ").trim();
          if (!href || seen.has(href) || href.startsWith("javascript:")) continue;
          seen.add(href);
          links.push({ text: label || href, href });
        }
        return text(JSON.stringify(links.slice(0, 200), null, 2));
      },
    },
    {
      name: "navigate",
      description:
        "Navigate the browser to a path on this site (e.g. /projects) or a full URL on aaif.io.",
      inputSchema: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "Site-relative path or same-origin URL to open.",
          },
        },
        required: ["path"],
        additionalProperties: false,
      },
      async execute(args) {
        const target = new URL(String(args.path ?? "/"), location.origin);
        if (target.origin !== location.origin) {
          return text(`Refusing to navigate off-site to ${target.href}`);
        }
        location.assign(target.href);
        return text(`Navigating to ${target.href}`);
      },
    },
    {
      name: "get_agent_discovery",
      description:
        "Get the machine-readable map of this site's agent discovery endpoints (MCP server, well-known URIs, auth.md).",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      async execute() {
        const o = location.origin;
        return text(
          JSON.stringify(
            {
              mcp_endpoint: `${o}/mcp`,
              server_card: `${o}/.well-known/mcp/server-card.json`,
              api_catalog: `${o}/.well-known/api-catalog`,
              agent_skills_index: `${o}/.well-known/agent-skills/index.json`,
              auth_md: `${o}/auth.md`,
            },
            null,
            2,
          ),
        );
      },
    },
  ];
}

export default function WebMcpProvider() {
  useEffect(() => {
    const mc = (navigator as unknown as { modelContext?: any }).modelContext;
    if (!mc) return;

    const tools = buildTools();
    const controller = new AbortController();

    try {
      if (typeof mc.registerTool === "function") {
        for (const tool of tools) {
          try {
            mc.registerTool(tool, { signal: controller.signal });
          } catch {
            mc.registerTool(tool);
          }
        }
      } else if (typeof mc.provideContext === "function") {
        mc.provideContext({ tools });
      }
    } catch (err) {
      console.warn("WebMCP registration failed", err);
    }

    return () => {
      controller.abort();
      try {
        if (typeof mc.provideContext === "function" && !mc.registerTool) {
          mc.provideContext({ tools: [] });
        }
      } catch {
        /* ignore */
      }
    };
  }, []);

  return null;
}
