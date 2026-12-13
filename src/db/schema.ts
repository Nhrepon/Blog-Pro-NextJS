import { sqliteTable, text, integer, primaryKey, index, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";

const ts = (n: string) => integer(n, { mode: "timestamp" });
const now = () => new Date();

export const ROLES = ["admin", "editor", "author", "subscriber"] as const;
export type Role = (typeof ROLES)[number];

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ROLES }).notNull().default("author"),
  jobTitle: text("job_title"),
  bio: text("bio"),
  avatar: text("avatar"),
  website: text("website"),
  twitter: text("twitter"),
  createdAt: ts("created_at").notNull().$defaultFn(now),
});

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
});

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
});

export const posts = sqliteTable(
  "posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    excerpt: text("excerpt"),
    content: text("content").notNull(),
    thumbnail: text("thumbnail"),
    type: text("type", { enum: ["post", "review"] }).notNull().default("post"),
    articleType: text("article_type").notNull().default("BlogPosting"), // BlogPosting | Article | NewsArticle | TechArticle | HowTo
    itemType: text("item_type").notNull().default("Product"), // schema.org type of the reviewed item
    pros: text("pros"),
    cons: text("cons"),
    itemName: text("item_name"), // reviewed product / item
    rating: integer("rating"), // 1-5
    status: text("status", { enum: ["draft", "published"] }).notNull().default("draft"),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    authorId: integer("author_id").references(() => users.id, { onDelete: "set null" }),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    focusKeyword: text("focus_keyword"),
    keyTakeaways: text("key_takeaways"), // one per line (AIEO)
    faq: text("faq"), // "Question | Answer" per line (AIEO / FAQPage)
    readingTime: integer("reading_time").notNull().default(1),
    views: integer("views").notNull().default(0),
    publishedAt: ts("published_at"),
    createdAt: ts("created_at").notNull().$defaultFn(now),
    updatedAt: ts("updated_at").notNull().$defaultFn(now),
  },
  (t) => [index("posts_status_pub_idx").on(t.status, t.publishedAt), index("posts_cat_idx").on(t.categoryId)]
);

export const postTags = sqliteTable(
  "post_tags",
  {
    postId: integer("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tagId] })]
);

export const comments = sqliteTable(
  "comments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    postId: integer("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    parentId: integer("parent_id").references((): AnySQLiteColumn => comments.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }), // set for staff replies
    name: text("name").notNull(),
    email: text("email").notNull(),
    body: text("body").notNull(),
    status: text("status", { enum: ["pending", "approved", "spam"] }).notNull().default("pending"),
    createdAt: ts("created_at").notNull().$defaultFn(now),
  },
  (t) => [index("comments_post_idx").on(t.postId, t.status)]
);

export const messages = sqliteTable("messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  topic: text("topic"),
  body: text("body").notNull(),
  read: integer("read", { mode: "boolean" }).notNull().default(false),
  createdAt: ts("created_at").notNull().$defaultFn(now),
});

export const media = sqliteTable("media", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  url: text("url").notNull(),
  filename: text("filename").notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  uploadedBy: integer("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: ts("created_at").notNull().$defaultFn(now),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const pageViews = sqliteTable(
  "page_views",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    postId: integer("post_id").references(() => posts.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    referrer: text("referrer"),
    createdAt: ts("created_at").notNull().$defaultFn(now),
  },
  (t) => [index("pv_created_idx").on(t.createdAt)]
);

export const indexingLog = sqliteTable("indexing_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  url: text("url").notNull(),
  engine: text("engine").notNull(), // indexnow | google
  action: text("action").notNull().default("update"),
  status: text("status", { enum: ["ok", "error", "skipped"] }).notNull(),
  message: text("message"),
  reason: text("reason"),
  createdAt: ts("created_at").notNull().$defaultFn(now),
});

export const redirects = sqliteTable("redirects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  fromPath: text("from_path").notNull().unique(),
  toPath: text("to_path").notNull(),
  createdAt: ts("created_at").notNull().$defaultFn(now),
});

export const ratings = sqliteTable(
  "ratings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    postId: integer("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    voter: text("voter").notNull(), // salted hash, one vote per visitor
    value: integer("value").notNull(),
    createdAt: ts("created_at").notNull().$defaultFn(now),
  },
  (t) => [index("ratings_post_voter_idx").on(t.postId, t.voter)]
);
