import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListPage } from "@/components/ListPage";
import { getCategoryBySlug, getSettings, listPosts } from "@/lib/queries";
import { JsonLd } from "@/components/JsonLd";
import { listGraph } from "@/lib/seo";
export const revalidate = 300;
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCategoryBySlug((await params).slug);
  return c ? { title: c.name, description: c.description ?? undefined, alternates: { canonical: `/category/${c.slug}` } } : {};
}
export default async function Page({ params, searchParams }: Props) {
  const c = await getCategoryBySlug((await params).slug);
  if (!c) notFound();
  const page = Number((await searchParams).page) || 1;
  const r = await listPosts({ categoryId: c.id, page });
  const st = await getSettings();
  return <><JsonLd data={listGraph(st, { path: `/category/${c.slug}`, name: c.name, description: c.description, kind: "category", posts: r.rows, page })} /><ListPage title={c.name} intro={c.description} {...r} page={page} base={`/category/${c.slug}`} /></>;
}
