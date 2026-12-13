import Link from "next/link";
export function Breadcrumbs({ items, base }: { items: { name: string; path: string }[]; base: string }) {
  const all = [{ name: "Home", path: "/" }, ...items];
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap gap-1.5" itemScope itemType="https://schema.org/BreadcrumbList">
        {all.map((c, i) => (
          <li key={c.path} itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem" className={i === all.length - 1 ? "truncate max-w-[18rem]" : ""}>
            {i < all.length - 1 ? <Link itemProp="item" href={c.path}><span itemProp="name">{c.name}</span></Link> : <span itemProp="name" aria-current="page">{c.name}</span>}
            <meta itemProp="position" content={String(i + 1)} />{i < all.length - 1 && " /"}
            {i === all.length - 1 && <link itemProp="item" href={base + c.path} />}
          </li>
        ))}
      </ol>
    </nav>
  );
}
