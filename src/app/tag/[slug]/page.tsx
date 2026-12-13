import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListPage } from "@/components/ListPage";
import { getSettings, getTagBySlug, listPosts } from "@/lib/queries";
import { JsonLd } from "@/components/JsonLd";
import { listGraph } from "@/lib/seo";
export const revalidate = 300;
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTagBySlug((await params).slug);
  return t ? { title: `#${t.name}`, alternates: { canonical: `/tag/${t.slug}` } } : {};
}
export default async function Page({ params, searchParams }: Props) {
  const t = await getTagBySlug((await params).slug);
  if (!t) notFound();
  const page = Number((await searchParams).page) || 1;
  const r = await listPosts({ tagId: t.id, page });
  const st = await getSettings();
  return <><JsonLd data={listGraph(st, { path: `/tag/${t.slug}`, name: `#${t.name}`, kind: "tag", posts: r.rows, page })} /><ListPage title={`#${t.name}`} {...r} page={page} base={`/tag/${t.slug}`} /></>;
}
