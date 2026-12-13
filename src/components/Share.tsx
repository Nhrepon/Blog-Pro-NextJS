export function Share({ url, title }: { url: string; title: string }) {
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  const links = [
    ["X", `https://x.com/intent/post?url=${u}&text=${t}`], ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`], ["WhatsApp", `https://wa.me/?text=${t}%20${u}`],
    ["Reddit", `https://www.reddit.com/submit?url=${u}&title=${t}`], ["Email", `mailto:?subject=${t}&body=${u}`],
  ];
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Share this article">
      <span className="text-sm text-muted mr-1">Share</span>
      {links.map(([n, h]) => <a key={n} href={h} target="_blank" rel="noopener noreferrer" className="btn btn-ghost !py-1 !px-3 text-sm">{n}</a>)}
    </div>
  );
}
