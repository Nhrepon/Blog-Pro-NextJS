import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { getComments, getPost, getRatingAgg, getSettings } from "@/lib/queries";
import { lintGraph, postGraph } from "@/lib/seo";
import { renderContent } from "@/lib/utils";
import { PageHead, Panel } from "@/components/Dash";

const PAGES: [string, string][] = [
  ["Every page", "Organization (+ContactPoint, PostalAddress, GeoCoordinates), WebSite + SearchAction, WPHeader, WPFooter, SiteNavigationElement"],
  ["Home", "CollectionPage, Blog (+BlogPosting list), ItemList"],
  ["Article", "WebPage/ItemPage, ImageObject, BlogPosting/Article/NewsArticle/TechArticle, Person, BreadcrumbList, ItemList (TOC) + WebPageElement, FAQPage, HowTo, VideoObject, Comment, InteractionCounter, SpeakableSpecification, citation"],
  ["Review", "Review, Rating, AggregateRating (3+ reader votes), positiveNotes/negativeNotes, itemReviewed (Product, Book, Movie, …)"],
  ["Category / Tag", "CollectionPage, ItemList, BreadcrumbList, about"],
  ["Author", "ProfilePage, Person, ItemList, knowsAbout"],
  ["About", "AboutPage, Organization.member, Person[]"],
  ["Contact", "ContactPage, ContactPoint[]"],
  ["Search", "SearchResultsPage, ItemList"],
];

export default async function SchemaPage({ searchParams }: { searchParams: Promise<{ post?: string }> }) {
  const wanted = (await searchParams).post;
  if (!["admin", "editor"].includes((await auth())!.user.role)) redirect("/dashboard");
  const st = await getSettings();
  const list = await db.select({ id: posts.id, title: posts.title, slug: posts.slug }).from(posts).where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt)).limit(100);
  const sel = list.find((p) => String(p.id) === wanted) ?? list[0];
  let graph: Record<string, any>[] = [];
  if (sel) {
    const p = await getPost(sel.slug);
    if (p) graph = postGraph(st, p, await getComments(p.post.id), renderContent(p.post.content).toc, await getRatingAgg(p.post.id)) as Record<string, any>[];
  }
  const types = [...new Set(graph.flatMap((n) => [].concat(n["@type"])))];
  const lint = lintGraph(graph);
  const url = sel ? `${st.siteUrl}/blog/${sel.slug}` : st.siteUrl;
  return (
    <>
      <PageHead title="Schema & AI agents" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-4 text-sm">
          <p className="font-medium">AI agent interfaces</p>
          <ul className="mt-2 space-y-1.5 text-muted">
            <li><b className="text-ink">MCP server</b> {st.mcpEnabled === "yes" ? "on" : "off"}: <code>{st.siteUrl}/api/mcp</code> (read-only tools: search_articles, get_article, list_recent_articles, list_categories)</li>
            <li><b className="text-ink">Server card</b>: <a className="text-accent" href="/.well-known/mcp-server-card">/.well-known/mcp-server-card</a> (draft discovery format)</li>
            <li><b className="text-ink">WebMCP</b> {st.webmcpEnabled === "yes" ? "on" : "off"}: search form and contact form annotated, plus search_articles, list_categories and get_current_article tools via <code>registerTool</code> (Chrome preview)</li>
            <li><b className="text-ink">Also</b>: <a className="text-accent" href="/llms.txt">llms.txt</a>, <a className="text-accent" href="/feed.xml">RSS</a>, <a className="text-accent" href="/sitemap.xml">sitemap</a></li>
          </ul>
          <p className="mt-3 text-xs text-muted">Test MCP: <code>curl -X POST {st.siteUrl}/api/mcp -H &quot;Content-Type: application/json&quot; -d &#39;&#123;&quot;jsonrpc&quot;:&quot;2.0&quot;,&quot;id&quot;:1,&quot;method&quot;:&quot;tools/list&quot;&#125;&#39;</code></p>
        </Panel>
        <Panel className="p-4 text-sm">
          <p className="font-medium">Schema emitted per page type</p>
          <dl className="mt-2 space-y-1.5">{PAGES.map(([k, v]) => <div key={k}><dt className="inline font-medium">{k}: </dt><dd className="inline text-muted">{v}</dd></div>)}</dl>
        </Panel>
      </div>

      <h2 className="mb-2 mt-8 font-medium">Article preview</h2>
      {!sel ? <p className="text-muted">Publish a post to preview its structured data.</p> : (
        <>
          <form className="mb-4 flex flex-wrap items-center gap-3">
            <select name="post" defaultValue={sel.id} className="field !w-80" aria-label="Post">{list.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
            <button className="btn btn-ghost">Preview</button>
            <a className="text-sm text-accent" target="_blank" rel="noopener" href={`https://search.google.com/test/rich-results?url=${encodeURIComponent(url)}`}>Google Rich Results Test</a>
            <a className="text-sm text-accent" target="_blank" rel="noopener" href={`https://validator.schema.org/#url=${encodeURIComponent(url)}`}>Schema.org validator</a>
            <Link className="text-sm text-accent" href={`/dashboard/posts/${sel.id}`}>Edit post</Link>
          </form>
          <p className="mb-2 text-sm text-muted">Types: {types.join(", ")}</p>
          <Panel className="mb-4 divide-y divide-line">{lint.map((l) => <p key={l.msg} className="px-4 py-2 text-sm"><span className={l.ok ? "text-green-700" : "text-red-700"}>{l.ok ? "✓" : "✗"}</span> {l.msg}</p>)}</Panel>
          <pre className="max-h-[32rem] overflow-auto rounded-xl border border-line bg-surface p-4 text-xs">{JSON.stringify(graph, (_, v) => v ?? undefined, 2)}</pre>
        </>
      )}
      <p className="mt-4 max-w-3xl text-xs text-muted">Google only shows rich results for some types: FAQ rich results are limited to well-known government and health sites, and HowTo rich results were retired. That markup still helps other search engines and AI systems read the page. Always confirm with the Rich Results Test.</p>
    </>
  );
}
