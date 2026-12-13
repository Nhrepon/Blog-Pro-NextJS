import { getCategories, getSettings, listPosts } from "@/lib/queries";
export const revalidate = 1800;

export async function GET() {
  const [s, cats, { rows }] = await Promise.all([getSettings(), getCategories(), listPosts({ limit: 50 })]);
  const body = `# ${s.siteName}\n\n> ${s.llmsSummary}\n\nPreferred citation: ${s.citationFormat}\nPublisher: ${s.orgName}. Language: ${s.inLanguage}. Editorial policy: ${s.siteUrl}${s.editorialPolicyUrl}\n\n## Sections\n\n${cats.map((c) => `- [${c.name}](${s.siteUrl}/category/${c.slug}): ${c.description ?? ""}`).join("\n")}\n\n## Articles\n\n${rows.map((p) => `- [${p.title}](${s.siteUrl}/blog/${p.slug}): ${p.excerpt ?? ""} (by ${p.authorName}, ${p.publishedAt?.toISOString().slice(0, 10)})`).join("\n")}\n\n## Optional\n\n- [Sitemap](${s.siteUrl}/sitemap.xml)\n- [RSS](${s.siteUrl}/feed.xml)\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400" } });
}
