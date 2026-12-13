import Link from "next/link";
import { getCategories, getSettings } from "@/lib/queries";

export async function Footer() {
  const [s, cats] = await Promise.all([getSettings(), getCategories()]);
  return (
    <footer itemScope itemType="https://schema.org/WPFooter" className="mt-20 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 text-sm">
        <div>
          <p className="font-serif text-xl font-semibold">{s.siteName}</p>
          <p className="mt-2 max-w-xs text-muted">{s.siteDescription}</p>
        </div>
        <nav aria-label="Topics"><p className="font-medium mb-2">Topics</p>
          <ul className="space-y-1 text-muted">{cats.map((c) => <li key={c.id}><Link href={`/category/${c.slug}`} className="hover:text-ink">{c.name}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Site"><p className="font-medium mb-2">Site</p>
          <ul className="space-y-1 text-muted">
            <li><Link href="/about">About &amp; editorial policy</Link></li><li><Link href="/contact">Contact</Link></li>
            <li><a href="/feed.xml">RSS feed</a></li><li><a href="/llms.txt">llms.txt</a></li><li><a href="/sitemap.xml">Sitemap</a></li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-line py-4 text-center text-xs text-muted">© {new Date().getFullYear()} {s.orgName}. All rights reserved.</p>
    </footer>
  );
}
