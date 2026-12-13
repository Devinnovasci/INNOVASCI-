import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ContactCards, ContactForm, Faqs, Offices } from "@/components/contact";
import { JsonLd } from "@/components/json-ld";
import { getContactPage, type ContactSection } from "@/lib/contact";

export const revalidate = 300;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const category = typeof params.category === "string" ? params.category : "";
  return { title: category ? `${category.replaceAll("-", " ")} — Contact` : "Contact", description: "Contact InnovaSci AI Labs. Route research, technology, business, media, partnership and career inquiries.", alternates: { canonical: "/contact" }, robots: category ? { index: false, follow: true } : undefined };
}

function section(sections: ContactSection[], type: string) { return sections.find((item) => item.type === type); }
function text(data: Record<string, unknown>, key: string) { const value = data[key]; return typeof value === "string" ? value : ""; }

export default async function ContactPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const selected = typeof params.category === "string" ? params.category : undefined;
  const data = await getContactPage(selected);
  const hero = section(data.sections, "hero");
  const heroData = hero?.data ?? {};
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "ContactPage", name: "Contact InnovaSci AI Labs", url: `${(process.env.NEXT_PUBLIC_SITE_URL ?? "https://innovasci.ai").replace(/\/$/, "")}/contact` },
        { "@type": "Organization", name: "InnovaSci AI Labs", url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://innovasci.ai", contactPoint: data.offices.filter((office) => office.email || office.phone).map((office) => ({ "@type": "ContactPoint", contactType: "customer service", email: office.email || undefined, telephone: office.phone || undefined, areaServed: office.address || undefined })) },
        { "@type": "FAQPage", mainEntity: data.faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${(process.env.NEXT_PUBLIC_SITE_URL ?? "https://innovasci.ai").replace(/\/$/, "")}/` }, { "@type": "ListItem", position: 2, name: "Contact", item: `${(process.env.NEXT_PUBLIC_SITE_URL ?? "https://innovasci.ai").replace(/\/$/, "")}/contact` }] },
      ] }} />
      <section className="bg-brand-navy text-white"><div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20"><Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Contact" }]} /><p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">CONTACT</p><h1 className="mt-3 max-w-4xl text-4xl font-semibold leading-tight sm:text-5xl">{text(heroData, "heading") || "Contact InnovaSci"}</h1>{text(heroData, "body") ? <p className="mt-4 max-w-measure text-base text-white/80">{text(heroData, "body")}</p> : null}<div className="mt-7 flex flex-wrap gap-3"><Link className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan" href="#form">{text(heroData, "primary_cta_label") || "Send an Inquiry"} →</Link><Link className="rounded-md border border-white/30 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10" href={text(heroData, "secondary_cta_href") || "/collaborations"}>{text(heroData, "secondary_cta_label") || "Explore Partnerships"} →</Link></div></div></section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {data.sections.filter((item) => item.type !== "hero").sort((a, b) => a.position - b.position).map((item) => {
          const content = item.data;
          const heading = text(content, "heading");
          const body = text(content, "body");
          const ctaLabel = text(content, "cta_label");
          const ctaHref = text(content, "cta_href");
          switch (item.type) {
            case "contact_options":
              return <section key={item.id} data-contact-section="contact_options"><h2 className="text-2xl font-semibold text-ink">{heading || "CONTACT OPTIONS"}</h2><ContactCards categories={data.categories} /></section>;
            case "general_inquiry":
              return <section key={item.id} id="form" data-contact-section="general_inquiry"><h2 className="text-2xl font-semibold text-ink">{heading || "GENERAL INQUIRY"}</h2><p className="mt-2 text-sm text-ink-muted">{body || "Choose the topic that best matches your inquiry. Only the fields configured for that topic are shown."}</p><ContactForm categories={data.categories} initialCategory={selected} options={{ platforms: data.platforms, branches: data.branches }} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} /></section>;
            case "research_collaboration":
              return <section key={item.id} data-contact-section="research_collaboration"><h2 className="text-2xl font-semibold text-ink">{heading || "RESEARCH & SCIENTIFIC COLLABORATION"}</h2><p className="mt-2 max-w-measure text-sm text-ink-muted">{body || "Scientific collaboration, joint research, academic collaboration, data and laboratory collaboration."}</p><Link className="mt-3 inline-flex rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href={ctaHref || "/contact?category=research-collaboration#form"}>{ctaLabel || "Discuss Research Collaboration"} →</Link></section>;
            case "technology_platforms":
              return <section key={item.id} data-contact-section="technology_platforms"><h2 className="text-2xl font-semibold text-ink">{heading || "TECHNOLOGY & PLATFORMS"}</h2><p className="mt-2 text-sm text-ink-muted">{body || "Routing only. Choose the relevant platform."}</p><div className="mt-3 flex flex-wrap gap-2">{data.platforms.map((platform) => <Link key={platform.id} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-semibold text-brand-deep hover:text-brand-electric" href={`/platforms/${platform.slug}`}>{platform.name} →</Link>)}</div><Link className="mt-4 inline-flex rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href={ctaHref || "/contact?category=technology-platform#form"}>{ctaLabel || "Technology / Platform API inquiry"} →</Link></section>;
            case "business_commercialization":
              return <section key={item.id} data-contact-section="business_commercialization"><h2 className="text-2xl font-semibold text-ink">{heading || "BUSINESS & COMMERCIALIZATION"}</h2><p className="mt-2 max-w-measure text-sm text-ink-muted">{body || "Business development, licensing, technology transfer, product development and commercialization inquiries."}</p><div className="mt-3 flex flex-wrap gap-2"><Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/contact?category=business-development#form">Business Development →</Link><Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/contact?category=commercialization#form">Commercialization →</Link><Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/contact?category=advanced-materials#form">Advanced Materials →</Link></div></section>;
            case "partnerships":
              return <section key={item.id} data-contact-section="partnerships"><h2 className="text-2xl font-semibold text-ink">{heading || "PARTNERSHIPS"}</h2><p className="mt-2 max-w-measure text-sm text-ink-muted">{body || "Partnership proposals use the dedicated partnership application so the partnerships team receives the full brief."}</p><Link className="mt-3 inline-flex rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href={ctaHref || "/collaborations/partner-with-us"}>{ctaLabel || "Propose a Partnership"} →</Link></section>;
            case "media_press":
              return <section key={item.id} data-contact-section="media_press"><h2 className="text-2xl font-semibold text-ink">{heading || "MEDIA & PRESS"}</h2><p className="mt-2 max-w-measure text-sm text-ink-muted">{body || "Media requests and press resources are handled by the media team."}</p><div className="mt-3 flex flex-wrap gap-2"><Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/contact?category=media-press#form">Media inquiry →</Link><Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/media-insights/press">Media resources →</Link></div></section>;
            case "careers":
              return <section key={item.id} data-contact-section="careers"><h2 className="text-2xl font-semibold text-ink">{heading || "CAREERS"}</h2><p className="mt-2 max-w-measure text-sm text-ink-muted">{body || "Employment and research opportunities are handled by Careers, not the general contact form."}</p><Link className="mt-3 inline-flex rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href={ctaHref || "/careers"}>{ctaLabel || "View Careers"} →</Link></section>;
            case "locations":
              return <section key={item.id} data-contact-section="locations"><h2 className="text-2xl font-semibold text-ink">{heading || "OUR LOCATIONS"}</h2><Offices offices={data.offices} /></section>;
            case "faq":
              return <section key={item.id} data-contact-section="faq"><h2 className="text-2xl font-semibold text-ink">{heading || "FAQ"}</h2><Faqs faqs={data.faqs} /></section>;
            case "final_cta":
              return <section key={item.id} data-contact-section="final_cta" className="rounded-lg bg-gradient-to-br from-brand-deep via-brand-electric to-brand-purple px-6 py-10 text-white sm:px-10"><h2 className="text-2xl font-semibold">{heading || "CONTACT INNOVASCI"}</h2><p className="mt-3 max-w-measure text-sm text-white/85">{body || "We route each inquiry to the team that can answer it."}</p><Link className="mt-5 inline-flex rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan" href={ctaHref || "#form"}>{ctaLabel || "Send an Inquiry"} →</Link></section>;
            default:
              return null;
          }
        })}
      </div>
    </>
  );
}
