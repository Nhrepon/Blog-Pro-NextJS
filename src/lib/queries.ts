import { cache } from "react";
import { and, desc, eq, inArray, like, lt, gt, lte, ne, or, sql, asc } from "drizzle-orm";
import { db } from "@/db";
import { categories, comments, postTags, posts, ratings, settings, tags, users } from "@/db/schema";
import { SETTING_FIELDS } from "./settings";

export async function loadSettings() {
  const m: Record<string, string> = {};
  for (const f of SETTING_FIELDS) m[f.key] = f.def;
  try {
    for (const r of await db.select().from(settings)) m[r.key] = r.value;
  } catch {}
  m.siteUrl = m.siteUrl.replace(/\/$/, "");
  return m;
}
export const getSettings = cache(loadSettings);

const card = {
  id: posts.id, title: posts.title, slug: posts.slug, excerpt: posts.excerpt, thumbnail: posts.thumbnail,
  type: posts.type, rating: posts.rating, readingTime: posts.readingTime, publishedAt: posts.publishedAt,
  views: posts.views, categoryName: categories.name, categorySlug: categories.slug,
  authorId: users.id, authorName: users.name,
};
export type PostCardData = Awaited<ReturnType<typeof listPosts>>["rows"][number];

const live = () => and(eq(posts.status, "published"), lte(posts.publishedAt, new Date()));

export async function listPosts(o: { categoryId?: number; tagId?: number; authorId?: number; type?: "post" | "review"; q?: string; page?: number; limit?: number } = {}) {
  const limit = o.limit ?? 12;
  const page = Math.max(1, o.page ?? 1);
  const conds = [live()];
  if (o.categoryId) conds.push(eq(posts.categoryId, o.categoryId));
  if (o.authorId) conds.push(eq(posts.authorId, o.authorId));
  if (o.type) conds.push(eq(posts.type, o.type));
  if (o.q) conds.push(or(like(posts.title, `%${o.q}%`), like(posts.excerpt, `%${o.q}%`), like(posts.content, `%${o.q}%`))!);
  if (o.tagId) conds.push(inArray(posts.id, db.select({ id: postTags.postId }).from(postTags).where(eq(postTags.tagId, o.tagId))));
  const where = and(...conds);
  const rows = await db.select(card).from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id)).leftJoin(users, eq(posts.authorId, users.id))
    .where(where).orderBy(desc(posts.publishedAt)).limit(limit).offset((page - 1) * limit);
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(posts).where(where);
  return { rows, total: n, pages: Math.max(1, Math.ceil(n / limit)) };
}

export const getPost = cache(async (slug: string) => {
  const [p] = await db.select({
    post: posts, categoryName: categories.name, categorySlug: categories.slug,
    author: { id: users.id, name: users.name, bio: users.bio, avatar: users.avatar, website: users.website, twitter: users.twitter, jobTitle: users.jobTitle, role: users.role },
  }).from(posts).leftJoin(categories, eq(posts.categoryId, categories.id)).leftJoin(users, eq(posts.authorId, users.id))
    .where(and(eq(posts.slug, slug), live())).limit(1);
  if (!p) return null;
  const t = await db.select({ name: tags.name, slug: tags.slug }).from(postTags).innerJoin(tags, eq(postTags.tagId, tags.id)).where(eq(postTags.postId, p.post.id));
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(posts).where(and(eq(posts.authorId, p.author?.id ?? -1), live()));
  return { ...p, tags: t, authorPosts: n };
});

export async function getRelated(postId: number, categoryId: number | null, limit = 3) {
  const base = and(live(), ne(posts.id, postId));
  const q = (w: ReturnType<typeof and>) => db.select(card).from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id)).leftJoin(users, eq(posts.authorId, users.id))
    .where(w).orderBy(desc(posts.publishedAt)).limit(limit);
  let rows = categoryId ? await q(and(base, eq(posts.categoryId, categoryId))) : [];
  if (rows.length < limit) {
    const have = rows.map((r) => r.id);
    const more = await q(have.length ? and(base, sql`${posts.id} not in (${sql.join(have.map((i) => sql`${i}`), sql`, `)})`) : base);
    rows = [...rows, ...more].slice(0, limit);
  }
  return rows;
}

export async function getAdjacent(publishedAt: Date) {
  const pick = { title: posts.title, slug: posts.slug };
  const [prev] = await db.select(pick).from(posts).where(and(live(), lt(posts.publishedAt, publishedAt))).orderBy(desc(posts.publishedAt)).limit(1);
  const [next] = await db.select(pick).from(posts).where(and(live(), gt(posts.publishedAt, publishedAt))).orderBy(asc(posts.publishedAt)).limit(1);
  return { prev, next };
}

export const getComments = (postId: number) =>
  db.select({ id: comments.id, parentId: comments.parentId, name: comments.name, body: comments.body, createdAt: comments.createdAt, staffRole: users.role })
    .from(comments).leftJoin(users, eq(comments.userId, users.id))
    .where(and(eq(comments.postId, postId), eq(comments.status, "approved"))).orderBy(asc(comments.createdAt));

export const getCategories = cache(async () => {
  const rows = await db.select({ id: categories.id, name: categories.name, slug: categories.slug, description: categories.description, count: sql<number>`count(${posts.id})` })
    .from(categories).leftJoin(posts, and(eq(posts.categoryId, categories.id), live())).groupBy(categories.id).orderBy(categories.name);
  return rows;
});

export const getCategoryBySlug = async (slug: string) => (await db.select().from(categories).where(eq(categories.slug, slug)).limit(1))[0];
export const getTagBySlug = async (slug: string) => (await db.select().from(tags).where(eq(tags.slug, slug)).limit(1))[0];
export const getAuthor = async (id: number) => (await db.select().from(users).where(eq(users.id, id)).limit(1))[0];

export const getPopularTags = () =>
  db.select({ name: tags.name, slug: tags.slug, n: sql<number>`count(${postTags.postId})` })
    .from(tags).innerJoin(postTags, eq(postTags.tagId, tags.id)).groupBy(tags.id).orderBy(desc(sql`count(${postTags.postId})`)).limit(20);

export async function getRatingAgg(postId: number) {
  const [r] = await db.select({ n: sql<number>`count(*)`, avg: sql<number>`coalesce(avg(${ratings.value}), 0)` }).from(ratings).where(eq(ratings.postId, postId));
  return { count: r.n, avg: Math.round(r.avg * 10) / 10 };
}
