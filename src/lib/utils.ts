import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

export const readingTime = (md: string) => Math.max(1, Math.round(md.split(/\s+/).length / 220));
export const wordCount = (md: string) => md.split(/\s+/).filter(Boolean).length;

export const fmtDate = (d?: Date | null) =>
  d ? d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "";

export const iso = (d?: Date | null) => (d ? d.toISOString() : undefined);

export function abs(base: string, path?: string | null) {
  if (!path) return undefined;
  return /^https?:\/\//.test(path) ? path : base + (path.startsWith("/") ? path : "/" + path);
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const lines = (s?: string | null) => (s ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

export type TocItem = { id: string; text: string; level: number };

export function renderContent(md: string) {
  const raw = marked.parse(md, { async: false }) as string;
  const toc: TocItem[] = [];
  const used = new Set<string>();
  const withIds = raw.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_m, l: string, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "");
    let id = slugify(text) || "section";
    while (used.has(id)) id += "-x";
    used.add(id);
    toc.push({ id, text, level: Number(l) });
    return `<h${l} id="${id}">${inner}</h${l}>`;
  });
  const html = sanitizeHtml(withIds, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "h1", "h2", "h3", "figure", "figcaption"],
    allowedAttributes: { a: ["href", "title", "rel"], img: ["src", "alt", "title"], h2: ["id"], h3: ["id"] },
    transformTags: {
      a: (tag, attribs) => ({
        tagName: tag,
        attribs: { ...attribs, ...(attribs.href?.startsWith("http") ? { rel: "noopener nofollow ugc" } : {}) },
      }),
      img: (tag, attribs) => ({ tagName: tag, attribs: { ...attribs, loading: "lazy", decoding: "async" } }),
    },
  });
  return { html, toc };
}

// naive in-memory rate limiter (per process)
const hits = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const t = Date.now();
  const arr = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
  if (arr.length >= max) return false;
  arr.push(t);
  hits.set(key, arr);
  return true;
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
