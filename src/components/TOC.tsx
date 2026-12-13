import type { TocItem } from "@/lib/utils";
export function TOC({ items }: { items: TocItem[] }) {
  if (items.length < 2) return null;
  return (
    <nav aria-label="Table of contents" className="toc rounded-xl border border-line bg-surface p-4 text-sm" itemScope itemType="https://schema.org/WebPageElement">
      <meta itemProp="name" content="Table of contents" /><meta itemProp="cssSelector" content=".toc" />
      <p className="font-medium mb-2">On this page</p>
      <ol className="space-y-1.5">
        {items.map((i) => (
          <li key={i.id} className={i.level === 3 ? "pl-3" : ""} itemProp="hasPart" itemScope itemType="https://schema.org/WebPageElement">
            <a href={`#${i.id}`} itemProp="url" className="text-muted hover:text-accent"><span itemProp="name">{i.text}</span></a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
