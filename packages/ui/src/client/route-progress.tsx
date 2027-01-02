"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * A thin bar that appears the moment a same-origin navigation or form submit
 * starts and clears when the new route renders.
 *
 * Server-rendered routes cannot paint anything until the response arrives, so
 * without this the interface looks frozen during that window. The bar reflects
 * real work only: it never runs on a timer of its own.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const safety = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setActive(false);
    if (safety.current) clearTimeout(safety.current);
  }, [pathname]);

  useEffect(() => {
    const start = () => {
      setActive(true);
      if (safety.current) clearTimeout(safety.current);
      // A navigation that never lands (offline, cancelled) must not leave a bar
      // stuck on screen forever.
      safety.current = setTimeout(() => setActive(false), 15000);
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    };

    const onSubmit = (event: Event) => {
      if (event.defaultPrevented) return;
      start();
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    const reset = () => setActive(false);
    window.addEventListener("pageshow", reset);

    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("pageshow", reset);
      if (safety.current) clearTimeout(safety.current);
    };
  }, []);

  return (
    <div
      className="route-progress"
      data-active={active ? "true" : "false"}
      aria-hidden="true"
    >
      <span />
    </div>
  );
}
