import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/queries";
export const revalidate = 3600;
const AI = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended", "CCBot", "cohere-ai"];

export default async function robots(): Promise<MetadataRoute.Robots> {
  const s = await getSettings();
  const open = s.robotsIndex === "yes";
  const ai = s.allowAICrawlers === "yes";
  return {
    rules: [
      { userAgent: "*", ...(open ? { allow: "/", disallow: ["/dashboard", "/api/", "/login", "/search"] } : { disallow: "/" }) },
      ...(open ? [{ userAgent: AI, ...(ai ? { allow: ["/", "/llms.txt"], disallow: ["/dashboard", "/api/"] } : { disallow: "/" }) }] : []),
    ],
    sitemap: `${s.siteUrl}/sitemap.xml`, host: s.siteUrl,
  };
}
