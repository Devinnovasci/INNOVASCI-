"use client";

import { useEffect } from "react";

/**
 * Applies a busy state to whichever form the user just submitted.
 *
 * Server actions return only after the write and the redirect, so a plain
 * `<button type="submit">` looks unresponsive until then. This listener marks
 * the form `aria-busy` and the pressed button `data-pending` at submit time, so
 * every form in the app reacts immediately without each page wiring its own
 * client component. Forms that manage their own pending state opt out with
 * `data-pending-managed="true"`.
 */
export function FormPending() {
  useEffect(() => {
    const reset = (form: HTMLFormElement) => {
      form.removeAttribute("aria-busy");
      form.removeAttribute("data-pending");
      form.querySelectorAll<HTMLElement>("[data-pending]").forEach((element) => {
        element.removeAttribute("data-pending");
        element.removeAttribute("aria-disabled");
      });
    };

    const onSubmit = (event: Event) => {
      if (event.defaultPrevented) return;
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.dataset.pendingManaged === "true") return;
      form.setAttribute("aria-busy", "true");
      form.setAttribute("data-pending", "true");
      const submitter =
        event instanceof SubmitEvent && event.submitter instanceof HTMLElement
          ? event.submitter
          : form.querySelector<HTMLElement>('button[type="submit"], input[type="submit"]');
      if (submitter) {
        submitter.setAttribute("data-pending", "true");
        submitter.setAttribute("aria-disabled", "true");
      }
    };

    const onPageShow = () => {
      document.querySelectorAll<HTMLFormElement>("form[aria-busy]").forEach(reset);
    };

    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return null;
}
