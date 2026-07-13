import { markdown, requestOrigin, skillMd } from "@/lib/agent-discovery";

/** SKILL.md artifact referenced by /.well-known/agent-skills/index.json. */
export async function GET(request: Request) {
  return markdown(skillMd(requestOrigin(request)));
}
