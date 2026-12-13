"use client";
import { useActionState } from "react";
import { submitComment, submitContact } from "@/lib/actions";

const Hp = () => <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />;
const Msg = ({ s }: { s: { ok: boolean; msg: string } | null }) =>
  s && <p role="status" className={`text-sm ${s.ok ? "text-green-700" : "text-red-700"}`}>{s.msg}</p>;

export function CommentForm({ postId, parentId }: { postId: number; parentId?: number }) {
  const [state, action, pending] = useActionState(submitComment, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="postId" value={postId} />{parentId && <input type="hidden" name="parentId" value={parentId} />}<Hp />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Name<input name="name" required minLength={2} autoComplete="name" className="field mt-1" /></label>
        <label className="text-sm">Email <span className="text-muted">(never shown)</span><input name="email" type="email" required autoComplete="email" className="field mt-1" /></label>
      </div>
      <label className="block text-sm">Comment<textarea name="body" required minLength={3} maxLength={3000} rows={4} className="field mt-1" /></label>
      <div className="flex items-center gap-4"><button className="btn" disabled={pending}>{pending ? "Posting…" : parentId ? "Post reply" : "Post comment"}</button><Msg s={state} /></div>
    </form>
  );
}

export function ContactForm({ email, webmcp }: { email: string; webmcp?: boolean }) {
  const [state, action, pending] = useActionState(submitContact, null);
  return (
    <form action={action} className="space-y-4 rounded-xl border border-line bg-surface p-6" {...(webmcp ? ({ toolname: "contact_editorial_team", tooldescription: "Prepare a message to the editorial team. The visitor reviews and presses Send." } as object) : {})}>
      <Hp />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">Your name<input name="name" required autoComplete="name" className="field mt-1" /></label>
        <label className="text-sm">Email<input name="email" type="email" required autoComplete="email" className="field mt-1" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">Topic
          <select name="topic" className="field mt-1"><option>General question</option><option>Review request</option><option>Correction</option><option>Advertising or partnership</option><option>Write for us</option></select>
        </label>
        <label className="text-sm">Subject<input name="subject" required className="field mt-1" /></label>
      </div>
      <label className="block text-sm">Message<textarea name="body" required minLength={10} maxLength={5000} rows={7} className="field mt-1" /></label>
      <label className="flex gap-2 text-sm text-muted"><input type="checkbox" name="consent" required className="mt-1" /> I agree that my details are stored only to answer this message.</label>
      <div className="flex flex-wrap items-center gap-4"><button className="btn" disabled={pending}>{pending ? "Sending…" : "Send message"}</button><Msg s={state} />
        <span className="text-sm text-muted">Or email <a className="text-accent" href={`mailto:${email}`}>{email}</a></span></div>
    </form>
  );
}
