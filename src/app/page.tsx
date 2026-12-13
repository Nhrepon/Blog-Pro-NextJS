import Link from "next/link";
import { PostCard } from "@/components/PostCard";
import { Stars } from "@/components/PostCard";
import { getCategories, getPopularTags, listPosts } from "@/lib/queries";
import { fmtDate } from "@/lib/utils";
import { JsonLd } from "@/components/JsonLd";
import { getSettings } from "@/lib/queries";
import { homeGraph } from "@/lib/seo";

export const revalidate = 300;

export default async function Home() {
  const [latest, cats, tags, reviews] = await Promise.all([
    listPosts({ limit: 7 }), getCategories(), getPopularTags(), listPosts({ type: "review", limit: 4 }),
  ]);
  const st = await getSettings();
  const [hero, ...rest] = latest.rows;
  const sections = await Promise.all(cats.filter((c) => c.count > 0).slice(0, 4).map(async (c) => ({ c, posts: (await listPosts({ categoryId: c.id, limit: 3 })).rows })));

  return (
    <div className="mx-auto max-w-6xl px-4">
      <JsonLd data={homeGraph(st, latest.rows)} />
      {hero ? (
        <section aria-labelledby="hero" className="grid gap-8 py-10 lg:grid-cols-5 lg:items-center">
          <Link href={`/blog/${hero.slug}`} className="lg:col-span-3 block overflow-hidden rounded-xl bg-line aspect-[16/10]">
            {hero.thumbnail && <img src={hero.thumbnail} alt={hero.title} width={960} height={600} fetchPriority="high" className="h-full w-full object-cover" />}
          </Link>
          <div className="lg:col-span-2">
            <p className="text-sm text-muted"><Link href={`/category/${hero.categorySlug}`} className="font-medium text-accent">{hero.categoryName}</Link> · {fmtDate(hero.publishedAt)}</p>
            <h1 id="hero" className="mt-2 font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl"><Link href={`/blog/${hero.slug}`}>{hero.title}</Link></h1>
            {hero.rating && <p className="mt-2"><Stars n={hero.rating} /></p>}
            <p className="mt-3 text-muted">{hero.excerpt}</p>
            <p className="mt-4 text-sm text-muted">By <Link className="text-ink" href={`/author/${hero.authorId}`}>{hero.authorName}</Link> · {hero.readingTime} min read</p>
          </div>
        </section>
      ) : <p className="py-24 text-center text-muted">No published articles yet. Create one from the dashboard.</p>}

      {rest.length > 0 && (
        <section aria-labelledby="latest" className="border-t border-line py-10">
          <h2 id="latest" className="mb-6 font-serif text-2xl font-semibold">Latest</h2>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{rest.map((p) => <PostCard key={p.id} p={p} />)}</div>
        </section>
      )}

      {reviews.rows.length > 0 && (
        <section aria-labelledby="rev" className="border-t border-line py-10">
          <h2 id="rev" className="mb-6 font-serif text-2xl font-semibold">Top reviews</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {reviews.rows.map((p) => (
              <li key={p.id} className="rounded-xl border border-line bg-surface p-4">
                <Stars n={p.rating ?? 0} />
                <p className="mt-1 font-serif text-lg font-semibold leading-snug"><Link href={`/blog/${p.slug}`} className="hover:text-accent">{p.title}</Link></p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sections.map(({ c, posts }) => (
        <section key={c.id} aria-labelledby={`c-${c.slug}`} className="border-t border-line py-10">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 id={`c-${c.slug}`} className="font-serif text-2xl font-semibold">{c.name}</h2>
            <Link href={`/category/${c.slug}`} className="text-sm text-accent">All {c.count}</Link>
          </div>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p) => <PostCard key={p.id} p={p} />)}</div>
        </section>
      ))}

      {tags.length > 0 && (
        <section aria-labelledby="tg" className="border-t border-line py-10">
          <h2 id="tg" className="mb-4 font-serif text-2xl font-semibold">Popular tags</h2>
          <ul className="flex flex-wrap gap-2">{tags.map((t) => <li key={t.slug}><Link href={`/tag/${t.slug}`} className="btn btn-ghost !py-1 text-sm">#{t.name}</Link></li>)}</ul>
        </section>
      )}
    </div>
  );
}
