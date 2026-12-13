import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { saveProfile } from "@/lib/actions";
import { PageHead, Panel } from "@/components/Dash";
import { ThumbnailField } from "@/components/ThumbnailField";

export default async function Profile() {
  const [u] = await db.select().from(users).where(eq(users.id, Number((await auth())!.user.id)));
  const F = ({ n, t, v, type = "text" }: { n: string; t: string; v?: string | null; type?: string }) => <label className="block text-sm font-medium">{t}<input name={n} type={type} defaultValue={v ?? ""} className="field mt-1 font-normal" /></label>;
  return (
    <>
      <PageHead title="My profile" />
      <form action={saveProfile} className="max-w-xl space-y-4">
        <Panel className="space-y-4 p-5">
          <p className="text-sm text-muted">This appears in your author card, author page and Person schema, which supports E-E-A-T and AI citation.</p>
          <F n="name" t="Display name" v={u.name} /><F n="jobTitle" t="Job title or expertise" v={u.jobTitle} />
          <label className="block text-sm font-medium">Bio<textarea name="bio" rows={4} defaultValue={u.bio ?? ""} className="field mt-1 font-normal" /></label>
          <div><p className="mb-1 text-sm font-medium">Avatar</p><ThumbnailField name="avatar" defaultValue={u.avatar ?? ""} /></div>
          <F n="website" t="Website" v={u.website} /><F n="twitter" t="X handle" v={u.twitter} />
          <F n="password" t="New password (leave empty to keep)" type="password" />
        </Panel>
        <button className="btn">Save profile</button>
      </form>
    </>
  );
}
