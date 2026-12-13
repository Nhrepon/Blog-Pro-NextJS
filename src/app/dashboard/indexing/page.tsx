import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { indexingLog } from "@/db/schema";
import { getSettings } from "@/lib/queries";
import { submitAllToIndex, submitOneToIndex } from "@/lib/actions";
import { Empty, PageHead, Panel, Table, Td } from "@/components/Dash";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Indexing() {
  if (!["admin", "editor"].includes((await auth())!.user.role)) redirect("/dashboard");
  const st = await getSettings();
  const log = await db.select().from(indexingLog).orderBy(desc(indexingLog.id)).limit(100);
  const local = /localhost|127\.0\.0\.1/.test(st.siteUrl);
  const google = st.googleIndexingEnabled === "yes" && !!process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT;
  return (
    <>
      <PageHead title="Instant indexing" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="p-4 text-sm"><p className="text-muted">IndexNow</p><p className="font-medium">{st.indexingEnabled === "yes" ? (local ? "On, paused on localhost" : "Active") : "Off"}</p>
          <p className="mt-1 text-xs text-muted">Pushes new, updated and deleted URLs to Bing, Yandex, Naver, Seznam and Yep. {st.indexNowKey && <>Key file: <code>/{st.indexNowKey}.txt</code></>}</p></Panel>
        <Panel className="p-4 text-sm"><p className="text-muted">Google Indexing API</p><p className="font-medium">{google ? "Active" : "Off"}</p>
          <p className="mt-1 text-xs text-muted">Optional. Google supports it only for JobPosting and livestream pages. For articles, rely on the sitemap and Search Console.</p></Panel>
        <Panel className="p-4 text-sm"><p className="text-muted">Automatic triggers</p><p className="font-medium">Publish, update, slug change, delete</p>
          <p className="mt-1 text-xs text-muted">Repeat submissions of the same URL are skipped for 10 minutes.</p></Panel>
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-4">
        <form action={submitAllToIndex}><button className="btn">Submit all published URLs</button></form>
        <form action={submitOneToIndex} className="flex gap-2"><input name="path" placeholder="/blog/my-post" className="field !w-64" aria-label="Path to submit" /><button className="btn btn-ghost">Submit URL</button></form>
      </div>

      <h2 className="mb-2 mt-8 font-medium">Recent submissions</h2>
      {log.length === 0 ? <Empty>Nothing submitted yet. Publish a post or use the buttons above.</Empty> : (
        <Table head={["When", "URL", "Engine", "Reason", "Result"]}>
          {log.map((l) => (
            <tr key={l.id}>
              <Td className="whitespace-nowrap">{fmtDate(l.createdAt)} {l.createdAt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</Td>
              <Td className="max-w-xs break-all">{l.url}</Td><Td>{l.engine}</Td><Td>{l.reason}{l.action === "delete" ? " (delete)" : ""}</Td>
              <Td><span className={l.status === "ok" ? "text-green-700" : l.status === "error" ? "text-red-700" : "text-muted"}>{l.status}</span> <span className="text-xs text-muted">{l.message}</span></Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
