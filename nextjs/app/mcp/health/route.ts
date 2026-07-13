import { discoveryJson, SERVER_VERSION } from "@/lib/agent-discovery";

/** Health/status endpoint referenced by the RFC 9727 API catalog. */
export async function GET() {
  return discoveryJson({ status: "ok", version: SERVER_VERSION });
}
