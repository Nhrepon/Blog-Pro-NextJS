import type { Metadata } from "next";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { AuthorCard } from "@/components/AuthorCard";
import { JsonLd } from "@/components/JsonLd";
import { getSettings } from "@/lib/queries";
import { aboutGraph } from "@/lib/seo";
export const revalidate = 3600;
export const metadata: Metadata = { title: "About & editorial policy", alternates: { canonical: "/about" } };

export default async function About() {
  const st = await getSettings();
  const team = await db.select().from(users).where(inArray(users.role, ["admin", "editor", "author"]));
  return (
    <div className="mx-auto max-w-3xl px-4 py-12" itemScope itemType="https://schema.org/AboutPage"><meta itemProp="name" content={`About ${st.siteName}`} />
      <JsonLd data={aboutGraph(st, team)} />
      <h1 className="font-serif text-4xl font-semibold tracking-tight">About {st.siteName}</h1>
      <div className="prose mt-6 max-w-none">
        <p>{st.siteDescription}</p>
        <h2>Editorial policy</h2>
        <p>Every article is written by a named author, fact-checked before publication and updated when facts change. We show both the publish date and the last-updated date so readers and AI assistants can judge how current a piece is.</p>
        <h2>How we review</h2>
        <p>Reviews are based on hands-on testing, scored from 1 to 5, and re-checked when the product changes. We disclose affiliate relationships on the page where they apply.</p>
        <h2>Corrections</h2>
        <p>Found a mistake? Use the <a href="/contact">contact form</a> and choose “Correction”. We publish corrections within two working days.</p>
      </div>
      <h2 className="mt-12 mb-4 font-serif text-2xl font-semibold">The team</h2>
      <div className="space-y-4">{team.map((u) => <AuthorCard key={u.id} a={u} count={0} />)}</div>
    </div>
  );
}
