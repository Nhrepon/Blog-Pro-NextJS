import Link from "next/link";

type A = { id: number; name: string; bio: string | null; avatar: string | null; website: string | null; twitter: string | null; jobTitle: string | null };
export function AuthorCard({ a, count }: { a: A; count: number }) {
  return (
    <aside aria-label="About the author" className="rounded-xl border border-line bg-surface p-5 flex gap-4" itemScope itemType="https://schema.org/Person">
      {a.avatar ? <img src={a.avatar} alt="" width={72} height={72} loading="lazy" className="h-[72px] w-[72px] rounded-full object-cover" itemProp="image" />
        : <div className="h-[72px] w-[72px] shrink-0 rounded-full bg-accent-soft grid place-items-center font-serif text-2xl text-accent">{a.name[0]}</div>}
      <div className="min-w-0">
        <p className="text-xs text-muted">Written by</p>
        <p className="font-serif text-xl font-semibold"><Link href={`/author/${a.id}`} rel="author" itemProp="url"><span itemProp="name">{a.name}</span></Link></p>
        {a.jobTitle && <p className="text-sm text-muted" itemProp="jobTitle">{a.jobTitle}</p>}
        {a.bio && <p className="mt-2 text-sm" itemProp="description">{a.bio}</p>}
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <Link href={`/author/${a.id}`} className="text-accent">{count} {count === 1 ? "article" : "articles"}</Link>
          {a.website && <a href={a.website} rel="me noopener" itemProp="sameAs" className="text-muted hover:text-ink">Website</a>}
          {a.twitter && <a href={`https://x.com/${a.twitter.replace("@", "")}`} rel="me noopener" itemProp="sameAs" className="text-muted hover:text-ink">X</a>}
        </div>
      </div>
    </aside>
  );
}
