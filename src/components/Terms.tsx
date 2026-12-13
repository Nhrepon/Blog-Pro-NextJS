import { db } from "@/db";
import { categories, tags } from "@/db/schema";
import { deleteTerm, saveTerm } from "@/lib/actions";
import { Empty, Panel, Table, Td } from "./Dash";

export async function Terms({ kind }: { kind: "categories" | "tags" }) {
  const rows: { id: number; name: string; slug: string; description?: string | null }[] = await (kind === "categories" ? db.select().from(categories) : db.select().from(tags));
  const save = saveTerm.bind(null, kind);
  return (
    <>
      <Panel className="mb-6 p-4">
        <form action={save} className="flex flex-wrap items-end gap-3">
          <label className="text-sm">Name<input name="name" required className="field mt-1" /></label>
          <label className="text-sm">Slug<input name="slug" placeholder="auto" className="field mt-1" /></label>
          {kind === "categories" && <label className="flex-1 text-sm">Description<input name="description" className="field mt-1" /></label>}
          <button className="btn">Add</button>
        </form>
      </Panel>
      {rows.length === 0 ? <Empty>Nothing yet.</Empty> : (
        <Table head={["Edit", ""]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <Td>
                <form action={save} className="flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input name="name" defaultValue={r.name} className="field !w-44" aria-label="Name" />
                  <input name="slug" defaultValue={r.slug} className="field !w-44" aria-label="Slug" />
                  {kind === "categories" && <input name="description" defaultValue={r.description ?? ""} className="field !w-72" aria-label="Description" />}
                  <button className="btn btn-ghost">Save</button>
                </form>
              </Td>
              <Td><form action={deleteTerm.bind(null, kind, r.id)}><button className="btn btn-danger">Delete</button></form></Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
