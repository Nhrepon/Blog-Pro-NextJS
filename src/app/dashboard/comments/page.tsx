import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { db } from "@/db";
import { comments, posts } from "@/db/schema";
import { deleteComment, deleteSpam, replyToComment, setCommentStatus } from "@/lib/actions";
import { Empty, PageHead, Table, Td } from "@/components/Dash";
import { fmtDate } from "@/lib/utils";

const TABS = ["pending", "approved", "spam", "all"] as const;

export default async function Comments({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = (await searchParams).status;
  const tab = (TABS as readonly string[]).includes(sp ?? "") ? (sp as (typeof TABS)[number]) : "pending";
  const parent = alias(comments, "parent");
  const q = db.select({ c: comments, title: posts.title, slug: posts.slug, parentName: parent.name })
    .from(comments).innerJoin(posts, eq(posts.id, comments.postId)).leftJoin(parent, eq(parent.id, comments.parentId));
  const [rows, counts] = await Promise.all([
    (tab === "all" ? q : q.where(eq(comments.status, tab))).orderBy(desc(comments.createdAt)).limit(200),
    db.select({ s: comments.status, n: sql<number>`count(*)` }).from(comments).groupBy(comments.status),
  ]);
  const n = (s: string) => counts.find((c) => c.s === s)?.n ?? 0;
  return (
    <>
      <PageHead title="Comments">{n("spam") > 0 && <form action={deleteSpam}><button className="btn btn-danger">Delete all spam ({n("spam")})</button></form>}</PageHead>
      <nav aria-label="Filter" className="mb-4 flex gap-2">
        {TABS.map((t) => (
          <Link key={t} href={`/dashboard/comments?status=${t}`} className={`btn !py-1 text-sm ${t === tab ? "" : "btn-ghost"}`}>
            {t[0].toUpperCase() + t.slice(1)}{t !== "all" && ` (${n(t)})`}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? <Empty>No {tab === "all" ? "" : tab} comments.</Empty> : (
        <Table head={["Comment", "On", "Status", "Actions"]}>
          {rows.map(({ c, title, slug, parentName }) => (
            <tr key={c.id}>
              <Td className="max-w-md">
                <p className="font-medium">{c.name} {c.userId && <span className="rounded bg-accent-soft px-1.5 text-xs text-accent">Team</span>} <span className="font-normal text-muted">{c.email} · {fmtDate(c.createdAt)}</span></p>
                {parentName && <p className="text-xs text-muted">In reply to {parentName}</p>}
                <p className="mt-1 whitespace-pre-line">{c.body}</p>
                <details className="mt-2"><summary className="cursor-pointer text-accent">Reply as team</summary>
                  <form action={replyToComment.bind(null, c.id)} className="mt-2 space-y-2">
                    <textarea name="body" required rows={3} className="field" aria-label="Your reply" />
                    <button className="btn !py-1 text-sm">Publish reply{c.status !== "approved" ? " and approve" : ""}</button>
                  </form>
                </details>
              </Td>
              <Td><Link className="text-accent" href={`/blog/${slug}#comment-${c.id}`}>{title}</Link></Td>
              <Td>{c.status}</Td>
              <Td className="space-y-1 whitespace-nowrap">
                {c.status !== "approved" && <form action={setCommentStatus.bind(null, c.id, "approved")}><button className="btn btn-ghost !py-0.5 text-xs">Approve</button></form>}
                {c.status === "approved" && <form action={setCommentStatus.bind(null, c.id, "pending")}><button className="btn btn-ghost !py-0.5 text-xs">Unapprove</button></form>}
                {c.status !== "spam" && <form action={setCommentStatus.bind(null, c.id, "spam")}><button className="btn btn-ghost !py-0.5 text-xs">Mark spam</button></form>}
                <form action={deleteComment.bind(null, c.id)}><button className="btn btn-danger !py-0.5 text-xs">Delete</button></form>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
