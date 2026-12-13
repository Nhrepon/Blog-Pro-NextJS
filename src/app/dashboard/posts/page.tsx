import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { categories, posts, users } from "@/db/schema";
import { deletePost } from "@/lib/actions";
import { Empty, PageHead, Table, Td } from "@/components/Dash";
import { fmtDate } from "@/lib/utils";

export default async function Posts() {
  const s = (await auth())!.user;
  const q = db.select({ id: posts.id, title: posts.title, slug: posts.slug, status: posts.status, type: posts.type, views: posts.views, at: posts.updatedAt, cat: categories.name, author: users.name })
    .from(posts).leftJoin(categories, eq(posts.categoryId, categories.id)).leftJoin(users, eq(posts.authorId, users.id));
  const rows = await (s.role === "author" ? q.where(eq(posts.authorId, Number(s.id))) : q).orderBy(desc(posts.updatedAt));
  return (
    <>
      <PageHead title="Posts & reviews"><Link href="/dashboard/posts/new" className="btn">New post</Link></PageHead>
      {rows.length === 0 ? <Empty>No posts yet. Write your first one.</Empty> : (
        <Table head={["Title", "Type", "Category", "Author", "Status", "Views", "Updated", ""]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <Td><Link className="font-medium hover:text-accent" href={`/dashboard/posts/${r.id}`}>{r.title}</Link></Td>
              <Td>{r.type}</Td><Td>{r.cat ?? "None"}</Td><Td>{r.author}</Td>
              <Td><span className={r.status === "published" ? "text-green-700" : "text-muted"}>{r.status}</span></Td>
              <Td>{r.views}</Td><Td>{fmtDate(r.at)}</Td>
              <Td className="whitespace-nowrap">
                {r.status === "published" && <Link className="mr-2 text-accent" href={`/blog/${r.slug}`}>View</Link>}
                <form action={deletePost.bind(null, r.id)} className="inline"><button className="btn btn-danger !py-0.5 !px-2 text-xs">Delete</button></form>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
