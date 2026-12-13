import { abs, iso, lines, wordCount, type TocItem } from "./utils";
import type { getPost } from "./queries";

type S = Record<string, string>;
type P = NonNullable<Awaited<ReturnType<typeof getPost>>>;
type Img = { name: string; url: string; image?: string | null };
export type Crumb = { name: string; path: string };
export const ARTICLE_TYPES = ["BlogPosting", "Article", "NewsArticle", "TechArticle", "HowTo"] as const;
export const ITEM_TYPES = ["Product", "SoftwareApplication", "Book", "Movie", "Course", "VideoGame", "LocalBusiness", "Thing"] as const;
const ORG_TYPES = ["Organization", "NewsMediaOrganization", "Corporation", "LocalBusiness", "NGO"];

const ref = (url: string, frag: string) => ({ "@id": `${url}#${frag}` });
const iri = (st: S, frag: string) => ref(st.siteUrl, frag);

/* ---------- site-wide nodes (layout) ---------- */
export function orgNode(st: S) {
  const base = st.siteUrl, type = ORG_TYPES.includes(st.orgType) ? st.orgType : "Organization";
  const [lat, lng] = (st.geoPosition || "").split(";").map((x) => Number(x.trim()));
  const cp = (contactType: string) => ({ "@type": "ContactPoint", contactType, email: st.contactEmail, telephone: st.orgPhone, url: `${base}/contact`, availableLanguage: st.inLanguage, areaServed: st.areaServed });
  const logo = abs(base, st.orgLogo);
  return {
    "@type": type, "@id": `${base}#org`, name: st.orgName, legalName: st.orgName, url: base, description: st.siteDescription, slogan: st.siteTagline,
    logo: logo && { "@type": "ImageObject", "@id": `${base}#logo`, url: logo, contentUrl: logo, caption: st.orgName },
    image: logo ? { "@id": `${base}#logo` } : abs(base, st.defaultOgImage),
    email: st.contactEmail, telephone: st.orgPhone, foundingDate: st.orgFounded, sameAs: lines(st.orgSameAs),
    address: (st.orgStreet || st.orgCity || st.orgCountry) && { "@type": "PostalAddress", streetAddress: st.orgStreet, addressLocality: st.orgCity, addressRegion: st.orgRegion, postalCode: st.orgPostal, addressCountry: st.orgCountry },
    geo: lat && lng ? { "@type": "GeoCoordinates", latitude: lat, longitude: lng } : undefined,
    areaServed: st.areaServed, knowsLanguage: st.inLanguage,
    contactPoint: [cp("customer support"), cp("editorial"), cp("advertising")],
    publishingPrinciples: abs(base, st.editorialPolicyUrl),
    ...(type === "NewsMediaOrganization" && { correctionsPolicy: abs(base, st.correctionsPolicyUrl), ethicsPolicy: abs(base, st.editorialPolicyUrl) }),
  };
}

export function siteNodes(st: S, cats: { name: string; slug: string }[]) {
  const base = st.siteUrl;
  const nav = [...cats.slice(0, 5).map((c) => ({ name: c.name, url: `${base}/category/${c.slug}` })), { name: "About", url: `${base}/about` }, { name: "Contact", url: `${base}/contact` }];
  return [
    orgNode(st),
    {
      "@type": "WebSite", "@id": `${base}#website`, url: base, name: st.siteName, description: st.siteDescription, inLanguage: st.inLanguage,
      publisher: iri(st, "org"), copyrightHolder: iri(st, "org"),
      potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${base}/search?q={search_term_string}` }, "query-input": "required name=search_term_string" },
    },
    { "@type": "WPHeader", "@id": `${base}#header`, cssSelector: "body > header" },
    { "@type": "WPFooter", "@id": `${base}#footer`, cssSelector: "body > footer" },
    ...nav.map((n, i) => ({ "@type": "SiteNavigationElement", "@id": `${base}#nav-${i}`, name: n.name, url: n.url, isPartOf: iri(st, "header") })),
  ];
}

/* ---------- generic building blocks ---------- */
export const breadcrumb = (st: S, path: string, crumbs: Crumb[]) => ({
  "@type": "BreadcrumbList", "@id": `${st.siteUrl}${path}#breadcrumb`,
  itemListElement: [{ name: "Home", path: "" }, ...crumbs].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: st.siteUrl + c.path })),
});

export const itemList = (name: string, items: Img[], id?: string) => ({
  "@type": "ItemList", ...(id && { "@id": id }), name, numberOfItems: items.length, itemListOrder: "https://schema.org/ItemListOrderDescending",
  itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: x.url, name: x.name, image: x.image })),
});

export function pageNode(st: S, o: { path: string; type: string | string[]; name: string; description?: string | null; image?: string | null; extra?: object; crumbs?: Crumb[] }) {
  const url = st.siteUrl + o.path;
  return {
    "@type": o.type, "@id": `${url}#webpage`, url, name: o.name, description: o.description || st.siteDescription, inLanguage: st.inLanguage,
    isPartOf: iri(st, "website"), publisher: iri(st, "org"), breadcrumb: o.crumbs && ref(url, "breadcrumb"),
    primaryImageOfPage: o.image ? { "@type": "ImageObject", url: abs(st.siteUrl, o.image) } : undefined,
    potentialAction: [{ "@type": "ReadAction", target: [url] }],
    ...o.extra,
  };
}

/* ---------- page graphs ---------- */
export function homeGraph(st: S, posts: { title: string; slug: string; excerpt: string | null; thumbnail: string | null; publishedAt: Date | null; authorName: string | null }[]) {
  const list = itemList("Latest articles", posts.map((p) => ({ name: p.title, url: `${st.siteUrl}/blog/${p.slug}`, image: abs(st.siteUrl, p.thumbnail) })), `${st.siteUrl}#latest`);
  return [
    pageNode(st, { path: "", type: ["CollectionPage", "WebPage"], name: `${st.siteName}: ${st.siteTagline}`, extra: { about: iri(st, "org"), mainEntity: { "@id": `${st.siteUrl}#blog` }, hasPart: [iri(st, "header"), iri(st, "footer")] } }),
    {
      "@type": "Blog", "@id": `${st.siteUrl}#blog`, url: st.siteUrl, name: st.siteName, description: st.siteDescription, inLanguage: st.inLanguage, publisher: iri(st, "org"),
      blogPost: posts.slice(0, 10).map((p) => ({ "@type": "BlogPosting", "@id": `${st.siteUrl}/blog/${p.slug}#article`, headline: p.title, url: `${st.siteUrl}/blog/${p.slug}`, datePublished: iso(p.publishedAt), image: abs(st.siteUrl, p.thumbnail), author: p.authorName && { "@type": "Person", name: p.authorName } })),
    },
    list,
  ];
}

export function listGraph(st: S, o: { path: string; name: string; description?: string | null; kind: "category" | "tag" | "search"; posts: { title: string; slug: string; thumbnail: string | null }[]; page?: number; q?: string }) {
  const items = o.posts.map((p) => ({ name: p.title, url: `${st.siteUrl}/blog/${p.slug}`, image: abs(st.siteUrl, p.thumbnail) }));
  const crumbs = o.kind === "search" ? [{ name: "Search", path: "/search" }] : [{ name: o.name, path: o.path }];
  const url = st.siteUrl + o.path;
  return [
    pageNode(st, { path: o.path, type: o.kind === "search" ? "SearchResultsPage" : "CollectionPage", name: o.name + (o.page && o.page > 1 ? ` (page ${o.page})` : ""), description: o.description, crumbs,
      extra: { mainEntity: ref(url, "list"), ...(o.kind !== "search" && { about: { "@type": o.kind === "category" ? "Thing" : "DefinedTerm", name: o.name } }) } }),
    breadcrumb(st, o.path, crumbs),
    itemList(o.name, items, `${url}#list`),
  ];
}

export function authorGraph(st: S, a: { id: number; name: string; bio: string | null; avatar: string | null; website: string | null; twitter: string | null; jobTitle: string | null; createdAt: Date }, posts: { title: string; slug: string; thumbnail: string | null }[], topics: string[]) {
  const path = `/author/${a.id}`, url = st.siteUrl + path;
  return [
    pageNode(st, { path, type: "ProfilePage", name: `${a.name}: author profile`, description: a.bio, image: a.avatar, crumbs: [{ name: a.name, path }], extra: { dateCreated: iso(a.createdAt), mainEntity: ref(url, "person") } }),
    personNode(st, a),
    breadcrumb(st, path, [{ name: a.name, path }]),
    itemList(`Articles by ${a.name}`, posts.map((p) => ({ name: p.title, url: `${st.siteUrl}/blog/${p.slug}`, image: abs(st.siteUrl, p.thumbnail) })), `${url}#articles`),
    ...(topics.length ? [{ "@type": "Person", "@id": `${url}#person`, knowsAbout: topics }] : []),
  ];
}

export function personNode(st: S, a: { id: number; name: string; bio: string | null; avatar: string | null; website: string | null; twitter: string | null; jobTitle: string | null }) {
  const url = `${st.siteUrl}/author/${a.id}`;
  return {
    "@type": "Person", "@id": `${url}#person`, name: a.name, url, description: a.bio, jobTitle: a.jobTitle,
    image: a.avatar && { "@type": "ImageObject", url: abs(st.siteUrl, a.avatar), caption: a.name },
    sameAs: [a.website, a.twitter && `https://x.com/${a.twitter.replace("@", "")}`].filter(Boolean), worksFor: iri(st, "org"), mainEntityOfPage: url,
  };
}

export function aboutGraph(st: S, team: Parameters<typeof personNode>[1][]) {
  return [
    pageNode(st, { path: "/about", type: "AboutPage", name: `About ${st.siteName}`, crumbs: [{ name: "About", path: "/about" }], extra: { about: iri(st, "org"), mainEntity: iri(st, "org"), lastReviewed: new Date().toISOString().slice(0, 10) } }),
    breadcrumb(st, "/about", [{ name: "About", path: "/about" }]),
    { "@type": "Organization", "@id": `${st.siteUrl}#org`, member: team.map((t) => ({ "@id": `${st.siteUrl}/author/${t.id}#person` })), publishingPrinciples: abs(st.siteUrl, st.editorialPolicyUrl) },
    ...team.map((t) => personNode(st, t)),
  ];
}

export function contactGraph(st: S) {
  return [
    pageNode(st, { path: "/contact", type: "ContactPage", name: `Contact ${st.siteName}`, crumbs: [{ name: "Contact", path: "/contact" }], extra: { about: iri(st, "org"), mainEntity: iri(st, "org") } }),
    breadcrumb(st, "/contact", [{ name: "Contact", path: "/contact" }]),
    { "@type": "Organization", "@id": `${st.siteUrl}#org`, contactPoint: ["customer support", "editorial", "advertising"].map((t) => ({ "@type": "ContactPoint", contactType: t, email: st.contactEmail, telephone: st.orgPhone, availableLanguage: st.inLanguage, url: `${st.siteUrl}/contact` })) },
  ];
}

/* ---------- article ---------- */
export const citation = (st: S, p: P) =>
  st.citationFormat.replace("{author}", p.author?.name ?? st.siteName).replace("{year}", String((p.post.publishedAt ?? new Date()).getFullYear()))
    .replace("{title}", p.post.title).replace("{site}", st.siteName).replace("{url}", `${st.siteUrl}/blog/${p.post.slug}`);

const YT = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/g;
const firstPara = (md: string) => (md.split(/\n\s*\n/).find((p) => p.trim() && !/^#/.test(p.trim())) || "").replace(/[*_`>\[\]()#]/g, "").trim();

export function postGraph(st: S, p: P, cm: { id: number; name: string; body: string; createdAt: Date }[], toc: TocItem[], rating: { count: number; avg: number }) {
  const base = st.siteUrl, post = p.post, url = `${base}/blog/${post.slug}`, a = p.author;
  const img = abs(base, post.thumbnail || st.defaultOgImage);
  const faq = lines(post.faq).map((l) => l.split("|").map((x) => x.trim())).filter((x) => x.length === 2);
  const articleType = (ARTICLE_TYPES as readonly string[]).includes(post.articleType) ? post.articleType : "BlogPosting";
  const isReview = post.type === "review";
  const links = [...post.content.matchAll(/(?<!!)\[[^\]]*\]\((https?:\/\/[^)\s]+)/g)].map((m) => m[1]).filter((l) => !l.startsWith(base));
  const videos = [...new Set([...post.content.matchAll(YT)].map((m) => m[1]))].slice(0, 3);
  const pros = lines(post.pros), cons = lines(post.cons);
  const desc = post.metaDescription || post.excerpt || firstPara(post.content).slice(0, 200);
  const sections = post.content.split(/^##\s+/m).slice(1).map((s) => ({ name: s.split("\n")[0].trim(), text: s.split("\n").slice(1).join(" ").replace(/[#*_`>\[\]()-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 400) }));
  const tocList = toc.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.text, url: `${url}#${t.id}` }));
  const showRating = rating.count >= 3;

  const nodes: object[] = [
    pageNode(st, {
      path: `/blog/${post.slug}`, type: isReview ? ["ItemPage", "WebPage"] : "WebPage", name: post.metaTitle || post.title, description: desc, image: post.thumbnail || st.defaultOgImage,
      crumbs: [...(p.categoryName ? [{ name: p.categoryName, path: `/category/${p.categorySlug}` }] : []), { name: post.title, path: `/blog/${post.slug}` }],
      extra: {
        datePublished: iso(post.publishedAt), dateModified: iso(post.updatedAt), lastReviewed: iso(post.updatedAt), mainEntity: ref(url, "article"),
        primaryImageOfPage: img ? ref(url, "primaryimage") : undefined, image: img ? ref(url, "primaryimage") : undefined, reviewedBy: a ? ref(`${base}/author/${a.id}`, "person") : undefined,
        speakable: { "@type": "SpeakableSpecification", cssSelector: [".post-title", ".key-takeaways", "[itemprop=description]"] },
        hasPart: [
          ...(toc.length ? [{ "@type": "WebPageElement", "@id": `${url}#toc-element`, name: "Table of contents", cssSelector: ".toc", mainEntity: ref(url, "toc") }] : []),
          ...(lines(post.keyTakeaways).length ? [{ "@type": "WebPageElement", "@id": `${url}#takeaways`, name: "Key takeaways", cssSelector: ".key-takeaways" }] : []),
          ...(faq.length ? [ref(url, "faq")] : []),
          { "@type": "WebPageElement", "@id": `${url}#comments-element`, name: "Comments", cssSelector: "#comments" },
        ],
      },
    }),
    ...(img ? [{ "@type": "ImageObject", "@id": `${url}#primaryimage`, url: img, contentUrl: img, caption: post.title, representativeOfPage: true, inLanguage: st.inLanguage }] : []),
    {
      "@type": articleType === "HowTo" ? "Article" : articleType, "@id": `${url}#article`, isPartOf: ref(url, "webpage"), mainEntityOfPage: ref(url, "webpage"),
      headline: post.title.slice(0, 110), name: post.title, alternativeHeadline: post.metaTitle && post.metaTitle !== post.title ? post.metaTitle : undefined,
      description: desc, abstract: post.excerpt, image: img ? [ref(url, "primaryimage")] : undefined, thumbnailUrl: img,
      datePublished: iso(post.publishedAt), dateModified: iso(post.updatedAt), dateCreated: iso(post.createdAt),
      author: a ? ref(`${base}/author/${a.id}`, "person") : iri(st, "org"), publisher: iri(st, "org"), copyrightHolder: iri(st, "org"), copyrightYear: post.publishedAt?.getFullYear(),
      inLanguage: st.inLanguage, wordCount: wordCount(post.content), timeRequired: `PT${post.readingTime}M`, articleSection: p.categoryName, genre: p.categoryName,
      keywords: p.tags.map((t) => t.name).concat(post.focusKeyword ? [post.focusKeyword] : []).join(", "),
      about: p.tags.map((t) => ({ "@type": "Thing", name: t.name, url: `${base}/tag/${t.slug}` })),
      citation: links.slice(0, 10).map((l) => ({ "@type": "CreativeWork", url: l })),
      isAccessibleForFree: true, hasPart: toc.length ? ref(url, "toc") : undefined,
      video: videos.map((v) => ref(url, `video-${v}`)),
      commentCount: cm.length,
      comment: cm.slice(-20).map((c) => ({ "@type": "Comment", "@id": `${url}#comment-${c.id}`, text: c.body.slice(0, 500), dateCreated: c.createdAt.toISOString(), author: { "@type": "Person", name: c.name } })),
      interactionStatistic: [
        { "@type": "InteractionCounter", interactionType: { "@type": "CommentAction" }, userInteractionCount: cm.length },
        { "@type": "InteractionCounter", interactionType: { "@type": "ViewAction" }, userInteractionCount: post.views },
      ],
      potentialAction: [{ "@type": "CommentAction", name: "Comment", target: `${url}#comments` }, { "@type": "ReadAction", target: [url] }],
    },
    breadcrumb(st, `/blog/${post.slug}`, [...(p.categoryName ? [{ name: p.categoryName, path: `/category/${p.categorySlug}` }] : []), { name: post.title, path: `/blog/${post.slug}` }]),
  ];
  if (a) nodes.push(personNode(st, a));
  if (toc.length) nodes.push({ "@type": "ItemList", "@id": `${url}#toc`, name: "Table of contents", itemListElement: tocList });
  if (faq.length) nodes.push({ "@type": "FAQPage", "@id": `${url}#faq`, url: `${url}#faq`, name: `FAQ: ${post.title}`, isPartOf: ref(url, "webpage"), inLanguage: st.inLanguage, mainEntity: faq.map(([q, ans], i) => ({ "@type": "Question", "@id": `${url}#q${i + 1}`, name: q, answerCount: 1, acceptedAnswer: { "@type": "Answer", text: ans, dateCreated: iso(post.updatedAt), author: a ? ref(`${base}/author/${a.id}`, "person") : iri(st, "org"), upvoteCount: 0 } })) });
  if (articleType === "HowTo" && sections.length >= 2) nodes.push({ "@type": "HowTo", "@id": `${url}#howto`, name: post.title, description: desc, image: img, totalTime: `PT${post.readingTime}M`, isPartOf: ref(url, "webpage"), step: sections.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.name, text: s.text || s.name, url: `${url}#${toc.find((t) => t.text === s.name)?.id ?? ""}` })) });
  for (const v of videos) nodes.push({ "@type": "VideoObject", "@id": `${url}#video-${v}`, name: post.title, description: desc, thumbnailUrl: `https://i.ytimg.com/vi/${v}/hqdefault.jpg`, embedUrl: `https://www.youtube.com/embed/${v}`, contentUrl: `https://www.youtube.com/watch?v=${v}`, uploadDate: iso(post.publishedAt), publisher: iri(st, "org") });
  if (isReview && post.rating) {
    nodes.push({
      "@type": "Review", "@id": `${url}#review`, name: post.title, url, isPartOf: ref(url, "article"), mainEntityOfPage: ref(url, "webpage"), inLanguage: st.inLanguage,
      reviewBody: post.excerpt || desc, datePublished: iso(post.publishedAt), dateModified: iso(post.updatedAt),
      author: a ? ref(`${base}/author/${a.id}`, "person") : iri(st, "org"), publisher: iri(st, "org"),
      reviewRating: { "@type": "Rating", ratingValue: post.rating, bestRating: 5, worstRating: 1 },
      itemReviewed: {
        "@type": (ITEM_TYPES as readonly string[]).includes(post.itemType) ? post.itemType : "Product", "@id": `${url}#reviewed-item`, name: post.itemName || post.title, image: img, description: post.excerpt,
        ...(showRating && { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.avg, ratingCount: rating.count, bestRating: 5, worstRating: 1 } }),
      },
      ...(pros.length && { positiveNotes: { "@type": "ItemList", itemListElement: pros.map((n, i) => ({ "@type": "ListItem", position: i + 1, name: n })) } }),
      ...(cons.length && { negativeNotes: { "@type": "ItemList", itemListElement: cons.map((n, i) => ({ "@type": "ListItem", position: i + 1, name: n })) } }),
    });
  }
  return nodes;
}

/* ---------- lint (dashboard) ---------- */
export function lintGraph(g: Record<string, any>[]) {
  const out: { ok: boolean; msg: string }[] = [];
  const ck = (ok: boolean, msg: string) => out.push({ ok, msg });
  const by = (t: string) => g.find((n) => [].concat(n["@type"]).includes(t as never));
  const art = g.find((n) => ["BlogPosting", "Article", "NewsArticle", "TechArticle"].includes(n["@type"]));
  if (art) {
    ck(!!art.headline && art.headline.length <= 110, "Article headline present and ≤ 110 characters");
    ck(!!art.image, "Article has an image (Google requires one for Article rich results)");
    ck(!!art.datePublished && !!art.dateModified, "datePublished and dateModified set (ISO 8601)");
    ck(!!art.author, "Article has an author");
  }
  const rev = by("Review");
  if (rev) { ck(!!rev.reviewRating?.ratingValue, "Review has a reviewRating"); ck(!!rev.itemReviewed?.name, "Review has itemReviewed.name"); ck(["Product", "Book", "Movie", "Course", "LocalBusiness", "VideoGame", "SoftwareApplication"].includes(rev.itemReviewed?.["@type"]), "itemReviewed uses a type Google supports for review snippets"); }
  const faq = by("FAQPage"); if (faq) ck(faq.mainEntity?.length >= 1, "FAQPage has at least one Question");
  const org = by("Organization") || g.find((n) => String(n["@type"]).includes("Organization")); if (org) { ck(!!org.logo, "Organization logo set"); ck((org.sameAs?.length ?? 0) > 0, "Organization sameAs profiles set"); }
  ck(!!by("BreadcrumbList"), "BreadcrumbList present");
  return out;
}
