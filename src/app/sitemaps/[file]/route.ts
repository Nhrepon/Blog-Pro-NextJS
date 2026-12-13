import { renderSitemap, XML_HEADERS } from "@/lib/sitemap";

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const xml = await renderSitemap((await params).file);
  return xml ? new Response(xml, { headers: XML_HEADERS }) : new Response("Not found", { status: 404 });
}
