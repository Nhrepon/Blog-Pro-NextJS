import bcrypt from "bcryptjs";
import { db } from "./index";
import * as s from "./schema";
import { slugify, readingTime } from "../lib/utils";

async function main() {
  const email = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
  const pw = process.env.ADMIN_PASSWORD || "admin123";
  const [admin] = await db.insert(s.users).values({
    name: "Site Admin", email, passwordHash: await bcrypt.hash(pw, 12), role: "admin",
    jobTitle: "Editor-in-Chief", bio: "Leads editorial and tests most of the gear reviewed here.",
  }).onConflictDoNothing().returning();
  const author = admin ?? (await db.query.users.findFirst())!;

  const cats = ["Reviews", "Guides", "Opinion"].map((name) => ({ name, slug: slugify(name), description: `${name} from the Inkwell team.` }));
  await db.insert(s.categories).values(cats).onConflictDoNothing();
  const all = await db.select().from(s.categories);

  const md = `## What we tested\n\nWe used it for **30 days** in daily conditions.\n\n### Build quality\n\nSolid aluminium shell, no creaks.\n\n## Verdict\n\nA confident pick for most people.\n`;
  const [p] = await db.insert(s.posts).values({
    title: "Welcome to Inkwell: how we review", slug: "welcome-to-inkwell", excerpt: "How we test, score and update every review we publish.",
    content: md, type: "review", itemName: "Inkwell Test Kit", rating: 5, status: "published", categoryId: all[0].id, authorId: author.id,
    keyTakeaways: "Every review is tested for 30 days.\nScores are updated when products change.", faq: "How do you score products? | On a 1–5 scale across five criteria.",
    readingTime: readingTime(md), publishedAt: new Date(),
  }).onConflictDoNothing().returning();
  if (p) {
    await db.insert(s.tags).values([{ name: "Methodology", slug: "methodology" }]).onConflictDoNothing();
    const [t] = await db.select().from(s.tags);
    await db.insert(s.postTags).values({ postId: p.id, tagId: t.id }).onConflictDoNothing();
  }
  console.log(`Seeded. Login: ${email} / ${pw}`);
}
main();
