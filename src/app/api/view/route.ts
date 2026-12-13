import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { pageViews, posts } from "@/db/schema";
import { rateLimit } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
    const { postId, path, referrer } = await req.json();
    if (typeof path !== "string" || !path.startsWith("/") || !rateLimit(`v:${ip}:${path}`, 3, 60_000)) return new Response(null, { status: 204 });
    let host: string | null = null;
    try { host = referrer ? new URL(referrer).hostname : null; } catch {}
    await db.insert(pageViews).values({ postId: Number(postId) || null, path: path.slice(0, 200), referrer: host });
    if (postId) await db.update(posts).set({ views: sql`${posts.views} + 1` }).where(eq(posts.id, Number(postId)));
  } catch {}
  return new Response(null, { status: 204 });
}
