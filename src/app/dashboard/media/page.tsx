import { desc } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";
import { deleteMedia } from "@/lib/actions";
import { Empty, PageHead, Panel } from "@/components/Dash";
import { ThumbnailField } from "@/components/ThumbnailField";

export default async function Media() {
  const rows = await db.select().from(media).orderBy(desc(media.createdAt));
  return (
    <>
      <PageHead title="Media" />
      <Panel className="mb-6 max-w-md p-4"><p className="mb-2 text-sm font-medium">Upload an image (max 5 MB)</p><ThumbnailField name="_unused" /></Panel>
      {rows.length === 0 ? <Empty>No uploads yet.</Empty> : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
          {rows.map((m) => (
            <li key={m.id} className="rounded-xl border border-line bg-surface p-2">
              <img src={m.url} alt="" loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
              <p className="mt-2 truncate text-xs" title={m.filename}>{m.filename}</p>
              <p className="select-all truncate text-xs text-muted">{m.url}</p>
              <form action={deleteMedia.bind(null, m.id)} className="mt-1"><button className="text-xs text-red-700">Remove</button></form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
