# Inkwell: Next.js publishing platform

Next.js 16 (App Router, Turbopack) · Auth.js v5 · Drizzle ORM · SQLite · Tailwind CSS v4

## Run
```bash
npm install
cp .env.example .env        # set AUTH_SECRET (openssl rand -base64 32) and ADMIN_* values
npm run setup               # creates the SQLite DB and seeds an admin + sample review
npm run dev                 # http://localhost:3000, dashboard at /dashboard
# production: npm run build && npm start
```
Then open Dashboard → Settings and set your real **Site URL** (used for canonicals, sitemap, schema).

## What's included
- Public: home (hero, latest, top reviews, per-category sections, tags), post page, category/tag/author/search pages, about, contact, RSS, sitemap, robots, llms.txt
- Post page: breadcrumb, thumbnail, meta, key takeaways, TOC, FAQ, tags, share, "Cite this article", author card, prev/next, related, comments (honeypot, rate limit, moderation)
- SEO/GEO/AIEO: metadata + OG/Twitter, canonical, JSON-LD @graph (Organization, WebSite+SearchAction, BlogPosting or Review, Person, BreadcrumbList, FAQPage, ProfilePage, AboutPage, ContactPage, speakable), schema.org microdata, citation_* meta, geo.* meta, AI-crawler toggle in robots.txt, llms.txt
- Dashboard: analytics, posts/reviews CRUD, categories, tags, media upload, comments moderation, messages inbox, users + roles (admin/editor/author/subscriber), profile, settings
- Performance: ISR (`revalidate = 300`) with on-demand revalidation on every save, WAL SQLite, indexed queries, immutable cached uploads, security headers, lazy images, `fetchPriority` on LCP image

## Deployment notes
SQLite and uploads live in `./data`, so use a persistent disk/volume (VPS, Fly, Railway, Docker volume). It won't work on serverless filesystems like Vercel.

## v1.1 additions
- **Optimization scores** (`src/lib/score.ts`): live SEO / GEO (generative-engine) / AIEO (AI & entity) scores in the post editor with per-check tips; `/dashboard/seo` shows site-wide averages, a site-health checklist and every post ranked weakest-first.
- **Instant indexing** (`src/lib/indexing.ts`): IndexNow is called automatically on publish, update, slug change and delete, with a 10-minute dedupe, a log, and manual submit at `/dashboard/indexing`. The key file is auto-generated and served at `/{key}.txt`. Submissions are skipped while Site URL is localhost. Optional Google Indexing API: set env `GOOGLE_INDEXING_SERVICE_ACCOUNT` (service-account JSON) and enable it in Settings. Google only supports it for JobPosting/livestream pages.
- **Comments**: threaded replies (3 levels), reply-as-team from the dashboard (publishes the parent too), status tabs, spam heuristics (link count + blocklist), auto-approve returning commenters, bulk spam delete, pending badge, Comment microdata and JSON-LD.
- **301 redirects** are created automatically when a published post's slug changes.
- After pulling this update run `npm run db:push` to add the new columns and tables.

## v1.2: structured data and AI-agent interfaces
- `src/lib/seo.ts` builds one linked `@graph` per page (shared `@id`s): Organization (+ContactPoint, PostalAddress, GeoCoordinates), WebSite + SearchAction, WPHeader/WPFooter, SiteNavigationElement, WebPage / ItemPage / CollectionPage / AboutPage / ContactPage / ProfilePage / SearchResultsPage, Blog, BlogPosting / Article / NewsArticle / TechArticle, ImageObject, Person, BreadcrumbList, ItemList (TOC, lists), WebPageElement, FAQPage, HowTo, VideoObject (YouTube links), Review + Rating + AggregateRating, Comment, InteractionCounter, SpeakableSpecification, `citation`.
- Matching schema.org microdata on header, footer, nav, breadcrumbs, TOC, post, review, FAQ, comments, author card, contact and about.
- Reader star ratings on reviews (one vote per visitor, hashed). AggregateRating is emitted only after 3 votes.
- MCP: read-only server at `/api/mcp` (Streamable HTTP, JSON, stateless) with search_articles, get_article, list_recent_articles, list_categories; discovery card at `/.well-known/mcp-server-card`.
- WebMCP: declarative `toolname` attributes on the search and contact forms, plus `registerTool` tools (search_articles, list_categories, get_current_article) where the browser supports it.
- Dashboard → Schema & AI agents: per-article JSON-LD preview, lint, links to Google Rich Results Test and the Schema.org validator.
- Run `npm run db:push` after updating (new columns: articleType, itemType, pros, cons; new table: ratings).

## v1.3
- Upgraded to **Next.js 16.5** with React 19.2 and Auth.js v5 beta.32. Needs Node.js 20.9+.
- **Paginated sitemaps**: `/sitemap.xml` is a sitemap index pointing to `/sitemaps/pages.xml`, `/sitemaps/posts-N.xml` (with image entries and lastmod) and `/sitemaps/taxonomy-N.xml`. File size is set in Settings → SEO ("URLs per sitemap file", default 1000, max 50,000). `robots.txt` already points at the index; submit `/sitemap.xml` once in Search Console and Bing Webmaster.
