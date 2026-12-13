"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { ContactCategory, ContactField, ContactFaq, OfficeLocation } from "@/lib/contact";

type Options = { platforms: Array<{ id: string; slug: string; name: string }>; branches: Array<{ id: string; slug: string; name: string }> };

function FieldControl({ field, options }: { field: ContactField; options: Options }) {
  if (field.fieldKey === "message") return <label className="text-sm font-medium md:col-span-2">{field.label}{field.required ? " *" : ""}<textarea required={field.required} name="message" rows={5} maxLength={5000} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>;
  if (field.fieldKey === "attachment") return <label className="text-sm font-medium md:col-span-2">{field.label}{field.required ? " *" : ""}<input type="file" name="attachment" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" className="mt-1 w-full rounded-md border border-line px-3 py-2" /><span className="mt-1 block text-xs text-ink-muted">PDF, Word or image, max 10 MB. Files are scanned before storage.</span></label>;
  if (field.fieldKey === "related_platform") return <label className="text-sm font-medium">{field.label}{field.required ? " *" : ""}<select required={field.required} name="related_platform_id" className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">Select a platform</option>{options.platforms.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>;
  if (field.fieldKey === "related_branch") return <label className="text-sm font-medium">{field.label}{field.required ? " *" : ""}<select required={field.required} name="related_branch_id" className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">Select a branch</option>{options.branches.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>;
  if (field.fieldKey === "request_type") return <label className="text-sm font-medium">{field.label}{field.required ? " *" : ""}<select required={field.required} name="request_type" className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">Select</option><option>Interview request</option><option>Media assets</option><option>Expert comment</option><option>Other</option></select></label>;
  if (field.fieldKey === "deadline") return <label className="text-sm font-medium">{field.label}<input type="date" name="deadline" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>;
  if (field.fieldKey === "phone") return <label className="text-sm font-medium">{field.label}<input type="tel" name="phone" autoComplete="tel" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>;
  if (field.fieldKey === "email") return <label className="text-sm font-medium">{field.label}{field.required ? " *" : ""}<input required={field.required} type="email" name="email" autoComplete="email" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>;
  if (field.fieldKey === "organization") return <label className="text-sm font-medium">{field.label}{field.required ? " *" : ""}<input required={field.required} name="organization" autoComplete="organization" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>;
  if (field.fieldKey === "media_organization") return <label className="text-sm font-medium">{field.label}{field.required ? " *" : ""}<input required={field.required} name="media_organization" autoComplete="organization" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>;
  if (field.fieldKey === "full_name") return <label className="text-sm font-medium">{field.label}{field.required ? " *" : ""}<input required={field.required} name="name" autoComplete="name" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>;
  return <label className="text-sm font-medium">{field.label}{field.required ? " *" : ""}<input required={field.required} name={field.fieldKey} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>;
}

export function ContactForm({ categories, initialCategory, options, turnstileSiteKey }: { categories: ContactCategory[]; initialCategory?: string; options: Options; turnstileSiteKey?: string }) {
  const [selected, setSelected] = useState(initialCategory ?? categories.find((item) => item.slug === "general")?.slug ?? categories[0]?.slug ?? "");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  const category = useMemo(() => categories.find((item) => item.slug === selected) ?? null, [categories, selected]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!category) return;
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    form.set("category_slug", category.slug);
    form.set("consent_notice_version", "contact-v1");
    const response = await fetch("/api/contact/submit", { method: "POST", body: form });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) { setStatus("error"); setMessage(result.error ?? "Inquiry could not be sent."); return; }
    setStatus("sent"); setMessage(`Inquiry received. Reference: ${result.reference}`); event.currentTarget.reset();
  }
  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-[18rem,1fr]">
      <nav aria-label="Inquiry categories" className="rounded-lg border border-line bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Choose a topic</p><ul className="mt-3 space-y-1">{categories.filter((item) => item.showAsCard).map((item) => <li key={item.id}><button type="button" onClick={() => { setSelected(item.slug); setStatus("idle"); setMessage(""); }} className={`w-full rounded-md px-3 py-2 text-left text-sm font-medium ${selected === item.slug ? "bg-brand-deep text-white" : "hover:bg-muted"}`}>{item.name}</button></li>)}</ul></nav>
      <div>
        {!category ? <p className="text-sm text-ink-muted">No published inquiry category is configured.</p> : category.formVariant === "redirect" ? (
          <div className="rounded-lg border border-line bg-white p-6"><h3 className="text-xl font-semibold">{category.name}</h3><p className="mt-2 text-sm text-ink-muted">{category.description ?? "This topic has a dedicated destination."}</p>{category.redirectHref ? <Link className="mt-4 inline-flex rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href={category.redirectHref}>Continue →</Link> : null}</div>
        ) : (
          <form onSubmit={submit} action="/api/contact/submit" method="post" encType="multipart/form-data" className="grid gap-4 rounded-lg border border-line bg-white p-5 md:grid-cols-2" aria-label={`${category.name} form`}>
            <input type="hidden" name="category_slug" value={category.slug} />
            <div className="md:col-span-2"><h3 className="text-xl font-semibold">{category.name}</h3>{category.description ? <p className="mt-1 text-sm text-ink-muted">{category.description}</p> : null}</div>
            {category.fields.map((field) => <FieldControl key={field.id} field={field} options={options} />)}
            <label className="flex items-start gap-2 text-sm md:col-span-2"><input required type="checkbox" name="consent" className="mt-1" /><span>I consent to InnovaSci processing this inquiry under the privacy notice.</span></label>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            {turnstileSiteKey ? <div className="cf-turnstile md:col-span-2" data-sitekey={turnstileSiteKey} /> : null}
            <div className="md:col-span-2"><button disabled={status === "sending"} className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric disabled:opacity-60" type="submit">{status === "sending" ? "Sending…" : "Send inquiry"}</button></div>
            <p role="status" className={`text-sm md:col-span-2 ${status === "error" ? "text-red-700" : "text-ink-muted"}`}>{message}</p>
          </form>
        )}
      </div>
    </div>
  );
}

export function ContactCards({ categories }: { categories: ContactCategory[] }) {
  if (categories.length === 0) return <p className="mt-4 text-sm text-ink-muted">No contact categories are published yet.</p>;
  return <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{categories.filter((item) => item.showAsCard).map((item) => <li key={item.id} className="rounded-lg border border-line bg-white p-4"><h3 className="font-semibold">{item.name}</h3>{item.description ? <p className="mt-1 text-sm text-ink-muted">{item.description}</p> : null}{item.redirectHref ? <Link className="mt-2 inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href={item.redirectHref}>Continue →</Link> : <Link className="mt-2 inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href={`/contact?category=${item.slug}#form`}>Choose this topic →</Link>}</li>)}</ul>;
}

export function Offices({ offices }: { offices: OfficeLocation[] }) {
  if (offices.length === 0) return <p className="mt-4 text-sm text-ink-muted">No office locations are published yet.</p>;
  return <ul className="mt-5 grid gap-4 md:grid-cols-2">{offices.map((office) => <li key={office.id} className="rounded-lg border border-line bg-white p-5"><h3 className="font-semibold">{office.name}</h3>{office.address ? <p className="mt-1 text-sm text-ink-muted">{office.address}</p> : null}{office.businessHours ? <p className="mt-1 text-sm text-ink-muted">{office.businessHours}</p> : null}{office.email ? <p className="mt-1 text-sm"><a className="font-semibold text-brand-deep hover:text-brand-electric" href={`mailto:${office.email}`}>{office.email}</a></p> : null}{office.mapUrl ? <a className="mt-2 inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href={office.mapUrl} target="_blank" rel="noopener noreferrer">Map ↗<span className="sr-only"> (opens in a new tab)</span></a> : null}</li>)}</ul>;
}

export function Faqs({ faqs }: { faqs: ContactFaq[] }) {
  if (faqs.length === 0) return <p className="mt-4 text-sm text-ink-muted">No FAQs are published yet.</p>;
  return <div className="mt-5 space-y-3">{faqs.map((faq) => <details key={faq.id} className="rounded-lg border border-line bg-white p-4"><summary className="cursor-pointer font-semibold">{faq.question}</summary><p className="mt-2 text-sm text-ink-muted">{faq.answer}</p></details>)}</div>;
}
