import Link from "next/link";
import type { PostCardData } from "@/lib/queries";
import { fmtDate } from "@/lib/utils";

export function Stars({ n }: { n: number }) {
  return <span aria-label={`${n} out of 5`} className="text-accent tracking-tight">{"★".repeat(n)}<span className="text-line">{"★".repeat(5 - n)}</span></span>;
}

export function PostCard({ p, priority = false }: { p: PostCardData; priority?: boolean }) {
  return (
    <article className="group flex flex-col" itemScope itemType="https://schema.org/BlogPosting">
      <link itemProp="url" href={`/blog/${p.slug}`} />{p.authorName && <meta itemProp="author" content={p.authorName} />}
      <Link href={`/blog/${p.slug}`} className="block overflow-hidden rounded-lg bg-line aspect-[16/10]" tabIndex={-1} aria-hidden>
        {p.thumbnail && <img src={p.thumbnail} alt="" width={640} height={400} loading={priority ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
      </Link>
      <div className="mt-3 flex items-center gap-2 text-xs text-muted">
        {p.categoryName && <Link href={`/category/${p.categorySlug}`} className="font-medium text-accent">{p.categoryName}</Link>}
        <time itemProp="datePublished" dateTime={p.publishedAt?.toISOString()}>{fmtDate(p.publishedAt)}</time>
        <span>{p.readingTime} min read</span>
      </div>
      <h3 itemProp="headline" className="mt-1 font-serif text-xl font-semibold leading-snug"><Link href={`/blog/${p.slug}`} className="hover:text-accent">{p.title}</Link></h3>
      {p.type === "review" && p.rating && <div className="mt-1 text-sm"><Stars n={p.rating} /></div>}
      {p.excerpt && <p className="mt-1 line-clamp-2 text-sm text-muted">{p.excerpt}</p>}
    </article>
  );
}

export const PostGrid = ({ posts }: { posts: PostCardData[] }) => (
  <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p) => <PostCard key={p.id} p={p} />)}</div>
);
