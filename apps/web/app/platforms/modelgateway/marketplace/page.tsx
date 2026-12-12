import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { createPublicClient } from "@innovasci/db";

export const revalidate = 300;

const ROUTE = "/platforms/modelgateway/marketplace";

export const metadata: Metadata = {
  title: "ModelGateway marketplace",
  alternates: { canonical: ROUTE },
};

/**
 * The marketplace is rendered only when CPMS has a published platform row that
 * routes here. No row means no route: the page 404s instead of inventing a
 * marketplace.
 */
export default async function MarketplacePage() {
  const supabase = createPublicClient();
  if (!supabase) notFound();

  const { data: platform } = await supabase
    .from("platforms")
    .select("name,slug,tagline,short_description")
    .eq("route", ROUTE)
    .eq("destination_type", "internal_route")
    .maybeSingle();

  if (!platform) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Platforms", href: "/platforms" },
          { label: platform.name },
        ]}
      />
      <h1 className="mt-6 text-4xl font-semibold text-ink">{platform.name}</h1>
      {platform.tagline ? <p className="mt-4 max-w-measure text-lg text-ink-muted">{platform.tagline}</p> : null}
      {platform.short_description ? (
        <p className="mt-4 max-w-measure text-sm leading-relaxed text-ink-muted">
          {platform.short_description}
        </p>
      ) : null}
      <p className="mt-8 text-sm text-ink-muted">
        <Link href={`/platforms/${platform.slug}`} className="font-semibold text-brand-deep underline-offset-4 hover:underline">
          ← Back to {platform.name}
        </Link>
      </p>
    </div>
  );
}
