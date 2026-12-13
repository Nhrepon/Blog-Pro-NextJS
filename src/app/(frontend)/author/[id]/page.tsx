import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthorCard } from "@/components/AuthorCard";
import { JsonLd } from "@/components/JsonLd";
import { ListPage } from "@/components/ListPage";
import { getAuthor, getSettings, listPosts } from "@/lib/queries";
import { authorGraph } from "@/lib/seo";
export const revalidate = 300;
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getAuthor(Number((await params).id));
  return a ? { title: a.name, description: a.bio ?? undefined, alternates: { canonical: `/author/${a.id}` } } : {};
}
export default async function Page({ params, searchParams }: Props) {
  const a = await getAuthor(Number((await params).id));
  if (!a || a.role === "subscriber") notFound();
  const st = await getSettings();
  const page = Number((await searchParams).page) || 1;
  const r = await listPosts({ authorId: a.id, page });
  return (
    <>
      <JsonLd data={authorGraph(st, a, r.rows, [...new Set(r.rows.map((x) => x.categoryName).filter(Boolean) as string[])])} />
      <div className="mx-auto max-w-3xl px-4 pt-12"><AuthorCard a={a} count={r.total} /></div>
      <ListPage title={`Articles by ${a.name}`} {...r} page={page} base={`/author/${a.id}`} />
    </>
  );
}
