import { desc } from "drizzle-orm";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { deleteMessage, toggleMessage } from "@/lib/actions";
import { Empty, PageHead, Panel } from "@/components/Dash";
import { fmtDate } from "@/lib/utils";

export default async function Messages() {
  const rows = await db.select().from(messages).orderBy(desc(messages.createdAt)).limit(200);
  return (
    <>
      <PageHead title="Messages" />
      {rows.length === 0 ? <Empty>Your inbox is empty.</Empty> : (
        <div className="space-y-3">
          {rows.map((m) => (
            <Panel key={m.id} className={`p-4 ${m.read ? "" : "border-l-4 !border-l-accent"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><p className="font-medium">{m.subject}</p><p className="text-sm text-muted">{m.name} · <a className="text-accent" href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`}>{m.email}</a> · {m.topic} · {fmtDate(m.createdAt)}</p></div>
                <div className="flex gap-2">
                  <form action={toggleMessage.bind(null, m.id, !m.read)}><button className="btn btn-ghost !py-1 text-xs">{m.read ? "Mark unread" : "Mark read"}</button></form>
                  <form action={deleteMessage.bind(null, m.id)}><button className="btn btn-danger !py-1 text-xs">Delete</button></form>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm">{m.body}</p>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
