import { getSettings } from "@/lib/queries";
import { postsChunkLastmod, sitemapFiles, XML_HEADERS } from "@/lib/sitemap";

// Sitemap index: /sitemap.xml -> /sitemaps/pages.xml, posts-1.xml, posts-2.xml, taxonomy-1.xml ...
export async function GET() {
  const [st, { files, size }] = await Promise.all([getSettings(), sitemapFiles()]);
  const items = await Promise.all(files.map(async (f) => {
    const pm = /^posts-(\d+)\.xml$/.exec(f);
    const last = pm ? await postsChunkLastmod(Number(pm[1]), size) : null;
    return `<sitemap><loc>${st.siteUrl}/sitemaps/${f}</loc>${last ? `<lastmod>${last.toISOString()}</lastmod>` : ""}</sitemap>`;
  }));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items.join("")}</sitemapindex>`, { headers: XML_HEADERS });
}
