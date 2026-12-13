export type Field = { key: string; label: string; group: string; type?: "text" | "textarea" | "bool"; def: string; help?: string };

export const SETTING_FIELDS: Field[] = [
  // General
  { key: "siteName", label: "Site name", group: "General", def: "Inkwell" },
  { key: "siteTagline", label: "Tagline", group: "General", def: "Independent reviews and long-form guides" },
  { key: "siteDescription", label: "Site description", group: "General", type: "textarea", def: "Inkwell publishes hands-on reviews, explainers and field notes written by named experts." },
  { key: "siteUrl", label: "Site URL", group: "General", def: "http://localhost:3000", help: "Canonical origin, no trailing slash." },
  { key: "contactEmail", label: "Contact email", group: "General", def: "hello@example.com" },
  { key: "commentsEnabled", label: "Enable comments", group: "General", type: "bool", def: "yes" },
  { key: "commentsModeration", label: "Hold comments for moderation", group: "General", type: "bool", def: "yes" },
  { key: "commentsTrusted", label: "Auto-approve returning commenters", group: "General", type: "bool", def: "yes", help: "Emails with an approved comment skip moderation." },
  { key: "commentBlocklist", label: "Comment blocklist", group: "General", type: "textarea", def: "", help: "One word or phrase per line. Matches go straight to spam. Comments with more than 2 links are also marked spam." },
  // SEO
  { key: "robotsIndex", label: "Allow search engines to index the site", group: "SEO", type: "bool", def: "yes" },
  { key: "sitemapPageSize", label: "URLs per sitemap file", group: "SEO", def: "1000", help: "100–50000. /sitemap.xml is an index that splits posts and taxonomy into files of this size (Google allows 50,000 per file)." },
  { key: "defaultOgImage", label: "Default social image URL", group: "SEO", def: "" },
  { key: "twitterHandle", label: "X / Twitter handle", group: "SEO", def: "", help: "e.g. @inkwell" },
  { key: "googleVerification", label: "Google Search Console token", group: "SEO", def: "" },
  { key: "bingVerification", label: "Bing Webmaster token", group: "SEO", def: "" },
  { key: "gaId", label: "Google Analytics ID", group: "SEO", def: "", help: "G-XXXXXXX, loaded after interaction." },
  // Indexing
  { key: "indexingEnabled", label: "Instant indexing on publish/update/delete (IndexNow)", group: "Indexing", type: "bool", def: "yes", help: "Notifies Bing, Yandex, Naver, Seznam and Yep. Skipped automatically on localhost." },
  { key: "indexNowKey", label: "IndexNow key", group: "Indexing", def: "", help: "Auto-generated on first submit. Served at /{key}.txt." },
  { key: "googleIndexingEnabled", label: "Also call Google Indexing API", group: "Indexing", type: "bool", def: "no", help: "Needs env GOOGLE_INDEXING_SERVICE_ACCOUNT. Google officially supports this API only for JobPosting and livestream pages." },
  { key: "ratingsEnabled", label: "Reader star ratings on reviews", group: "General", type: "bool", def: "yes", help: "AggregateRating schema is only emitted once a review has 3+ votes." },
  // Organization
  { key: "orgName", label: "Organization name", group: "Organization", def: "Inkwell Media" },
  { key: "orgType", label: "Schema type", group: "Organization", def: "Organization", help: "Organization, NewsMediaOrganization, Corporation, LocalBusiness or NGO." },
  { key: "orgPhone", label: "Phone", group: "Organization", def: "" },
  { key: "orgStreet", label: "Street address", group: "Organization", def: "" },
  { key: "orgCity", label: "City", group: "Organization", def: "" },
  { key: "orgRegion", label: "State / region", group: "Organization", def: "" },
  { key: "orgPostal", label: "Postal code", group: "Organization", def: "" },
  { key: "orgCountry", label: "Country code", group: "Organization", def: "", help: "ISO 3166-1 alpha-2, e.g. BD" },
  { key: "orgFounded", label: "Founding year", group: "Organization", def: "" },
  { key: "correctionsPolicyUrl", label: "Corrections policy URL", group: "Organization", def: "/about", help: "Used for NewsMediaOrganization." },
  { key: "orgLogo", label: "Logo URL", group: "Organization", def: "" },
  { key: "orgSameAs", label: "Social profile URLs", group: "Organization", type: "textarea", def: "", help: "One per line. Used as schema.org sameAs." },
  // GEO
  { key: "geoRegion", label: "Region code", group: "GEO", def: "", help: "ISO 3166, e.g. US-CA" },
  { key: "geoPlacename", label: "Place name", group: "GEO", def: "" },
  { key: "geoPosition", label: "Coordinates", group: "GEO", def: "", help: "lat;long" },
  { key: "inLanguage", label: "Content language", group: "GEO", def: "en" },
  { key: "areaServed", label: "Audience / area served", group: "GEO", def: "Worldwide" },
  // AIEO
  { key: "allowAICrawlers", label: "Allow AI crawlers (GPTBot, ClaudeBot, PerplexityBot…)", group: "AI citations (AIEO)", type: "bool", def: "yes" },
  { key: "llmsSummary", label: "llms.txt summary", group: "AI citations (AIEO)", type: "textarea", def: "Expert-written reviews and guides. Every article has a named author, a publish date and a last-updated date.", help: "Shown at the top of /llms.txt." },
  { key: "citationFormat", label: "Preferred citation format", group: "AI citations (AIEO)", def: "{author} ({year}). {title}. {site}. {url}", help: "Tokens: {author} {year} {title} {site} {url}" },
  { key: "showKeyTakeaways", label: "Show key takeaways box on posts", group: "AI citations (AIEO)", type: "bool", def: "yes" },
  { key: "mcpEnabled", label: "Public read-only MCP server (/api/mcp)", group: "AI agents (MCP)", type: "bool", def: "yes", help: "Lets AI clients search and read your published articles. Also serves a server card for discovery." },
  { key: "webmcpEnabled", label: "WebMCP tools in the browser", group: "AI agents (MCP)", type: "bool", def: "yes", help: "Registers search and article tools for browser agents that support WebMCP (Chrome preview)." },
  { key: "editorialPolicyUrl", label: "Editorial policy URL", group: "AI citations (AIEO)", def: "/about", help: "Published as publishingPrinciples." },
];
