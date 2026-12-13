import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { categories, postTags, posts, tags } from "@/db/schema";
import { PageHead } from "@/components/Dash";
import { scoreCtxForUser } from "@/lib/scorectx";
import { PostForm } from "@/components/PostForm";
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const s = (await auth())!.user;
  const [post] = await db.select().from(posts).where(eq(posts.id, Number((await params).id)));
  if (!post || (s.role === "author" && post.authorId !== Number(s.id))) notFound();
  const t = await db.select({ name: tags.name }).from(postTags).innerJoin(tags, eq(tags.id, postTags.tagId)).where(eq(postTags.postId, post.id));
  return <><PageHead title="Edit post" /><PostForm post={post} cats={await db.select().from(categories)} tagNames={t.map((x) => x.name).join(", ")} ctx={await scoreCtxForUser(post.authorId)} /></>;
}
