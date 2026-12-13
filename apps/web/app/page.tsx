import type { Metadata } from "next";
import { HomeSectionView } from "@/components/home";
import { JsonLd } from "@/components/json-ld";
import { getHomeData, HOME_SECTION_ORDER, type HomeSection } from "@/lib/home";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const home = await getHomeData();
  const title = home.seo?.title ?? SITE_NAME;
  const description =
    home.seo?.description ??
    "InnovaSci AI Labs: published scientific platforms, pipelines and research programs.";
  return {
    title,
    description,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: "/",
      ...(home.ogImageUrl ? { images: [{ url: home.ogImageUrl, alt: title }] } : {}),
    },
    robots: home.seo?.noindex ? { index: false, follow: true } : { index: true, follow: true },
  };
}

function fallbackSections(): HomeSection[] {
  return HOME_SECTION_ORDER.map((type, index) => ({
    id: `fallback-${type}`,
    type,
    position: index + 1,
    data: {},
  }));
}

export default async function HomePage() {
  const home = await getHomeData();
  const byType = new Map((Array.isArray(home.sections) ? home.sections : []).map((section) => [section.type, section]));
  const ordered = HOME_SECTION_ORDER.map((type) => byType.get(type)).filter(
    (section): section is HomeSection => Boolean(section),
  );
  const sections = ordered.length > 0 ? ordered : fallbackSections();
  const hero = sections.find((section) => section.type === "hero") ?? sections[0];
  const rest = sections.filter((section) => section !== hero);

  const socialHosts = ["linkedin.com", "x.com", "twitter.com", "youtube.com", "facebook.com", "instagram.com"];
  const sameAs = (home.footer.groups ?? [])
    .flatMap((group) => group.links)
    .map((link) => link.href)
    .filter((href) => {
      try {
        const url = new URL(href);
        return url.protocol === "https:" && socialHosts.some((host) => url.hostname.endsWith(host));
      } catch {
        return false;
      }
    });
  const organization = {
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    ...(home.logoUrl ? { logo: home.logoUrl } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      {hero ? <HomeSectionView section={hero} home={home} /> : null}
      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {rest.map((section) => (
          <HomeSectionView key={section.id} section={section} home={home} />
        ))}
      </div>
    </>
  );
}
