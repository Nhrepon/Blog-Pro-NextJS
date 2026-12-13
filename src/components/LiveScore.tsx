"use client";
import { useEffect, useState } from "react";
import { bar, scorePost, tone, type ScoreCtx } from "@/lib/score";

export function LiveScore({ ctx, updatedAt, formId = "post-form" }: { ctx: ScoreCtx; updatedAt?: string; formId?: string }) {
  const [r, setR] = useState<ReturnType<typeof scorePost> | null>(null);
  useEffect(() => {
    const f = document.getElementById(formId) as HTMLFormElement | null;
    if (!f) return;
    let t: ReturnType<typeof setTimeout>;
    const run = () => {
      const d = new FormData(f), g = (k: string) => String(d.get(k) ?? "");
      setR(scorePost({
        title: g("title"), slug: g("slug"), excerpt: g("excerpt"), content: g("content"), metaTitle: g("metaTitle"), metaDescription: g("metaDescription"),
        keyTakeaways: g("keyTakeaways"), faq: g("faq"), thumbnail: g("thumbnail"), type: g("type"), rating: Number(g("rating")) || null, itemName: g("itemName"),
        hasCategory: !!g("categoryId"), tags: g("tags").split(",").filter((x) => x.trim()).length, focusKeyword: g("focusKeyword"),
        updatedAt: updatedAt ? new Date(updatedAt) : new Date(),
      }, ctx));
    };
    const h = () => { clearTimeout(t); t = setTimeout(run, 300); };
    f.addEventListener("input", h); f.addEventListener("change", h); run();
    return () => { f.removeEventListener("input", h); f.removeEventListener("change", h); clearTimeout(t); };
  }, [ctx, updatedAt, formId]);
  if (!r) return null;
  const rows: [string, number, "seo" | "geo" | "aieo"][] = [["SEO", r.seo, "seo"], ["GEO (generative)", r.geo, "geo"], ["AIEO (AI/entity)", r.aieo, "aieo"]];
  return (
    <div className="rounded-xl border border-line bg-surface p-5" aria-live="polite">
      <div className="flex items-baseline justify-between"><p className="font-medium">Optimization score</p><span className={`rounded px-2 py-0.5 text-sm font-medium ${tone(r.overall)}`}>{r.overall}</span></div>
      <div className="mt-3 space-y-3">
        {rows.map(([label, n, g]) => (
          <div key={g}>
            <div className="flex justify-between text-xs"><span>{label}</span><span>{n}/100</span></div>
            <div className="mt-1 h-1.5 rounded bg-line"><div className={`h-1.5 rounded ${bar(n)}`} style={{ width: `${n}%` }} /></div>
            <details className="mt-1"><summary className="cursor-pointer text-xs text-muted">{r.checks.filter((c) => c.group === g && !c.pass).length} to improve</summary>
              <ul className="mt-1 space-y-1.5 text-xs">{r.checks.filter((c) => c.group === g).sort((a, b) => Number(a.pass) - Number(b.pass)).map((c) => (
                <li key={c.label} className={c.pass ? "text-green-700" : "text-ink"}>{c.pass ? "✓ " : "✗ "}{c.label}{!c.pass && <span className="block text-muted">{c.tip}</span>}</li>
              ))}</ul>
            </details>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">{r.words} words</p>
    </div>
  );
}
