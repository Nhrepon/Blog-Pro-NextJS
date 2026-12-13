import type { Metadata } from "next";
import { ListPage } from "@/components/ListPage";
import { getSettings, listPosts } from "@/lib/queries";
import { JsonLd } from "@/components/JsonLd";
import { listGraph } from "@/lib/seo";
export const metadata: Metadata = { title: "Search", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q = "", page: pg } = await searchParams;
  const page = Number(pg) || 1;
  const r = q.trim() ? await listPosts({ q: q.trim().slice(0, 80), page }) : { rows: [], total: 0, pages: 1 };
  const st = await getSettings();
  return <><JsonLd data={listGraph(st, { path: `/search?q=${encodeURIComponent(q)}`, name: q ? `Search results for ${q}` : "Search", kind: "search", posts: r.rows, q })} /><ListPage title={q ? `Results for “${q}”` : "Search"} {...r} page={page} base={`/search?q=${encodeURIComponent(q)}`} /></>;
}
