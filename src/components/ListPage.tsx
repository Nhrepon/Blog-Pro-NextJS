import { PostGrid } from "./PostCard";
import { Pagination } from "./Pagination";
import type { PostCardData } from "@/lib/queries";

export function ListPage({ title, intro, rows, page, pages, base, total }: { title: string; intro?: string | null; rows: PostCardData[]; page: number; pages: number; base: string; total: number }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="font-serif text-4xl font-semibold tracking-tight">{title}</h1>
      {intro && <p className="mt-2 max-w-2xl text-muted">{intro}</p>}
      <p className="mt-1 text-sm text-muted">{total} {total === 1 ? "article" : "articles"}</p>
      <div className="mt-8">{rows.length ? <PostGrid posts={rows} /> : <p className="text-muted">Nothing here yet.</p>}</div>
      <Pagination page={page} pages={pages} href={(p) => `${base}${p > 1 ? `${base.includes("?") ? "&" : "?"}page=${p}` : ""}`} />
    </div>
  );
}
