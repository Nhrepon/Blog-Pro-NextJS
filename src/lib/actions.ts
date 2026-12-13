"use server";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import { auth, signIn, AuthError } from "@/auth";
import { db } from "@/db";
import * as s from "@/db/schema";
import { SETTING_FIELDS } from "./settings";
import { getSettings } from "./queries";
import { submitUrls } from "./indexing";
import { lines, rateLimit, readingTime, slugify, str } from "./utils";

type State = { ok: boolean; msg: string } | null;
const refresh = () => revalidatePath("/", "layout");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function need(roles: s.Role[]) {
  const session = await auth();
  const u = session?.user;
  if (!u || !roles.includes(u.role as s.Role)) throw new Error("Forbidden");
  return { id: Number(u.id), role: u.role as s.Role };
}
async function ip() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/* ---------- auth ---------- */
export async function login(fd: FormData) {
  try {
    await signIn("credentials", { email: str(fd, "email"), password: String(fd.get("password") ?? ""), redirectTo: "/dashboard" });
  } catch (e) {
    if (e instanceof AuthError) redirect("/login?error=1");
    throw e;
  }
}

/* ---------- public forms ---------- */
type Comment = typeof s.comments.$inferSelect;
/** Find the comment to attach a reply to. Threads are capped at 3 levels deep; deeper replies attach as siblings. */
async function resolveParent(postId: number, parentId: number, needApproved: boolean): Promise<Comment | null> {
  const [parent] = await db.select().from(s.comments).where(and(eq(s.comments.id, parentId), eq(s.comments.postId, postId)));
  if (!parent || (needApproved && parent.status !== "approved")) return null;
  let depth = 1, cur = parent;
  while (cur.parentId && depth < 10) {
    const [n] = await db.select().from(s.comments).where(eq(s.comments.id, cur.parentId));
    if (!n) break;
    cur = n; depth++;
  }
  if (depth >= 3 && parent.parentId) {
    const [p2] = await db.select().from(s.comments).where(eq(s.comments.id, parent.parentId));
    return p2 ?? parent;
  }
  return parent;
}

export async function submitComment(_: State, fd: FormData): Promise<State> {
  if (fd.get("website")) return { ok: true, msg: "Thanks!" }; // honeypot
  const st = await getSettings();
  if (st.commentsEnabled !== "yes") return { ok: false, msg: "Comments are closed." };
  const postId = Number(fd.get("postId")), parentRaw = Number(fd.get("parentId")) || null;
  const name = str(fd, "name"), email = str(fd, "email").toLowerCase(), body = str(fd, "body");
  if (name.length < 2 || !EMAIL.test(email) || body.length < 3 || body.length > 3000) return { ok: false, msg: "Please add your name, a valid email and a comment (max 3000 characters)." };
  if (!rateLimit(`c:${await ip()}`, 5, 10 * 60_000)) return { ok: false, msg: "You're commenting too fast. Try again in a few minutes." };
  const [post] = await db.select({ slug: s.posts.slug }).from(s.posts).where(eq(s.posts.id, postId)).limit(1);
  if (!post) return { ok: false, msg: "Post not found." };
  let parentId: number | null = null;
  if (parentRaw) {
    const parent = await resolveParent(postId, parentRaw, true);
    if (!parent) return { ok: false, msg: "The comment you replied to is no longer available." };
    parentId = parent.id;
  }
  // spam heuristics: too many links or blocklist hit
  const links = (body.match(/https?:\/\/|www\./gi) || []).length;
  const hay = `${name} ${email} ${body}`.toLowerCase();
  const spam = links > 2 || lines(st.commentBlocklist).some((w) => hay.includes(w.toLowerCase()));
  let status: "approved" | "pending" | "spam" = spam ? "spam" : st.commentsModeration === "yes" ? "pending" : "approved";
  if (status === "pending" && st.commentsTrusted === "yes") {
    const [prev] = await db.select({ id: s.comments.id }).from(s.comments).where(and(eq(s.comments.email, email), eq(s.comments.status, "approved"))).limit(1);
    if (prev) status = "approved";
  }
  await db.insert(s.comments).values({ postId, parentId, name, email, body, status });
  revalidatePath(`/blog/${post.slug}`);
  return { ok: true, msg: status === "approved" ? (parentId ? "Reply posted." : "Comment posted.") : "Thanks! Your comment will appear after review." };
}

export async function replyToComment(commentId: number, fd: FormData) {
  const me = await need(["admin", "editor"]);
  const body = str(fd, "body");
  if (body.length < 2 || body.length > 3000) return;
  const [c] = await db.select().from(s.comments).where(eq(s.comments.id, commentId));
  if (!c) return;
  const parent = await resolveParent(c.postId, c.id, false);
  const [u] = await db.select({ name: s.users.name, email: s.users.email }).from(s.users).where(eq(s.users.id, me.id));
  await db.insert(s.comments).values({ postId: c.postId, parentId: parent?.id ?? c.id, userId: me.id, name: u.name, email: u.email, body, status: "approved" });
  if (c.status !== "approved") await db.update(s.comments).set({ status: "approved" }).where(eq(s.comments.id, c.id)); // replying publishes the parent
  refresh();
}

export async function deleteSpam() {
  await need(["admin", "editor"]);
  await db.delete(s.comments).where(eq(s.comments.status, "spam"));
  refresh();
}

/* ---------- reader ratings ---------- */
export async function ratePost(postId: number, value: number): Promise<State> {
  const st = await getSettings();
  if (st.ratingsEnabled !== "yes" || !Number.isInteger(value) || value < 1 || value > 5) return { ok: false, msg: "Rating unavailable." };
  const h = await headers();
  const voter = createHash("sha256").update(`${await ip()}|${h.get("user-agent") ?? ""}|${process.env.AUTH_SECRET ?? ""}`).digest("hex").slice(0, 32);
  if (!rateLimit(`r:${voter}`, 10, 10 * 60_000)) return { ok: false, msg: "Too many votes. Try again later." };
  const [post] = await db.select({ slug: s.posts.slug, type: s.posts.type }).from(s.posts).where(eq(s.posts.id, postId));
  if (!post || post.type !== "review") return { ok: false, msg: "Post not found." };
  const [prev] = await db.select({ id: s.ratings.id }).from(s.ratings).where(and(eq(s.ratings.postId, postId), eq(s.ratings.voter, voter)));
  if (prev) await db.update(s.ratings).set({ value }).where(eq(s.ratings.id, prev.id));
  else await db.insert(s.ratings).values({ postId, voter, value });
  revalidatePath(`/blog/${post.slug}`);
  return { ok: true, msg: "Thanks for rating!" };
}

/* ---------- indexing ---------- */
export async function submitAllToIndex() {
  await need(["admin", "editor"]);
  const rows = await db.select({ slug: s.posts.slug }).from(s.posts).where(and(eq(s.posts.status, "published"))).limit(100);
  await submitUrls(["/", ...rows.map((r) => `/blog/${r.slug}`)], "manual: all", { force: true });
  revalidatePath("/dashboard/indexing");
}
export async function submitOneToIndex(fd: FormData) {
  await need(["admin", "editor"]);
  const p = str(fd, "path");
  if (p.startsWith("/")) await submitUrls([p], "manual", { force: true });
  revalidatePath("/dashboard/indexing");
}

export async function submitContact(_: State, fd: FormData): Promise<State> {
  if (fd.get("website")) return { ok: true, msg: "Thanks!" };
  const name = str(fd, "name"), email = str(fd, "email"), subject = str(fd, "subject"), topic = str(fd, "topic"), body = str(fd, "body");
  if (name.length < 2 || !EMAIL.test(email) || subject.length < 3 || body.length < 10 || body.length > 5000) return { ok: false, msg: "Please complete every field with a valid email and a message of at least 10 characters." };
  if (fd.get("consent") !== "on") return { ok: false, msg: "Please accept the privacy note." };
  if (!rateLimit(`m:${await ip()}`, 3, 30 * 60_000)) return { ok: false, msg: "Too many messages. Please try again later." };
  await db.insert(s.messages).values({ name, email, subject, topic, body });
  return { ok: true, msg: "Message sent. We reply within two working days." };
}

/* ---------- posts ---------- */
async function uniqueSlug(base: string, ignoreId?: number) {
  let slug = slugify(base) || "post", n = 1;
  while (true) {
    const w = ignoreId ? and(eq(s.posts.slug, slug), ne(s.posts.id, ignoreId)) : eq(s.posts.slug, slug);
    if (!(await db.select({ id: s.posts.id }).from(s.posts).where(w).limit(1)).length) return slug;
    slug = `${slugify(base)}-${++n}`;
  }
}

export async function savePost(id: number | null, fd: FormData) {
  const me = await need(["admin", "editor", "author"]);
  let existing: typeof s.posts.$inferSelect | undefined;
  if (id) {
    [existing] = await db.select().from(s.posts).where(eq(s.posts.id, id)).limit(1);
    if (!existing || (me.role === "author" && existing.authorId !== me.id)) throw new Error("Forbidden");
  }
  const title = str(fd, "title");
  if (!title) throw new Error("Title required");
  const content = String(fd.get("content") ?? "");
  const wantsPublish = str(fd, "status") === "published";
  const rating = Number(fd.get("rating")) || null;
  const values = {
    title, slug: await uniqueSlug(str(fd, "slug") || title, id ?? undefined),
    excerpt: str(fd, "excerpt") || null, content, thumbnail: str(fd, "thumbnail") || null,
    type: (str(fd, "type") === "review" ? "review" : "post") as "post" | "review",
    articleType: ["BlogPosting", "Article", "NewsArticle", "TechArticle", "HowTo"].includes(str(fd, "articleType")) ? str(fd, "articleType") : "BlogPosting",
    itemType: ["Product", "SoftwareApplication", "Book", "Movie", "Course", "VideoGame", "LocalBusiness", "Thing"].includes(str(fd, "itemType")) ? str(fd, "itemType") : "Product",
    pros: str(fd, "pros") || null, cons: str(fd, "cons") || null,
    itemName: str(fd, "itemName") || null, rating: rating && rating >= 1 && rating <= 5 ? rating : null,
    status: (wantsPublish ? "published" : "draft") as "published" | "draft",
    categoryId: Number(fd.get("categoryId")) || null,
    metaTitle: str(fd, "metaTitle") || null, metaDescription: str(fd, "metaDescription") || null,
    focusKeyword: str(fd, "focusKeyword") || null, keyTakeaways: str(fd, "keyTakeaways") || null, faq: str(fd, "faq") || null,
    readingTime: readingTime(content), updatedAt: new Date(),
    publishedAt: wantsPublish ? existing?.publishedAt ?? (fd.get("publishedAt") ? new Date(String(fd.get("publishedAt"))) : new Date()) : existing?.publishedAt ?? null,
  };
  let postId = id;
  if (id) await db.update(s.posts).set(values).where(eq(s.posts.id, id));
  else [{ id: postId }] = await db.insert(s.posts).values({ ...values, authorId: me.id }).returning({ id: s.posts.id });

  await db.delete(s.postTags).where(eq(s.postTags.postId, postId!));
  for (const name of str(fd, "tags").split(",").map((t) => t.trim()).filter(Boolean)) {
    const slug = slugify(name);
    if (!slug) continue;
    await db.insert(s.tags).values({ name, slug }).onConflictDoNothing();
    const [t] = await db.select().from(s.tags).where(eq(s.tags.slug, slug));
    await db.insert(s.postTags).values({ postId: postId!, tagId: t.id }).onConflictDoNothing();
  }
  const [saved] = await db.select({ slug: s.posts.slug, status: s.posts.status, at: s.posts.publishedAt }).from(s.posts).where(eq(s.posts.id, postId!));
  // slug changed on a live post: keep the old URL working with a 301
  if (existing && existing.status === "published" && existing.slug !== saved.slug) {
    await db.insert(s.redirects).values({ fromPath: `/blog/${existing.slug}`, toPath: `/blog/${saved.slug}` })
      .onConflictDoUpdate({ target: s.redirects.fromPath, set: { toPath: `/blog/${saved.slug}` } });
  }
  await db.delete(s.redirects).where(eq(s.redirects.fromPath, `/blog/${saved.slug}`));
  // instant indexing for live posts
  if (saved.status === "published" && saved.at && saved.at <= new Date()) {
    const paths = [`/blog/${saved.slug}`];
    if (!existing || existing.status !== "published") paths.push("/");
    if (existing && existing.slug !== saved.slug) paths.push(`/blog/${existing.slug}`);
    after(() => submitUrls(paths, existing ? "post updated" : "post published"));
  }
  refresh();
  redirect("/dashboard/posts");
}

export async function deletePost(id: number) {
  const me = await need(["admin", "editor", "author"]);
  const w = me.role === "author" ? and(eq(s.posts.id, id), eq(s.posts.authorId, me.id)) : eq(s.posts.id, id);
  const [old] = await db.select({ slug: s.posts.slug, status: s.posts.status }).from(s.posts).where(w);
  await db.delete(s.posts).where(w);
  if (old?.status === "published") after(() => submitUrls([`/blog/${old.slug}`, "/"], "post deleted", { deleted: true }));
  refresh();
}

/* ---------- taxonomy ---------- */
export async function saveTerm(kind: "categories" | "tags", fd: FormData) {
  await need(["admin", "editor"]);
  const name = str(fd, "name");
  if (!name) return;
  const slug = slugify(str(fd, "slug") || name);
  const id = Number(fd.get("id")) || null;
  if (kind === "categories") {
    const v = { name, slug, description: str(fd, "description") || null };
    id ? await db.update(s.categories).set(v).where(eq(s.categories.id, id)) : await db.insert(s.categories).values(v).onConflictDoNothing();
  } else {
    id ? await db.update(s.tags).set({ name, slug }).where(eq(s.tags.id, id)) : await db.insert(s.tags).values({ name, slug }).onConflictDoNothing();
  }
  refresh();
}
export async function deleteTerm(kind: "categories" | "tags", id: number) {
  await need(["admin", "editor"]);
  await (kind === "categories" ? db.delete(s.categories).where(eq(s.categories.id, id)) : db.delete(s.tags).where(eq(s.tags.id, id)));
  refresh();
}

/* ---------- moderation ---------- */
export async function setCommentStatus(id: number, status: "approved" | "pending" | "spam") {
  await need(["admin", "editor"]);
  await db.update(s.comments).set({ status }).where(eq(s.comments.id, id));
  refresh();
}
export async function deleteComment(id: number) {
  await need(["admin", "editor"]);
  await db.delete(s.comments).where(eq(s.comments.id, id));
  refresh();
}
export async function toggleMessage(id: number, read: boolean) {
  await need(["admin", "editor"]);
  await db.update(s.messages).set({ read }).where(eq(s.messages.id, id));
  revalidatePath("/dashboard", "layout");
}
export async function deleteMessage(id: number) {
  await need(["admin", "editor"]);
  await db.delete(s.messages).where(eq(s.messages.id, id));
  revalidatePath("/dashboard", "layout");
}

/* ---------- media ---------- */
export async function deleteMedia(id: number) {
  await need(["admin", "editor"]);
  await db.delete(s.media).where(eq(s.media.id, id)); // file kept on disk to avoid breaking embedded URLs
  revalidatePath("/dashboard/media");
}

/* ---------- users ---------- */
export async function createUser(fd: FormData) {
  await need(["admin"]);
  const email = str(fd, "email").toLowerCase(), pw = String(fd.get("password") ?? "");
  if (!EMAIL.test(email) || pw.length < 8 || !str(fd, "name")) return;
  const role = (s.ROLES as readonly string[]).includes(str(fd, "role")) ? (str(fd, "role") as s.Role) : "author";
  await db.insert(s.users).values({ name: str(fd, "name"), email, role, passwordHash: await bcrypt.hash(pw, 12) }).onConflictDoNothing();
  revalidatePath("/dashboard/users");
}
export async function updateUserRole(id: number, fd: FormData) {
  const me = await need(["admin"]);
  if (me.id === id) return; // never demote yourself
  const role = str(fd, "role") as s.Role;
  if ((s.ROLES as readonly string[]).includes(role)) await db.update(s.users).set({ role }).where(eq(s.users.id, id));
  refresh();
}
export async function deleteUser(id: number) {
  const me = await need(["admin"]);
  if (me.id === id) return;
  await db.delete(s.users).where(eq(s.users.id, id));
  refresh();
}
export async function saveProfile(fd: FormData) {
  const me = await need(["admin", "editor", "author", "subscriber"]);
  const v: Partial<typeof s.users.$inferInsert> = {
    name: str(fd, "name") || "Anonymous", jobTitle: str(fd, "jobTitle") || null, bio: str(fd, "bio") || null,
    avatar: str(fd, "avatar") || null, website: str(fd, "website") || null, twitter: str(fd, "twitter") || null,
  };
  const pw = String(fd.get("password") ?? "");
  if (pw.length >= 8) v.passwordHash = await bcrypt.hash(pw, 12);
  await db.update(s.users).set(v).where(eq(s.users.id, me.id));
  refresh();
}

/* ---------- settings ---------- */
export async function saveSettings(fd: FormData) {
  await need(["admin"]);
  for (const f of SETTING_FIELDS) {
    if (!fd.has(f.key)) continue;
    const value = String(fd.get(f.key) ?? "").trim();
    await db.insert(s.settings).values({ key: f.key, value }).onConflictDoUpdate({ target: s.settings.key, set: { value } });
  }
  refresh();
}

