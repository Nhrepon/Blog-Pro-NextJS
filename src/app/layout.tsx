import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Newsreader } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { getSettings } from "@/lib/queries";
import { siteNodes } from "@/lib/seo";
import { getCategories } from "@/lib/queries";
import { WebMcp } from "@/components/WebMcp";

const sans = Geist({ subsets: ["latin"], variable: "--f-sans", display: "swap" });
const serif = Newsreader({ subsets: ["latin"], variable: "--f-serif", display: "swap" });

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f6f7f9" };

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const other: Record<string, string> = {};
  if (s.geoRegion) other["geo.region"] = s.geoRegion;
  if (s.geoPlacename) other["geo.placename"] = s.geoPlacename;
  if (s.geoPosition) { other["geo.position"] = s.geoPosition; other.ICBM = s.geoPosition.replace(";", ", "); }
  other["content-language"] = s.inLanguage;
  return {
    metadataBase: new URL(s.siteUrl),
    title: { default: `${s.siteName}: ${s.siteTagline}`, template: `%s | ${s.siteName}` },
    description: s.siteDescription,
    applicationName: s.siteName,
    alternates: { canonical: "./", types: { "application/rss+xml": "/feed.xml" } },
    robots: s.robotsIndex === "yes" ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } : { index: false, follow: false },
    openGraph: { type: "website", siteName: s.siteName, locale: s.inLanguage, images: s.defaultOgImage ? [s.defaultOgImage] : undefined },
    twitter: { card: "summary_large_image", site: s.twitterHandle || undefined },
    verification: { google: s.googleVerification || undefined, other: s.bingVerification ? { "msvalidate.01": s.bingVerification } : undefined },
    other,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [s, cats] = await Promise.all([getSettings(), getCategories()]);
  return (
    <html lang={s.inLanguage} className={`${sans.variable} ${serif.variable}`}>
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 bg-white p-2 rounded">Skip to content</a>
        <Header />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
        <JsonLd data={siteNodes(s, cats.filter((c) => c.count > 0))} />
        {s.webmcpEnabled === "yes" && <WebMcp />}
        {s.gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${s.gaId}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${s.gaId.replace(/[^\w-]/g, "")}');`}</Script>
          </>
        )}
      </body>
    </html>
  );
}
