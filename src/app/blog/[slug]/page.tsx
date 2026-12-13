import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { posts, redirects } from "@/db/schema";
import { AuthorCard } from "@/components/AuthorCard";
import { CommentForm } from "@/components/Forms";
import { Comments } from "@/components/Comments";
import { JsonLd } from "@/components/JsonLd";
import { PostGrid, Stars } from "@/components/PostCard";
import { Share } from "@/components/Share";
import { TOC } from "@/components/TOC";
import { ViewTracker } from "@/components/ViewTracker";
import { getAdjacent, getComments, getPost, getRatingAgg, getRelated, getSettings } from "@/lib/queries";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { RatingWidget } from "@/components/RatingWidget";
import { WebMcp } from "@/components/WebMcp";
import { abs, fmtDate, lines, renderContent } from "@/lib/utils";
import { citation, postGraph } from "@/lib/seo";

export const revalidate = 300;

export async function generateStaticParams() {
  try { return await db.select({ slug: posts.slug }).from(posts).where(eq(posts.status, "published")).limit(100); } catch { return []; }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [p, st] = await Promise.all([getPost(slug), getSettings()]);
  if (!p) return {};
  const x = p.post, img = abs(st.siteUrl, x.thumbnail || st.defaultOgImage);
  const desc = x.metaDescription || x.excerpt || undefined;
  const author = p.author?.name;
  return {
    title: x.metaTitle || x.title, description: desc, alternates: { canonical: `/blog/${x.slug}` },
    authors: author ? [{ name: author, url: `${st.siteUrl}/author/${p.author!.id}` }] : undefined,
    keywords: p.tags.map((t) => t.name),
    openGraph: { type: "article", title: x.title, description: desc, url: `/blog/${x.slug}`, images: img ? [img] : undefined, publishedTime: x.publishedAt?.toISOString(), modifiedTime: x.updatedAt.toISOString(), authors: author ? [author] : undefined, section: p.categoryName ?? undefined, tags: p.tags.map((t) => t.name) },
    twitter: { card: "summary_large_image", title: x.title, description: desc, images: img ? [img] : undefined },
    other: {
      citation_title: x.title, citation_publication_date: x.publishedAt?.toISOString().slice(0, 10) ?? "",
      ...(author && { citation_author: author }), citation_online_date: x.updatedAt.toISOString().slice(0, 10),
      "article:modified_time": x.updatedAt.toISOString(),
    },
  };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) {
    const [r] = await db.select().from(redirects).where(eq(redirects.fromPath, `/blog/${slug}`)).limit(1);
    if (r) permanentRedirect(r.toPath);
    notFound();
  }
  const { post } = p;
  const st = await getSettings();
  const [related, nav, comments, rating] = await Promise.all([getRelated(post.id, post.categoryId), getAdjacent(post.publishedAt!), getComments(post.id), getRatingAgg(post.id)]);
  const { html, toc } = renderContent(post.content);
  const url = `${st.siteUrl}/blog/${post.slug}`;
  const takeaways = lines(post.keyTakeaways);
  const faq = lines(post.faq).map((l) => l.split("|").map((x) => x.trim())).filter((x) => x.length === 2);
  const cite = citation(st, p);
  const modified = post.updatedAt.getTime() - (post.publishedAt?.getTime() ?? 0) > 86_400_000;

  return (
    <>
      <JsonLd data={postGraph(st, p, comments, toc, rating)} />
      <ViewTracker postId={post.id} path={`/blog/${post.slug}`} />
      {st.webmcpEnabled === "yes" && <WebMcp article={{ title: post.title, url, author: p.author?.name, published: post.publishedAt?.toISOString(), updated: post.updatedAt.toISOString(), category: p.categoryName ?? undefined, takeaways: takeaways, faq: faq.map(([q, a]) => ({ q, a })), citation: cite }} />}
      <article itemScope itemType="https://schema.org/BlogPosting" className="mx-auto max-w-6xl px-4 py-8">
        <meta itemProp="mainEntityOfPage" content={url} /><meta itemProp="inLanguage" content={st.inLanguage} /><meta itemProp="dateModified" content={post.updatedAt.toISOString()} />
        <meta itemProp="wordCount" content={String(post.content.split(/\s+/).length)} /><meta itemProp="timeRequired" content={`PT${post.readingTime}M`} />
        {p.categoryName && <meta itemProp="articleSection" content={p.categoryName} />}{p.tags.length > 0 && <meta itemProp="keywords" content={p.tags.map((t) => t.name).join(", ")} />}
        <meta itemProp="isAccessibleForFree" content="true" />
        <div itemProp="publisher" itemScope itemType="https://schema.org/Organization"><meta itemProp="name" content={st.orgName} /><link itemProp="url" href={st.siteUrl} />
          {st.orgLogo && <div itemProp="logo" itemScope itemType="https://schema.org/ImageObject"><meta itemProp="url" content={abs(st.siteUrl, st.orgLogo)} /></div>}</div>
        <Breadcrumbs base={st.siteUrl} items={[...(p.categoryName ? [{ name: p.categoryName, path: `/category/${p.categorySlug}` }] : []), { name: post.title, path: `/blog/${post.slug}` }]} />

        <header className="mx-auto mt-6 max-w-3xl text-center">
          <h1 itemProp="headline" className="post-title font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{post.title}</h1>
          {post.excerpt && <p itemProp="description" className="mt-4 text-lg text-muted">{post.excerpt}</p>}
          {post.type === "review" && post.rating && (
            <div className="mt-3 text-lg" itemScope itemType="https://schema.org/Review">
              <meta itemProp="name" content={post.title} /><meta itemProp="reviewBody" content={post.excerpt ?? post.title} /><link itemProp="url" href={url} />
              <span itemProp="itemReviewed" itemScope itemType={`https://schema.org/${post.itemType}`}><meta itemProp="name" content={post.itemName || post.title} />{post.thumbnail && <link itemProp="image" href={abs(st.siteUrl, post.thumbnail)} />}</span>
              <span itemProp="reviewRating" itemScope itemType="https://schema.org/Rating"><meta itemProp="worstRating" content="1" /><meta itemProp="bestRating" content="5" /><meta itemProp="ratingValue" content={String(post.rating)} /><Stars n={post.rating} /></span>
              <span className="ml-1 text-sm text-muted">{post.rating}/5{post.itemName ? ` · ${post.itemName}` : ""}</span>
              {p.author && <span itemProp="author" itemScope itemType="https://schema.org/Person"><meta itemProp="name" content={p.author.name} /></span>}
              <meta itemProp="datePublished" content={post.publishedAt?.toISOString()} />
            </div>
          )}
          <p className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted">
            {p.author && <span itemProp="author" itemScope itemType="https://schema.org/Person">By <Link rel="author" itemProp="url" href={`/author/${p.author.id}`} className="text-ink font-medium"><span itemProp="name">{p.author.name}</span></Link></span>}
            <span>Published <time itemProp="datePublished" dateTime={post.publishedAt?.toISOString()}>{fmtDate(post.publishedAt)}</time></span>
            {modified && <span>Updated <time itemProp="dateModified" dateTime={post.updatedAt.toISOString()}>{fmtDate(post.updatedAt)}</time></span>}
            <span>{post.readingTime} min read</span><span>{post.views.toLocaleString()} views</span>
          </p>
        </header>

        {post.thumbnail && <img src={post.thumbnail} itemProp="image" alt={post.title} width={1200} height={675} fetchPriority="high" className="mx-auto mt-8 w-full max-w-4xl rounded-xl object-cover aspect-[16/9]" />}

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_16rem] lg:justify-center">
          <div className="min-w-0 justify-self-center w-full max-w-[68ch]">
            {st.showKeyTakeaways === "yes" && takeaways.length > 0 && (
              <section aria-labelledby="kt" className="key-takeaways mb-8 rounded-xl bg-accent-soft p-5">
                <h2 id="kt" className="font-medium">Key takeaways</h2>
                <ul className="mt-2 list-disc pl-5 space-y-1">{takeaways.map((t, i) => <li key={i}>{t}</li>)}</ul>
              </section>
            )}
            <div className="lg:hidden mb-8"><TOC items={toc} /></div>
            <div itemProp="articleBody" className="prose prose-neutral max-w-none" dangerouslySetInnerHTML={{ __html: html }} />

            {faq.length > 0 && (
              <section aria-labelledby="faq" className="mt-10" itemScope itemType="https://schema.org/FAQPage">
                <h2 id="faq" className="font-serif text-2xl font-semibold">Frequently asked questions</h2>
                <dl className="mt-4 divide-y divide-line">{faq.map(([q, a]) => <div key={q} className="py-3" itemProp="mainEntity" itemScope itemType="https://schema.org/Question"><dt className="font-medium" itemProp="name">{q}</dt><dd className="mt-1 text-muted" itemProp="acceptedAnswer" itemScope itemType="https://schema.org/Answer"><span itemProp="text">{a}</span></dd></div>)}</dl>
              </section>
            )}

            {p.tags.length > 0 && <ul aria-label="Tags" className="mt-10 flex flex-wrap gap-2">{p.tags.map((t) => <li key={t.slug}><Link rel="tag" href={`/tag/${t.slug}`} className="btn btn-ghost !py-1 text-sm">#{t.name}</Link></li>)}</ul>}
            <div className="mt-6"><Share url={url} title={post.title} /></div>
            {post.type === "review" && st.ratingsEnabled === "yes" && <RatingWidget postId={post.id} avg={rating.avg} count={rating.count} />}

            <section aria-labelledby="cite" className="mt-8 rounded-xl border border-line bg-surface p-4 text-sm">
              <h2 id="cite" className="font-medium">Cite this article</h2>
              <p className="mt-1 select-all text-muted">{cite}</p>
            </section>

            <div className="mt-8">{p.author && <AuthorCard a={p.author} count={p.authorPosts} />}</div>

            <nav aria-label="Post navigation" className="mt-10 grid gap-4 sm:grid-cols-2">
              {nav.prev ? <Link rel="prev" href={`/blog/${nav.prev.slug}`} className="rounded-xl border border-line bg-surface p-4 hover:border-accent"><span className="text-xs text-muted">Previous</span><span className="block font-serif font-semibold">{nav.prev.title}</span></Link> : <span />}
              {nav.next && <Link rel="next" href={`/blog/${nav.next.slug}`} className="rounded-xl border border-line bg-surface p-4 text-right hover:border-accent"><span className="text-xs text-muted">Next</span><span className="block font-serif font-semibold">{nav.next.title}</span></Link>}
            </nav>
          </div>
          <aside className="hidden lg:block"><div className="sticky top-20"><TOC items={toc} /></div></aside>
        </div>

        <section id="comments" aria-labelledby="cm" className="mx-auto mt-14 max-w-[68ch]">
          <h2 id="cm" className="font-serif text-2xl font-semibold">{comments.length} {comments.length === 1 ? "comment" : "comments"}</h2>
          <Comments comments={comments} postId={post.id} open={st.commentsEnabled === "yes"} />
          {st.commentsEnabled === "yes" ? <div className="mt-8"><h3 className="mb-3 font-medium">Leave a comment</h3><CommentForm postId={post.id} /></div> : <p className="mt-6 text-muted">Comments are closed.</p>}
        </section>

        {related.length > 0 && (
          <section aria-labelledby="rel" className="mt-16 border-t border-line pt-10">
            <h2 id="rel" className="mb-6 font-serif text-2xl font-semibold">Related articles</h2>
            <PostGrid posts={related} />
          </section>
        )}
      </article>
    </>
  );
}
