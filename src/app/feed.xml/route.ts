import { listPosts, getSettings } from "@/lib/queries";
export const revalidate = 1800;
const esc = (s = "") => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export async function GET() {
  const [s, { rows }] = await Promise.all([getSettings(), listPosts({ limit: 30 })]);
  const items = rows.map((p) => `<item><title>${esc(p.title)}</title><link>${s.siteUrl}/blog/${p.slug}</link><guid isPermaLink="true">${s.siteUrl}/blog/${p.slug}</guid><pubDate>${p.publishedAt?.toUTCString()}</pubDate><description>${esc(p.excerpt ?? "")}</description></item>`).join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(s.siteName)}</title><link>${s.siteUrl}</link><description>${esc(s.siteDescription)}</description><language>${s.inLanguage}</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400" } });
}
