import { and, eq, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts, tags } from "@/db/schema";
import { getSettings } from "./queries";

export const XML_HEADERS = { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
export const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
const live = () => and(eq(posts.status, "published"), lte(posts.publishedAt, new Date()));

export const pageSize = (st: Record<string, string>) => Math.min(50000, Math.max(100, Number(st.sitemapPageSize) || 1000));
const taxCount = async () => {
  const [[c], [t]] = await Promise.all([db.select({ n: sql<number>`count(*)` }).from(categories), db.select({ n: sql<number>`count(*)` }).from(tags)]);
  return c.n + t.n;
};

/** Child sitemap files that make up the index. */
export async function sitemapFiles() {
  const st = await getSettings(), size = pageSize(st);
  const [[p], tax] = await Promise.all([db.select({ n: sql<number>`count(*)` }).from(posts).where(live()), taxCount()]);
  const files = ["pages.xml"];
  for (let i = 1; i <= Math.ceil(p.n / size); i++) files.push(`posts-${i}.xml`);
  for (let i = 1; i <= Math.ceil(tax / size); i++) files.push(`taxonomy-${i}.xml`);
  return { files, size };
}

const urlset = (body: string, image = false) =>
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${image ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ""}>${body}</urlset>`;
const url = (loc: string, lastmod?: Date | null, extra = "") => `<url><loc>${esc(loc)}</loc>${lastmod ? `<lastmod>${lastmod.toISOString()}</lastmod>` : ""}${extra}</url>`;

export async function renderSitemap(file: string): Promise<string | null> {
  const st = await getSettings(), b = st.siteUrl, size = pageSize(st);
  const m = /^(pages|posts|taxonomy)(?:-(\d+))?\.xml$/.exec(file);
  if (!m) return null;
  const page = Number(m[2] ?? 1), offset = (page - 1) * size;
  if (m[1] === "pages") {
    const [last] = await db.select({ at: sql<number>`max(${posts.updatedAt})` }).from(posts).where(live());
    return urlset(url(b, last?.at ? new Date(Number(last.at) * 1000) : null) + url(`${b}/about`) + url(`${b}/contact`));
  }
  if (m[1] === "posts") {
    const rows = await db.select({ slug: posts.slug, at: posts.updatedAt, img: posts.thumbnail, title: posts.title }).from(posts).where(live()).orderBy(posts.id).limit(size).offset(offset);
    if (!rows.length && page > 1) return null;
    return urlset(rows.map((r) => {
      const img = r.img ? (r.img.startsWith("http") ? r.img : b + r.img) : "";
      return url(`${b}/blog/${r.slug}`, r.at, img ? `<image:image><image:loc>${esc(img)}</image:loc><image:title>${esc(r.title)}</image:title></image:image>` : "");
    }).join(""), true);
  }
  const [c, t] = await Promise.all([db.select({ slug: categories.slug }).from(categories).orderBy(categories.id), db.select({ slug: tags.slug }).from(tags).orderBy(tags.id)]);
  const all = [...c.map((x) => `${b}/category/${x.slug}`), ...t.map((x) => `${b}/tag/${x.slug}`)].slice(offset, offset + size);
  if (!all.length && page > 1) return null;
  return urlset(all.map((u) => url(u)).join(""));
}

/** Last-modified time for a posts chunk (for the index). */
export async function postsChunkLastmod(page: number, size: number) {
  const rows = db.all<{ m: number | null }>(sql`select max(u) as m from (select updated_at as u from posts where status = 'published' and published_at <= ${Math.floor(Date.now() / 1000)} order by id limit ${size} offset ${(page - 1) * size})`);
  return rows[0]?.m ? new Date(Number(rows[0].m) * 1000) : null;
}
