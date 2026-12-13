import Link from "next/link";
export function Pagination({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-3 text-sm">
      {page > 1 && <Link rel="prev" className="btn btn-ghost" href={href(page - 1)}>Previous</Link>}
      <span className="text-muted">Page {page} of {pages}</span>
      {page < pages && <Link rel="next" className="btn btn-ghost" href={href(page + 1)}>Next</Link>}
    </nav>
  );
}
