import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { categories, indexingLog, posts, users } from "@/db/schema";
import { getSettings } from "@/lib/queries";
import { scorePost, tone, bar } from "@/lib/score";
import { ctxFor } from "@/lib/scorectx";
import { lines } from "@/lib/utils";
import { Empty, PageHead, Panel, Table, Td } from "@/components/Dash";

const Pill = ({ n }: { n: number }) => <span className={`rounded px-2 py-0.5 text-xs font-medium ${tone(n)}`}>{n}</span>;

export default async function SeoCenter() {
  if (!["admin", "editor"].includes((await auth())!.user.role)) redirect("/dashboard");
  const st = await getSettings();
  const [rows, [cat], log] = await Promise.all([
    db.select({ p: posts, tagCount: sql<number>`(select count(*) from post_tags where post_id = ${posts.id})`, a: { bio: users.bio, jobTitle: users.jobTitle, website: users.website, twitter: users.twitter } })
      .from(posts).leftJoin(users, eq(posts.authorId, users.id)),
    db.select({ n: sql<number>`count(*)` }).from(categories),
    db.select({ url: indexingLog.url, status: indexingLog.status, engine: indexingLog.engine }).from(indexingLog).orderBy(desc(indexingLog.id)).limit(500),
  ]);
  const idx = new Map<string, string>();
  for (const l of log) if (l.engine === "indexnow" && !idx.has(l.url)) idx.set(l.url, l.status);

  const scored = rows.map(({ p, tagCount, a }) => ({
    p, idx: idx.get(`${st.siteUrl}/blog/${p.slug}`),
    sc: scorePost({
      title: p.title, slug: p.slug, excerpt: p.excerpt ?? "", content: p.content, metaTitle: p.metaTitle ?? "", metaDescription: p.metaDescription ?? "",
      keyTakeaways: p.keyTakeaways ?? "", faq: p.faq ?? "", thumbnail: p.thumbnail ?? "", type: p.type, rating: p.rating, itemName: p.itemName ?? "",
      hasCategory: !!p.categoryId, tags: tagCount, focusKeyword: p.focusKeyword ?? "", updatedAt: p.updatedAt,
    }, ctxFor(st, a)),
  })).sort((x, y) => x.sc.overall - y.sc.overall);
  const avg = (k: "seo" | "geo" | "aieo" | "overall") => (scored.length ? Math.round(scored.reduce((a, b) => a + b.sc[k], 0) / scored.length) : 0);

  const site: [string, boolean, string][] = [
    ["Public HTTPS site URL", /^https:\/\//.test(st.siteUrl) && !/localhost/.test(st.siteUrl), "Set your live https:// address. Canonicals, sitemap and schema depend on it."],
    ["Search engines allowed to index", st.robotsIndex === "yes", "Enable indexing in Settings → SEO."],
    ["Google Search Console verified", !!st.googleVerification, "Add the verification token, then submit /sitemap.xml."],
    ["Bing Webmaster verified", !!st.bingVerification, "Add the Bing token, then submit /sitemap.xml."],
    ["Default social image", !!st.defaultOgImage, "Set a fallback Open Graph image (1200×630)."],
    ["Organization logo", !!st.orgLogo, "Add a logo URL for Organization schema."],
    ["Social profiles (sameAs, 2+)", lines(st.orgSameAs).length >= 2, "List your profiles to strengthen entity recognition."],
    ["Real contact email", !!st.contactEmail && !/example\.com/.test(st.contactEmail), "Replace the placeholder email."],
    ["Instant indexing enabled", st.indexingEnabled === "yes", "Enable IndexNow in Settings → Indexing."],
    ["AI crawlers policy chosen on purpose", st.allowAICrawlers === "yes", "Allow AI crawlers if you want citations from AI assistants."],
    ["Region / place configured (GEO meta)", !!(st.geoRegion || st.geoPlacename), "Optional: add region and place name."],
    ["Categories exist", cat.n > 0, "Create categories for topical structure."],
    ["Analytics connected", !!st.gaId, "Optional: built-in analytics is on; add GA if you need more."],
  ];
  const siteScore = Math.round((site.filter((s) => s[1]).length / site.length) * 100);

  return (
    <>
      <PageHead title="SEO, GEO & AIEO scores" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {([["Overall", avg("overall")], ["SEO", avg("seo")], ["GEO (generative)", avg("geo")], ["AIEO (AI/entity)", avg("aieo")], ["Site health", siteScore]] as [string, number][]).map(([l, n]) => (
          <Panel key={l} className="p-4"><p className="text-xs text-muted">{l}</p><p className="font-serif text-3xl font-semibold">{n}</p><div className="mt-2 h-1.5 rounded bg-line"><div className={`h-1.5 rounded ${bar(n)}`} style={{ width: `${n}%` }} /></div></Panel>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Scores are on-page heuristics that follow published search and AI-answer best practice. They indicate readiness, not rankings or a guarantee of citation.</p>

      <h2 className="mb-2 mt-8 font-medium">Site health</h2>
      <Panel className="divide-y divide-line">
        {site.map(([l, ok, tip]) => (
          <div key={l} className="flex items-start gap-3 px-4 py-2.5 text-sm">
            <span className={ok ? "text-green-700" : "text-red-700"} aria-label={ok ? "Pass" : "Fail"}>{ok ? "✓" : "✗"}</span>
            <div><p>{l}</p>{!ok && <p className="text-muted">{tip} <Link href="/dashboard/settings" className="text-accent">Open settings</Link></p>}</div>
          </div>
        ))}
      </Panel>

      <h2 className="mb-2 mt-8 font-medium">Content scores (weakest first)</h2>
      {scored.length === 0 ? <Empty>No posts to score yet.</Empty> : (
        <Table head={["Post", "SEO", "GEO", "AIEO", "Overall", "Indexed", "Fixes"]}>
          {scored.map(({ p, sc, idx }) => (
            <tr key={p.id}>
              <Td><Link className="font-medium hover:text-accent" href={`/dashboard/posts/${p.id}`}>{p.title}</Link><p className="text-xs text-muted">{p.status} · {sc.words} words</p></Td>
              <Td><Pill n={sc.seo} /></Td><Td><Pill n={sc.geo} /></Td><Td><Pill n={sc.aieo} /></Td><Td><Pill n={sc.overall} /></Td>
              <Td className="text-xs">{p.status !== "published" ? "–" : idx === "ok" ? "Submitted" : idx ?? "Not yet"}</Td>
              <Td className="max-w-xs">
                <details><summary className="cursor-pointer text-accent">{sc.checks.filter((c) => !c.pass).length} to fix</summary>
                  <ul className="mt-1 space-y-1 text-xs">{sc.checks.filter((c) => !c.pass).sort((a, b) => b.weight - a.weight).slice(0, 8).map((c) => <li key={c.label}><span className="font-medium">{c.label}.</span> <span className="text-muted">{c.tip}</span></li>)}</ul>
                </details>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
