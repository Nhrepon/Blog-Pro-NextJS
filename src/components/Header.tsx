import Link from "next/link";
import { getCategories, getSettings } from "@/lib/queries";

export async function Header() {
  const [s, cats] = await Promise.all([getSettings(), getCategories()]);
  return (
    <header itemScope itemType="https://schema.org/WPHeader" className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 h-14">
        <Link href="/" className="font-serif text-2xl font-semibold tracking-tight">{s.siteName}</Link>
        <nav aria-label="Primary" itemScope itemType="https://schema.org/SiteNavigationElement" className="hidden md:flex items-center gap-5 text-sm text-muted">
          {cats.filter((c) => c.count > 0).slice(0, 5).map((c) => (
            <Link key={c.id} itemProp="url" href={`/category/${c.slug}`} className="hover:text-ink"><span itemProp="name">{c.name}</span></Link>
          ))}
          <Link itemProp="url" href="/about" className="hover:text-ink"><span itemProp="name">About</span></Link>
          <Link itemProp="url" href="/contact" className="hover:text-ink"><span itemProp="name">Contact</span></Link>
        </nav>
        <form action="/search" role="search" className="ml-auto" {...(s.webmcpEnabled === "yes" ? ({ toolname: "search_site", tooldescription: "Search published articles on this site by keyword.", toolautosubmit: "" } as object) : {})}>
          <input name="q" type="search" aria-label="Search" placeholder="Search…" className="field !py-1.5 w-32 sm:w-52" {...({ toolparamdescription: "Search keywords" } as object)} />
        </form>
        <Link href="/dashboard" className="text-sm text-muted hover:text-ink">Dashboard</Link>
      </div>
    </header>
  );
}
