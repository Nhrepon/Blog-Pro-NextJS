import type { Metadata } from "next";
import { ContactForm } from "@/components/Forms";
import { JsonLd } from "@/components/JsonLd";
import { getSettings } from "@/lib/queries";
import { contactGraph } from "@/lib/seo";
export const revalidate = 3600;
export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };

export default async function Contact() {
  const st = await getSettings();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12" itemScope itemType="https://schema.org/ContactPage"><meta itemProp="name" content={`Contact ${st.siteName}`} />
      <JsonLd data={contactGraph(st)} />
      <h1 className="font-serif text-4xl font-semibold tracking-tight">Contact us</h1>
      <p className="mt-2 mb-8 text-muted">Questions, corrections, review requests or partnership ideas. Pick a topic and we’ll route it to the right editor.</p>
      <ContactForm email={st.contactEmail} webmcp={st.webmcpEnabled === "yes"} />
      <div className="mt-8 text-sm text-muted" itemProp="mainEntity" itemScope itemType="https://schema.org/Organization">
        <meta itemProp="name" content={st.orgName} />
        <p itemProp="contactPoint" itemScope itemType="https://schema.org/ContactPoint"><meta itemProp="contactType" content="customer support" />Email: <a className="text-accent" itemProp="email" href={`mailto:${st.contactEmail}`}>{st.contactEmail}</a>{st.orgPhone && <> · Phone: <span itemProp="telephone">{st.orgPhone}</span></>}<meta itemProp="availableLanguage" content={st.inLanguage} /></p>
      </div>
    </div>
  );
}
