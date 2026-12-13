import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSettings } from "./queries";
import { lines } from "./utils";
import type { ScoreCtx } from "./score";

export const ctxFor = (st: Record<string, string>, a?: { bio: string | null; jobTitle: string | null; website: string | null; twitter: string | null } | null): ScoreCtx => ({
  siteUrl: st.siteUrl, orgSameAs: lines(st.orgSameAs).length > 0, allowAI: st.allowAICrawlers === "yes",
  geoSet: !!(st.geoRegion || st.geoPlacename), authorBio: !!a?.bio, authorProfile: !!(a?.jobTitle && (a.website || a.twitter)),
});

export async function scoreCtxForUser(userId: number | null | undefined) {
  const st = await getSettings();
  const [a] = userId ? await db.select().from(users).where(eq(users.id, userId)) : [];
  return ctxFor(st, a);
}
