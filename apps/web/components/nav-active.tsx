"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function NavActive() {
  const pathname = usePathname();

  useEffect(() => {
    document
      .querySelectorAll<HTMLElement>('nav[aria-label^="Primary"] [data-nav-href]')
      .forEach((item) => {
        const href = item.dataset.navHref;
        if (!href) return;
        const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
        const target = item.querySelector<HTMLElement>(":scope > a, :scope > details > summary");
        if (!target) return;
        target.setAttribute("data-active", String(active));
        if (active) target.setAttribute("aria-current", "page");
        else target.removeAttribute("aria-current");
      });
  }, [pathname]);

  return null;
}
