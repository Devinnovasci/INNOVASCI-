import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Home",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <section className="bg-brand-navy text-white">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-cyan">
          {SITE_NAME}
        </p>
        <h1 className="mt-4 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">
          Scientific platforms, published as they are approved.
        </h1>
        <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">
          The site is being published section by section. The Platforms catalogue is the
          first section available.
        </p>
        <Link
          href="/platforms"
          className="mt-8 inline-flex rounded-md bg-brand-cyan px-5 py-3 text-sm font-semibold text-brand-navy hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
        >
          Explore Platforms
        </Link>
      </div>
    </section>
  );
}
