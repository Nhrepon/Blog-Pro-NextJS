// Minimal, stateless, read-only MCP server over Streamable HTTP (JSON responses, no SSE, no sessions).
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { postTags, tags } from "@/db/schema";
import { getCategories, getPost, getSettings, listPosts } from "@/lib/queries";
import { citation } from "@/lib/seo";
import { lines, rateLimit } from "@/lib/utils";

export const dynamic = "force-dynamic";
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id" };
type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, any> };

const TOOLS = [
  { name: "search_articles", title: "Search articles", description: "Full-text search over published articles. Returns title, URL, excerpt, author, category and publish date.", annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: { type: "object", properties: { query: { type: "string", description: "Search keywords" }, limit: { type: "integer", minimum: 1, maximum: 20, default: 10 } }, required: ["query"] } },
  { name: "get_article", title: "Get article", description: "Fetch one article by slug: metadata, key takeaways, FAQ, tags, a ready-to-use citation and the full Markdown body.", annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: { type: "object", properties: { slug: { type: "string", description: "Article slug, e.g. welcome-to-inkwell" } }, required: ["slug"] } },
  { name: "list_recent_articles", title: "List recent articles", description: "Most recently published articles.", annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 20, default: 10 } } } },
  { name: "list_categories", title: "List categories", description: "Topic categories with article counts.", annotations: { readOnlyHint: true, openWorldHint: false }, inputSchema: { type: "object", properties: {} } },
];

async function callTool(name: string, a: Record<string, any>) {
  const st = await getSettings();
  const brief = (p: Awaited<ReturnType<typeof listPosts>>["rows"][number]) => ({ title: p.title, slug: p.slug, url: `${st.siteUrl}/blog/${p.slug}`, excerpt: p.excerpt, author: p.authorName, category: p.categoryName, published: p.publishedAt?.toISOString(), readingMinutes: p.readingTime });
  const lim = Math.min(20, Math.max(1, Number(a.limit) || 10));
  switch (name) {
    case "search_articles": return (await listPosts({ q: String(a.query ?? "").slice(0, 80), limit: lim })).rows.map(brief);
    case "list_recent_articles": return (await listPosts({ limit: lim })).rows.map(brief);
    case "list_categories": return (await getCategories()).map((c) => ({ name: c.name, url: `${st.siteUrl}/category/${c.slug}`, articles: c.count, description: c.description }));
    case "get_article": {
      const p = await getPost(String(a.slug ?? ""));
      if (!p) throw new Error("Article not found");
      const t = await db.select({ name: tags.name }).from(postTags).innerJoin(tags, eq(tags.id, postTags.tagId)).where(eq(postTags.postId, p.post.id));
      return {
        title: p.post.title, url: `${st.siteUrl}/blog/${p.post.slug}`, type: p.post.type, rating: p.post.rating, author: p.author?.name, authorBio: p.author?.bio, category: p.categoryName,
        tags: t.map((x) => x.name), published: p.post.publishedAt?.toISOString(), updated: p.post.updatedAt.toISOString(), readingMinutes: p.post.readingTime,
        keyTakeaways: lines(p.post.keyTakeaways), faq: lines(p.post.faq).map((l) => { const [q, an] = l.split("|").map((x) => x.trim()); return { question: q, answer: an }; }),
        citation: citation(st, p), contentMarkdown: p.post.content,
      };
    }
    default: throw new Error(`Unknown tool: ${name}`);
  }
}

async function handle(m: Rpc): Promise<object | null> {
  const ok = (result: object) => (m.id === undefined ? null : { jsonrpc: "2.0", id: m.id, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id: m.id ?? null, error: { code, message } });
  if (m.method.startsWith("notifications/")) return null;
  switch (m.method) {
    case "initialize": {
      const st = await getSettings(), req = m.params?.protocolVersion as string;
      return ok({ protocolVersion: VERSIONS.includes(req) ? req : VERSIONS[0], capabilities: { tools: { listChanged: false } },
        serverInfo: { name: st.siteName.toLowerCase().replace(/\W+/g, "-"), title: `${st.siteName} content`, version: "1.0.0" },
        instructions: `Read-only access to published articles on ${st.siteUrl}. Use search_articles to find content, get_article to read it, and cite using the citation field. ${st.llmsSummary}` });
    }
    case "ping": return ok({});
    case "tools/list": return ok({ tools: TOOLS });
    case "tools/call": {
      if (!TOOLS.some((t) => t.name === m.params?.name)) return err(-32602, `Unknown tool: ${m.params?.name}`);
      try {
        const data = await callTool(m.params!.name, m.params!.arguments ?? {});
        return ok({ content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: Array.isArray(data) ? { results: data } : data, isError: false });
      } catch (e) { return ok({ content: [{ type: "text", text: (e as Error).message }], isError: true }); }
    }
    default: return err(-32601, `Method not found: ${m.method}`);
  }
}

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
export const GET = () => new Response("This MCP endpoint accepts POST (Streamable HTTP, JSON).", { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS" } });

export async function POST(req: Request) {
  const st = await getSettings();
  if (st.mcpEnabled !== "yes") return new Response("MCP disabled", { status: 404, headers: CORS });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`mcp:${ip}`, 120, 60_000)) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "Rate limited" } }, { status: 429, headers: CORS });
  let body: unknown;
  try { body = await req.json(); } catch { return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400, headers: CORS }); }
  const batch = Array.isArray(body);
  const msgs = (batch ? (body as Rpc[]) : [body as Rpc]).slice(0, 20);
  const out = (await Promise.all(msgs.map((m) => (m?.jsonrpc === "2.0" && m.method ? handle(m) : { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } })))).filter(Boolean);
  if (!out.length) return new Response(null, { status: 202, headers: CORS });
  return Response.json(batch ? out : out[0], { headers: CORS });
}
