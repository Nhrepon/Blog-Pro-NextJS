import { getCategories, getSettings, listPosts } from "@/lib/queries";
import { rateLimit } from "@/lib/utils";

export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`s:${ip}`, 60, 60_000)) return Response.json({ error: "Rate limited" }, { status: 429 });
  const u = new URL(req.url), st = await getSettings();
  if (u.searchParams.get("categories")) {
    return Response.json((await getCategories()).map((c) => ({ name: c.name, url: `${st.siteUrl}/category/${c.slug}`, articles: c.count, description: c.description })));
  }
  const q = (u.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (!q) return Response.json([]);
  const { rows } = await listPosts({ q, limit: 10 });
  return Response.json(rows.map((p) => ({ title: p.title, url: `${st.siteUrl}/blog/${p.slug}`, excerpt: p.excerpt, author: p.authorName, category: p.categoryName, published: p.publishedAt })));
}
