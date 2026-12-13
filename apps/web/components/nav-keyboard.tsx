"use client";

import { useEffect } from "react";

export function NavKeyboard() {
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('nav[aria-label="Primary"]');
    if (!nav) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;

      if (event.key === "Escape") {
        const open = nav.querySelectorAll<HTMLDetailsElement>("details[open]");
        if (open.length === 0) return;
        const first = open[0];
        open.forEach((details) => details.removeAttribute("open"));
        first?.querySelector<HTMLElement>("summary")?.focus();
        event.preventDefault();
        return;
      }

      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        const summaries = [...nav.querySelectorAll<HTMLElement>("summary")];
        const index = summaries.indexOf(target);
        if (index < 0) return;
        const next = event.key === "ArrowRight" ? summaries[index + 1] : summaries[index - 1];
        if (next) {
          next.focus();
          event.preventDefault();
        }
        return;
      }

      if (event.key === "ArrowDown" && target.tagName === "SUMMARY") {
        const details = target.closest("details");
        if (!details) return;
        details.open = true;
        details.querySelector<HTMLElement>("a")?.focus();
        event.preventDefault();
      }
    };

    nav.addEventListener("keydown", onKeyDown);
    return () => nav.removeEventListener("keydown", onKeyDown);
  }, []);

  return null;
}
