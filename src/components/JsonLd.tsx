// Removes empty values so builders can be generous with optional fields.
function prune(v: unknown): unknown {
  if (Array.isArray(v)) { const a = v.map(prune).filter((x) => x !== undefined); return a.length ? a : undefined; }
  if (v && typeof v === "object" && !(v instanceof Date)) {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) { const p = prune(x); if (p !== undefined) o[k] = p; }
    return Object.keys(o).length ? o : undefined;
  }
  return v === "" || v === null || v === undefined || (typeof v === "number" && Number.isNaN(v)) ? undefined : v;
}
export function JsonLd({ data }: { data: unknown }) {
  const nodes = (prune(Array.isArray(data) ? data : [data]) as unknown[]) ?? [];
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
