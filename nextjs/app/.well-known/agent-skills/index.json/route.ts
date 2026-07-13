import {
  discoveryJson,
  requestOrigin,
  sha256Hex,
  skillMd,
} from "@/lib/agent-discovery";

/**
 * Agent Skills Discovery index (RFC v0.2.0).
 * https://github.com/cloudflare/agent-skills-discovery-rfc
 *
 * The digest is computed from the same rendered SKILL.md the sibling route
 * serves, so it can never drift out of sync.
 */
export async function GET(request: Request) {
  const origin = requestOrigin(request);
  const skill = skillMd(origin);
  const digest = await sha256Hex(skill);

  return discoveryJson({
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: "aaif-website",
        type: "skill-md",
        description:
          "Interact with the Agentic AI Foundation (AAIF) website as an AI agent: discovery endpoints, public MCP server, and hosted project information.",
        url: `${origin}/.well-known/agent-skills/aaif-website/SKILL.md`,
        digest: `sha256:${digest}`,
      },
    ],
  });
}
