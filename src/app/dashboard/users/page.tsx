import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/db";
import { ROLES, users } from "@/db/schema";
import { createUser, deleteUser, updateUserRole } from "@/lib/actions";
import { PageHead, Panel, Table, Td } from "@/components/Dash";
import { fmtDate } from "@/lib/utils";

export default async function Users() {
  const me = (await auth())!.user;
  if (me.role !== "admin") redirect("/dashboard");
  const rows = await db.select().from(users).orderBy(users.createdAt);
  return (
    <>
      <PageHead title="Users & roles" />
      <p className="mb-4 max-w-2xl text-sm text-muted">Admin: everything. Editor: all content, comments, messages. Author: own posts and media. Subscriber: profile only.</p>
      <Panel className="mb-6 p-4">
        <form action={createUser} className="flex flex-wrap items-end gap-3">
          <label className="text-sm">Name<input name="name" required className="field mt-1" /></label>
          <label className="text-sm">Email<input name="email" type="email" required className="field mt-1" /></label>
          <label className="text-sm">Password<input name="password" type="password" minLength={8} required className="field mt-1" /></label>
          <label className="text-sm">Role<select name="role" defaultValue="author" className="field mt-1">{ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
          <button className="btn">Add user</button>
        </form>
      </Panel>
      <Table head={["User", "Role", "Joined", ""]}>
        {rows.map((u) => (
          <tr key={u.id}>
            <Td><p className="font-medium">{u.name}</p><p className="text-muted">{u.email}</p></Td>
            <Td>
              <form action={updateUserRole.bind(null, u.id)} className="flex gap-2">
                <select name="role" defaultValue={u.role} disabled={u.id === Number(me.id)} className="field !w-32" aria-label={`Role for ${u.name}`}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
                {u.id !== Number(me.id) && <button className="btn btn-ghost">Update</button>}
              </form>
            </Td>
            <Td>{fmtDate(u.createdAt)}</Td>
            <Td>{u.id !== Number(me.id) && <form action={deleteUser.bind(null, u.id)}><button className="btn btn-danger">Delete</button></form>}</Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
