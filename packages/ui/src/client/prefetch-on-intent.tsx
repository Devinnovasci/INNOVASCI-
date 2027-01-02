"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Prefetch a route when the pointer or focus lands on its link.
 *
 * Every CPMS page is dynamic and behind `requireAdmin`, so prefetching all of
 * them at once would fire a burst of authenticated requests. Prefetching only
 * the link the user is heading for keeps that cost at one request while the
 * navigation itself becomes immediate.
 */
export function PrefetchOnIntent() {
  const router = useRouter();

  useEffect(() => {
    const seen = new Set<string>();

    const prefetch = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const key = `${url.pathname}${url.search}`;
      if (key === `${window.location.pathname}${window.location.search}`) return;
      if (seen.has(key)) return;
      // Bounded memory on long admin pages with hundreds of row links.
      if (seen.size > 80) seen.clear();
      seen.add(key);
      router.prefetch(key);
    };

    document.addEventListener("pointerover", prefetch, { passive: true });
    document.addEventListener("focusin", prefetch);
    return () => {
      document.removeEventListener("pointerover", prefetch);
      document.removeEventListener("focusin", prefetch);
    };
  }, [router]);

  return null;
}
