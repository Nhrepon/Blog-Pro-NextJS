import { createSign, randomBytes } from "node:crypto";
import { and, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { indexingLog, settings } from "@/db/schema";
import { loadSettings } from "./queries";

type Result = { url: string; engine: string; status: "ok" | "error" | "skipped"; message: string };

async function ensureKey(st: Record<string, string>) {
  if (/^[a-f0-9]{32}$/.test(st.indexNowKey)) return st.indexNowKey;
  const key = randomBytes(16).toString("hex");
  await db.insert(settings).values({ key: "indexNowKey", value: key }).onConflictDoUpdate({ target: settings.key, set: { value: key } });
  return key;
}

async function googleToken(sa: { client_email: string; private_key: string }) {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/indexing", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })}`;
  const sig = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key, "base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${sig}` }), signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Google token HTTP ${r.status}`);
  return (await r.json()).access_token as string;
}

/** Notify search engines. Never throws; every outcome is written to indexing_log. */
export async function submitUrls(paths: string[], reason: string, opts: { deleted?: boolean; force?: boolean } = {}): Promise<Result[]> {
  const out: Result[] = [];
  try {
    const st = await loadSettings();
    const urls = [...new Set(paths.map((p) => (p.startsWith("http") ? p : st.siteUrl + p)))].slice(0, 100);
    const log = async (r: Result) => {
      out.push(r);
      await db.insert(indexingLog).values({ url: r.url, engine: r.engine, action: opts.deleted ? "delete" : "update", status: r.status, message: r.message, reason });
    };
    if (st.indexingEnabled !== "yes" || st.robotsIndex !== "yes") { for (const u of urls) await log({ url: u, engine: "indexnow", status: "skipped", message: "Indexing disabled in settings" }); return out; }
    if (/localhost|127\.0\.0\.1/.test(st.siteUrl)) { for (const u of urls) await log({ url: u, engine: "indexnow", status: "skipped", message: "Site URL is localhost. Set your public URL in Settings." }); return out; }

    let todo = urls;
    if (!opts.force) {
      const recent = await db.select({ url: indexingLog.url }).from(indexingLog).where(and(eq(indexingLog.status, "ok"), eq(indexingLog.engine, "indexnow"), gte(indexingLog.createdAt, new Date(Date.now() - 10 * 60_000))));
      const seen = new Set(recent.map((r) => r.url));
      todo = urls.filter((u) => !seen.has(u));
      for (const u of urls.filter((u) => seen.has(u))) await log({ url: u, engine: "indexnow", status: "skipped", message: "Already submitted in the last 10 minutes" });
    }
    if (!todo.length) return out;

    // IndexNow
    try {
      const key = await ensureKey(st);
      const r = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({ host: new URL(st.siteUrl).host, key, keyLocation: `${st.siteUrl}/${key}.txt`, urlList: todo }),
      });
      const ok = r.status === 200 || r.status === 202;
      for (const u of todo) await log({ url: u, engine: "indexnow", status: ok ? "ok" : "error", message: `HTTP ${r.status}${r.status === 403 ? " (key not verified yet)" : r.status === 422 ? " (URL not on this host)" : r.status === 429 ? " (rate limited)" : ""}` });
    } catch (e) {
      for (const u of todo) await log({ url: u, engine: "indexnow", status: "error", message: String((e as Error).message) });
    }

    // Google Indexing API (optional)
    if (st.googleIndexingEnabled === "yes" && process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT) {
      try {
        const token = await googleToken(JSON.parse(process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT));
        for (const u of todo.slice(0, 20)) {
          const r = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
            method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000),
            body: JSON.stringify({ url: u, type: opts.deleted ? "URL_DELETED" : "URL_UPDATED" }),
          });
          await log({ url: u, engine: "google", status: r.ok ? "ok" : "error", message: `HTTP ${r.status}` });
        }
      } catch (e) {
        await log({ url: todo[0], engine: "google", status: "error", message: String((e as Error).message) });
      }
    }
  } catch (e) { console.error("[indexing]", e); }
  return out;
}
