"use client";
import { useEffect } from "react";

type Article = { title: string; url: string; author?: string; published?: string; updated?: string; category?: string; takeaways: string[]; faq: { q: string; a: string }[]; citation: string };

/** Registers read-only tools with browsers that implement WebMCP (document.modelContext / navigator.modelContext). No-op elsewhere. */
export function WebMcp({ article }: { article?: Article }) {
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mc = (document as any).modelContext ?? (navigator as any).modelContext;
    if (!mc?.registerTool) return;
    const ac = new AbortController();
    const out = (o: unknown) => ({ content: [{ type: "text", text: JSON.stringify(o) }] });
    const api = async (qs: string) => (await fetch(`/api/search?${qs}`)).json();
    const tools = [
      { name: "search_articles", description: "Search this site's published articles by keyword. Returns title, URL, excerpt, author and date.", annotations: { readOnlyHint: true },
        inputSchema: { type: "object", properties: { query: { type: "string", description: "Search keywords" } }, required: ["query"] },
        execute: async ({ query }: { query: string }) => out(await api(`q=${encodeURIComponent(String(query).slice(0, 80))}`)) },
      { name: "list_categories", description: "List the topic categories of this site with article counts.", annotations: { readOnlyHint: true },
        inputSchema: { type: "object", properties: {} }, execute: async () => out(await api("categories=1")) },
      ...(article ? [{ name: "get_current_article", description: "Get structured facts about the article currently open: title, author, dates, key takeaways, FAQ and a ready-made citation.", annotations: { readOnlyHint: true },
        inputSchema: { type: "object", properties: {} }, execute: async () => out(article) }] : []),
    ];
    for (const t of tools) { try { mc.registerTool(t, { signal: ac.signal }); } catch { /* already registered or unsupported */ } }
    return () => ac.abort();
  }, [article]);
  return null;
}
