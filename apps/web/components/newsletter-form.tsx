"use client";

import { useState } from "react";

type State = "idle" | "submitting" | "success" | "error";

export function NewsletterForm() {
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setState("submitting");
    setMessage("");
    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: data.get("email"),
          consent: data.get("consent") === "on",
          turnstileToken: data.get("cf-turnstile-response") ?? "",
        }),
      });
      const result = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Subscription failed");
      setState("success");
      setMessage(result.message ?? "Check your inbox to confirm your subscription.");
      form.reset();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Subscription failed");
    }
  }

  return (
    <form onSubmit={onSubmit} className="rounded-lg border border-line bg-white p-5">
      <label className="block text-xs font-semibold text-ink">
        Email address
        <input
          required
          type="email"
          name="email"
          autoComplete="email"
          className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm font-normal text-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-electric/30"
        />
      </label>
      <label className="mt-3 flex items-start gap-2 text-xs text-ink-muted">
        <input required type="checkbox" name="consent" className="mt-0.5" />
        <span>I agree to receive InnovaSci Media &amp; Insights updates and understand I can unsubscribe at any time.</span>
      </label>
      <button
        type="submit"
        disabled={state === "submitting"}
        className="mt-4 rounded-md bg-brand-navy px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
      >
        {state === "submitting" ? "Subscribing…" : "Subscribe"}
      </button>
      {message ? (
        <p className={`mt-3 text-sm ${state === "error" ? "text-red-700" : "text-ink-muted"}`} role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}
