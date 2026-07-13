import { authMd, markdown, requestOrigin } from "@/lib/agent-discovery";

/**
 * Auth.md agent registration guide (https://workos.com/auth-md).
 * This explicit route takes precedence over the CMS catch-all, so /auth.md
 * is served as text/markdown instead of the rendered 404/HTML page.
 */
export async function GET(request: Request) {
  return markdown(authMd(requestOrigin(request)));
}
