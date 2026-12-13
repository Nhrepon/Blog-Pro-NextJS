// Pure (no server imports) so it runs both in the editor (live) and in the dashboard.
export type ScoreInput = {
  title: string; slug: string; excerpt: string; content: string; metaTitle: string; metaDescription: string;
  keyTakeaways: string; faq: string; thumbnail: string; type: string; rating: number | null; itemName: string;
  hasCategory: boolean; tags: number; focusKeyword: string; updatedAt: Date | null;
};
export type ScoreCtx = { siteUrl: string; orgSameAs: boolean; allowAI: boolean; geoSet: boolean; authorBio: boolean; authorProfile: boolean };
export type Group = "seo" | "geo" | "aieo";
export type Check = { group: Group; label: string; pass: boolean; weight: number; tip: string };

const L = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export function scorePost(i: ScoreInput, c: ScoreCtx) {
  const md = i.content;
  const text = md.replace(/```[\s\S]*?```/g, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^[#>*\-\d.\s|:]+/gm, " ").replace(/[*_`|]/g, " ");
  const words = text.split(/\s+/).filter(Boolean), wc = words.length;
  const lower = text.toLowerCase();
  const h2 = (md.match(/^##\s/gm) || []).length;
  const qHeads = (md.match(/^#{2,3}\s.*\?\s*$/gm) || []).length;
  const links = [...md.matchAll(/(?<!!)\[[^\]]*\]\(([^)\s]+)/g)].map((m) => m[1]);
  const internal = links.filter((l) => l.startsWith("/") || l.startsWith(c.siteUrl)).length;
  const external = links.filter((l) => /^https?:\/\//.test(l) && !l.startsWith(c.siteUrl)).length;
  const imgs = [...md.matchAll(/!\[([^\]]*)\]\(/g)];
  const noAlt = imgs.filter((m) => !m[1].trim()).length;
  const firstPara = (md.split(/\n\s*\n/).find((p) => p.trim() && !/^#/.test(p.trim())) || "").replace(/[*_`>\[\]()]/g, "");
  const fpWords = firstPara.split(/\s+/).filter(Boolean).length;
  const stats = (text.match(/\d+(\.\d+)?\s?(%|percent)|\$\s?\d+|\b\d{1,3}(,\d{3})+\b|\b\d+\s?(x|ms|gb|mb|hours|days|weeks|months|years)\b/gi) || []).length;
  const listItems = (md.match(/^\s*([-*]|\d+\.)\s/gm) || []).length;
  const hasTable = /^\|?\s*-{3,}\s*\|/m.test(md);
  const title = (i.metaTitle || i.title).trim(), desc = (i.metaDescription || i.excerpt).trim();
  const kw = i.focusKeyword.trim().toLowerCase();
  const kwCount = kw ? lower.split(kw).length - 1 : 0;
  const density = wc ? (kwCount * Math.max(1, kw.split(/\s+/).length) * 100) / wc : 0;
  const faq = L(i.faq).filter((l) => l.includes("|")).length;
  const age = i.updatedAt ? (Date.now() - i.updatedAt.getTime()) / 86400_000 : 0;
  const slugWords = i.slug.split("-").filter(Boolean).length;

  const k: Check[] = [];
  const add = (group: Group, label: string, pass: boolean, weight: number, tip: string) => k.push({ group, label, pass, weight, tip });

  // SEO
  add("seo", "Title length 30–65 characters", title.length >= 30 && title.length <= 65, 8, `Now ${title.length}. Use a meta title in that range so it isn't truncated.`);
  add("seo", "Meta description 110–160 characters", desc.length >= 110 && desc.length <= 160, 8, `Now ${desc.length}. Write a specific summary with a reason to click.`);
  add("seo", "Content length 600+ words", wc >= 600, 7, `Now ${wc} words. Cover the topic fully; reviews usually need 800+.`);
  add("seo", "At least 2 H2 subheadings", h2 >= 2, 6, "Break the article into sections with ## headings. They also feed the table of contents.");
  add("seo", "Featured image set", !!i.thumbnail, 6, "Add a thumbnail. It becomes the Open Graph and schema image.");
  add("seo", "All inline images have alt text", noAlt === 0, 3, `${noAlt} image(s) have empty alt text: ![describe the image](url).`);
  add("seo", "Internal link (1+)", internal >= 1, 5, "Link to a related article on your site.");
  add("seo", "Outbound link to a source (1+)", external >= 1, 4, "Link to at least one authoritative external source.");
  add("seo", "Short, readable URL slug (≤ 6 words)", slugWords > 0 && slugWords <= 6, 3, "Shorten the slug to the main topic words.");
  add("seo", "Category and 2+ tags", i.hasCategory && i.tags >= 2, 4, "Assign a category and at least two tags for topical clustering.");
  if (kw) {
    add("seo", "Focus keyword in title", title.toLowerCase().includes(kw), 6, "Put the focus keyword in the title, ideally near the start.");
    add("seo", "Focus keyword in meta description", desc.toLowerCase().includes(kw), 4, "Mention the focus keyword in the meta description.");
    add("seo", "Focus keyword in URL", i.slug.includes(kw.replace(/\s+/g, "-")), 3, "Include the keyword in the slug.");
    add("seo", "Focus keyword in first 100 words", words.slice(0, 100).join(" ").toLowerCase().includes(kw), 5, "Use the keyword in the opening paragraph.");
    add("seo", "Keyword density 0.3–2.5%", density >= 0.3 && density <= 2.5, 4, `Now ${density.toFixed(1)}%. ${density < 0.3 ? "Use the keyword a little more." : "Reduce repetition; write naturally."}`);
  } else add("seo", "Focus keyword set", false, 6, "Set a focus keyword to unlock the keyword checks.");

  // GEO: Generative Engine Optimization (being quoted in AI answers)
  add("geo", "Direct answer in the first paragraph (20–70 words)", fpWords >= 20 && fpWords <= 70, 8, `Now ${fpWords} words. Answer the main question up front, then elaborate.`);
  add("geo", "Question-style headings (2+)", qHeads >= 2, 6, "Phrase some H2/H3 as the questions people ask, ending in “?”.");
  add("geo", "Concrete statistics or measurements (2+)", stats >= 2, 7, "Add numbers, percentages, prices or test results. AI answers favour verifiable specifics.");
  add("geo", "Lists or a comparison table", listItems >= 3 || hasTable, 6, "Add a bullet list, numbered steps or a table that can be lifted into an answer.");
  add("geo", "Cites external sources (2+)", external >= 2, 7, "Link at least two primary or authoritative sources.");
  add("geo", "Freshness: updated in last 12 months", age <= 365, 6, "Review and update the article, then save to refresh the modified date.");
  add("geo", "Author has bio and credentials", c.authorBio && c.authorProfile, 6, "Complete the author profile (bio, job title, website or X) in My profile.");
  add("geo", "Location/region meta configured", c.geoSet, 3, "Set region or place name under Settings → GEO if you serve a locale.");

  // AIEO: AI engine / entity optimisation (machine readability)
  add("aieo", "Key takeaways (2+ lines)", L(i.keyTakeaways).length >= 2, 8, "Add 2–5 one-line takeaways. They are rendered and marked speakable.");
  add("aieo", "FAQ with 3+ Q&A pairs", faq >= 3, 8, "Add FAQs as “Question | Answer”. They output FAQPage schema.");
  add("aieo", "Defines the topic in plain language", /\b(is|are|means|refers to)\b/i.test(firstPara) && fpWords > 0, 4, "Include a one-sentence definition such as “X is …” in the opening.");
  add("aieo", "Named author with profile", c.authorBio, 5, "Fill in the author bio so Person schema and the author card are complete.");
  add("aieo", "Organization sameAs profiles set", c.orgSameAs, 4, "Add social/Wikipedia/LinkedIn URLs in Settings → Organization.");
  add("aieo", "AI crawlers allowed in robots.txt", c.allowAI, 5, "Enable AI crawlers in Settings → AI citations if you want to be cited.");
  if (i.type === "review") {
    add("aieo", "Review has item name and rating", !!i.itemName && !!i.rating, 6, "Fill in the reviewed item and a 1–5 rating for Review schema.");
  }
  add("aieo", "Meta description is a quotable summary", desc.length >= 110, 3, "A clear 110+ character summary is often used as the citation snippet.");

  const pct = (g: Group) => {
    const gs = k.filter((x) => x.group === g), t = gs.reduce((a, b) => a + b.weight, 0);
    return Math.round((gs.filter((x) => x.pass).reduce((a, b) => a + b.weight, 0) / t) * 100);
  };
  const seo = pct("seo"), geo = pct("geo"), aieo = pct("aieo");
  return { checks: k, seo, geo, aieo, overall: Math.round((seo + geo + aieo) / 3), words: wc };
}

export const tone = (n: number) => (n >= 80 ? "bg-green-100 text-green-800" : n >= 50 ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800");
export const bar = (n: number) => (n >= 80 ? "bg-green-600" : n >= 50 ? "bg-amber-500" : "bg-red-600");
