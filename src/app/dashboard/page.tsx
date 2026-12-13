import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { comments, pageViews, posts, users, messages } from "@/db/schema";
import { Panel, PageHead, Table, Td } from "@/components/Dash";

export default async function Overview() {
  const since = new Date(Date.now() - 14 * 86400_000);
  const day = sql<string>`strftime('%Y-%m-%d', ${pageViews.createdAt}, 'unixepoch')`;
  const [[pc], [dr], [cm], [ms], [us], byDay, top, refs] = await Promise.all([
    db.select({ n: sql<number>`count(*)` }).from(posts).where(eq(posts.status, "published")),
    db.select({ n: sql<number>`count(*)` }).from(posts).where(eq(posts.status, "draft")),
    db.select({ n: sql<number>`count(*)` }).from(comments).where(eq(comments.status, "pending")),
    db.select({ n: sql<number>`count(*)` }).from(messages).where(eq(messages.read, false)),
    db.select({ n: sql<number>`count(*)` }).from(users),
    db.select({ d: day, n: sql<number>`count(*)` }).from(pageViews).where(gte(pageViews.createdAt, since)).groupBy(day).orderBy(day),
    db.select({ title: posts.title, views: posts.views, slug: posts.slug }).from(posts).orderBy(desc(posts.views)).limit(5),
    db.select({ r: pageViews.referrer, n: sql<number>`count(*)` }).from(pageViews).where(and(gte(pageViews.createdAt, since), sql`${pageViews.referrer} is not null and ${pageViews.referrer} != ''`)).groupBy(pageViews.referrer).orderBy(desc(sql`count(*)`)).limit(5),
  ]);
  const total = byDay.reduce((a, b) => a + b.n, 0), max = Math.max(1, ...byDay.map((d) => d.n));
  const stats = [["Published", pc.n], ["Drafts", dr.n], ["Pending comments", cm.n], ["Unread messages", ms.n], ["Users", us.n], ["Views (14d)", total]];
  return (
    <>
      <PageHead title="Overview" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">{stats.map(([l, v]) => <Panel key={l} className="p-4"><p className="text-xs text-muted">{l}</p><p className="font-serif text-3xl font-semibold">{v}</p></Panel>)}</div>
      <Panel className="mt-6 p-5">
        <h2 className="font-medium">Page views, last 14 days</h2>
        {byDay.length ? (
          <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label="Daily page views bar chart">
            {byDay.map((d) => <div key={d.d} title={`${d.d}: ${d.n}`} className="flex-1 rounded-t bg-accent/80" style={{ height: `${(d.n / max) * 100}%`, minHeight: 2 }} />)}
          </div>
        ) : <p className="mt-3 text-sm text-muted">No visits recorded yet.</p>}
      </Panel>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div><h2 className="mb-2 font-medium">Top posts</h2><Table head={["Title", "Views"]}>{top.map((t) => <tr key={t.slug}><Td>{t.title}</Td><Td>{t.views}</Td></tr>)}</Table></div>
        <div><h2 className="mb-2 font-medium">Top referrers</h2><Table head={["Source", "Visits"]}>{refs.map((r) => <tr key={r.r}><Td>{r.r}</Td><Td>{r.n}</Td></tr>)}</Table></div>
      </div>
    </>
  );
}
