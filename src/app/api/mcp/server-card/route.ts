import { getSettings } from "@/lib/queries";
export const dynamic = "force-dynamic";

// Best-effort MCP Server Card (SEP-2127, still evolving): pre-connection discovery metadata.
export async function GET() {
  const st = await getSettings();
  if (st.mcpEnabled !== "yes") return new Response("Not found", { status: 404 });
  return Response.json({
    name: `${new URL(st.siteUrl).hostname.split(".").reverse().join(".")}/content`, title: `${st.siteName} content`, version: "1.0.0",
    description: `Read-only search and retrieval of articles published on ${st.siteName}.`, websiteUrl: st.siteUrl,
    remotes: [{ type: "streamable-http", url: `${st.siteUrl}/api/mcp` }],
    provider: { name: st.orgName, url: st.siteUrl },
  }, { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" } });
}
