import { CommentForm } from "./Forms";
import { fmtDate } from "@/lib/utils";

type C = { id: number; parentId: number | null; name: string; body: string; createdAt: Date; staffRole: string | null };
type Tree = Map<number | null, C[]>;

function Node({ c, tree, postId, open }: { c: C; tree: Tree; postId: number; open: boolean }) {
  const kids = tree.get(c.id) ?? [];
  const staff = c.staffRole === "admin" || c.staffRole === "editor" || c.staffRole === "author";
  return (
    <li id={`comment-${c.id}`} itemProp="comment" itemScope itemType="https://schema.org/Comment">
      <div className={`rounded-xl border bg-surface p-4 ${staff ? "border-accent/40" : "border-line"}`}>
        <p className="text-sm">
          <strong itemProp="author" itemScope itemType="https://schema.org/Person"><span itemProp="name">{c.name}</span></strong>
          {staff && <span className="ml-2 rounded bg-accent-soft px-1.5 py-0.5 text-xs text-accent">Team</span>}{" "}
          <a href={`#comment-${c.id}`} className="text-muted"><time itemProp="dateCreated" dateTime={c.createdAt.toISOString()}>{fmtDate(c.createdAt)}</time></a>
        </p>
        <p className="mt-1 whitespace-pre-line" itemProp="text">{c.body}</p>
        {open && (
          <details className="mt-2">
            <summary className="cursor-pointer text-sm text-accent">Reply</summary>
            <div className="mt-3"><CommentForm postId={postId} parentId={c.id} /></div>
          </details>
        )}
      </div>
      {kids.length > 0 && (
        <ul className="mt-3 space-y-3 border-l-2 border-line pl-4">{kids.map((k) => <Node key={k.id} c={k} tree={tree} postId={postId} open={open} />)}</ul>
      )}
    </li>
  );
}

export function Comments({ comments, postId, open }: { comments: C[]; postId: number; open: boolean }) {
  const tree: Tree = new Map();
  for (const c of comments) tree.set(c.parentId, [...(tree.get(c.parentId) ?? []), c]);
  const roots = [...(tree.get(null) ?? [])].reverse(); // newest thread first, replies oldest first
  return <ul className="mt-4 space-y-5">{roots.map((c) => <Node key={c.id} c={c} tree={tree} postId={postId} open={open} />)}</ul>;
}
