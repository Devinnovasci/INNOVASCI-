"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { FundingRound, InvestorAnnouncement, InvestorContent, InvestorDocument } from "@/lib/investors";
import { JsonProse } from "./collaborations";

export function FlowGraphic({ steps }: { steps: string[] }) {
  if (steps.length === 0) return null;
  return (
    <ol className="mt-8 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/85" aria-label="Investment flow">
      {steps.map((step, index) => (
        <li key={`${step}-${index}`} className="flex items-center gap-2">
          <span className="rounded-full border border-white/25 px-3 py-1.5">{step}</span>
          {index < steps.length - 1 ? <span aria-hidden="true" className="text-brand-cyan">→</span> : null}
        </li>
      ))}
    </ol>
  );
}

export function InvestorContentList({ items }: { items: InvestorContent[] }) {
  if (items.length === 0) return <p className="mt-4 text-sm text-ink-muted">No published items yet.</p>;
  return (
    <div className="mt-5 space-y-4">
      {items.map((item) => (
        <article key={item.id} className="rounded-lg border border-line bg-white p-5">
          <h3 className="text-lg font-semibold">{item.title}</h3>
          {item.body ? <div className="mt-2"><JsonProse value={item.body} /></div> : <p className="mt-2 text-sm text-ink-muted">No published items yet.</p>}
          {item.platforms.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2 text-sm font-semibold" aria-label="Related platforms">
              {item.platforms.map((platform) => <li key={platform.id}><Link className="rounded-full border border-line bg-muted px-3 py-1.5 text-brand-deep hover:text-brand-electric" href={`/platforms/${platform.slug}`}>{platform.name} →</Link></li>)}
            </ul>
          ) : null}
        </article>
      ))}
    </div>
  );
}

export function AnnouncementCard({ item }: { item: InvestorAnnouncement }) {
  return (
    <li className="rounded-lg border border-line bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{item.category.replaceAll("_", " ")}{item.publicationDate ? ` · ${item.publicationDate.slice(0, 10)}` : ""}</p>
      <h3 className="mt-1 text-lg font-semibold"><Link className="hover:text-brand-deep" href={`/investors/announcements/${item.slug}`}>{item.title}</Link></h3>
      {item.summary ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.summary}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2 text-xs text-ink-muted">
        {item.branchName && item.branchSlug ? <Link className="rounded-full bg-muted px-2.5 py-1 hover:text-brand-deep" href={`/branches#${item.branchSlug}`}>{item.branchName}</Link> : null}
        {item.platformName && item.platformSlug ? <Link className="rounded-full bg-muted px-2.5 py-1 hover:text-brand-deep" href={`/platforms/${item.platformSlug}`}>{item.platformName}</Link> : null}
      </div>
    </li>
  );
}

export function FundingRoundCard({ round }: { round: FundingRound }) {
  return (
    <li className="rounded-lg border border-line bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{round.status.replaceAll("_", " ")}{round.roundDate ? ` · ${round.roundDate}` : ""}</p>
      <h3 className="mt-1 text-lg font-semibold">{round.roundName}</h3>
      {round.roundType ? <p className="text-sm text-ink-muted">{round.roundType}</p> : null}
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        {round.targetAmount !== null ? <div><dt className="text-ink-muted">Target</dt><dd className="font-semibold">{round.currency ?? ""} {round.targetAmount.toLocaleString()}</dd></div> : null}
        {round.amountRaised !== null ? <div><dt className="text-ink-muted">Raised</dt><dd className="font-semibold">{round.currency ?? ""} {round.amountRaised.toLocaleString()}</dd></div> : null}
        {round.leadInvestor ? <div><dt className="text-ink-muted">Lead investor</dt><dd className="font-semibold">{round.leadInvestor}</dd></div> : null}
        {round.participatingInvestors.length > 0 ? <div><dt className="text-ink-muted">Participants</dt><dd className="font-semibold">{round.participatingInvestors.join(", ")}</dd></div> : null}
      </dl>
      {round.useOfFunds ? <div className="mt-3"><JsonProse value={round.useOfFunds} /></div> : null}
    </li>
  );
}

export function DocumentList({ documents, showTabs = false }: { documents: InvestorDocument[]; showTabs?: boolean }) {
  const [type, setType] = useState("");
  const types = useMemo(() => [...new Set(documents.map((item) => item.type))].sort(), [documents]);
  const visible = type ? documents.filter((item) => item.type === type) : documents;
  if (documents.length === 0) return <p className="mt-4 text-sm text-ink-muted">No published items yet.</p>;
  return (
    <div className="mt-5">
      {showTabs ? (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Document types">
          <button type="button" role="tab" aria-selected={!type} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${!type ? "border-brand-deep bg-brand-deep text-white" : "border-line bg-white hover:bg-muted"}`} onClick={() => setType("")}>All</button>
          {types.map((item) => <button key={item} type="button" role="tab" aria-selected={type === item} className={`rounded-full border px-3 py-1.5 text-sm font-semibold capitalize ${type === item ? "border-brand-deep bg-brand-deep text-white" : "border-line bg-white hover:bg-muted"}`} onClick={() => setType(item)}>{item.replaceAll("_", " ")}</button>)}
        </div>
      ) : null}
      <ul className="mt-4 space-y-2">
        {visible.map((item) => (
          <li key={item.id} className="rounded-lg border border-line bg-white p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{item.title}</p>
                <p className="text-xs text-ink-muted">{item.type.replaceAll("_", " ")}{item.publishedAt ? ` · ${item.publishedAt.slice(0, 10)}` : ""}</p>
              </div>
              {item.externalUrl ? <a className="rounded-md border border-line px-3 py-1.5 font-semibold text-brand-deep hover:bg-muted" href={item.externalUrl} target="_blank" rel="noopener noreferrer">Open ↗<span className="sr-only"> (opens in a new tab)</span></a> : <a className="rounded-md border border-line px-3 py-1.5 font-semibold text-brand-deep hover:bg-muted" href={`/api/investors/documents/${item.id}`}>Download</a>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InvestorContactForm({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/investors/contact", { method: "POST", body: form });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) { setStatus("error"); setMessage(result.error ?? "The inquiry could not be sent."); return; }
    setStatus("sent"); setMessage(`Reference: ${result.reference}`);
    event.currentTarget.reset();
  }
  return (
    <form onSubmit={submit} className="mt-5 grid gap-4 rounded-lg border border-line bg-white p-5 md:grid-cols-2" aria-label="Investor contact form">
      <label className="text-sm font-medium">Name *<input required name="name" autoComplete="name" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Email *<input required type="email" name="email" autoComplete="email" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Organization<input name="organization" autoComplete="organization" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Inquiry type *<select required name="inquiry_type" className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">Select</option><option value="investor_inquiry">Investor inquiry</option><option value="funding_inquiry">Funding inquiry</option><option value="strategic_investment">Strategic investment</option><option value="partnership">Partnership</option><option value="investor_events">Investor events</option></select></label>
      <label className="text-sm font-medium md:col-span-2">Message *<textarea required name="message" rows={5} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="flex items-start gap-2 text-sm md:col-span-2"><input required type="checkbox" name="consent" className="mt-1" /><span>I consent to InnovaSci processing this inquiry under the privacy notice.</span></label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {turnstileSiteKey ? <div className="cf-turnstile md:col-span-2" data-sitekey={turnstileSiteKey} /> : null}
      <div className="md:col-span-2"><button disabled={status === "sending"} className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric disabled:opacity-60" type="submit">{status === "sending" ? "Sending…" : "Send inquiry"}</button></div>
      <p role="status" className={`text-sm md:col-span-2 ${status === "error" ? "text-red-700" : "text-ink-muted"}`}>{message}</p>
    </form>
  );
}

export function AlertSubscribeForm({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/investors/subscribe", { method: "POST", body: form });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) { setStatus("error"); setMessage(result.error ?? "Subscription failed."); return; }
    setStatus("sent"); setMessage("Check your inbox to confirm the subscription."); event.currentTarget.reset();
  }
  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 rounded-lg border border-line bg-white p-5" aria-label="Investor email alerts">
      <label className="text-sm font-medium">Email *<input required type="email" name="email" autoComplete="email" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <fieldset><legend className="text-sm font-medium">Categories</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">{["funding","investment","partnerships","technology_milestone","scientific_milestone","corporate_update","investor_notice"].map((item) => <label key={item} className="flex items-center gap-2 text-sm"><input type="checkbox" name="categories" value={item} />{item.replaceAll("_", " ")}</label>)}</div></fieldset>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {turnstileSiteKey ? <div className="cf-turnstile" data-sitekey={turnstileSiteKey} /> : null}
      <button disabled={status === "sending"} className="w-fit rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric disabled:opacity-60" type="submit">{status === "sending" ? "Subscribing…" : "Subscribe"}</button>
      <p role="status" className={`text-sm ${status === "error" ? "text-red-700" : "text-ink-muted"}`}>{message}</p>
    </form>
  );
}

type DataRoomRequest = { id: string; status: string; approved_tier: number | null; nda_required: boolean; nda_signed: boolean; expires_at: string | null; decision_note: string | null };
type DataRoomDocument = { id: string; title: string; category: string; confidentiality_tier: number };

export function DataRoomGate({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [request, setRequest] = useState<DataRoomRequest | null>(null);
  const [documents, setDocuments] = useState<DataRoomDocument[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    if (!url || !key) { setLoading(false); return; }
    const browser = createClient(url, key);
    setSupabase(browser);
    async function load() {
      const { data } = await browser.auth.getSession();
      setEmail(data.session?.user.email ?? null);
      if (data.session) {
        await fetch("/api/investors/data-room/authenticate", { method: "POST", headers: { Authorization: `Bearer ${data.session.access_token}` } }).catch(() => null);
        const [requestResult, documentResult] = await Promise.all([
          browser.from("data_room_access_requests").select("id,status,approved_tier,nda_required,nda_signed,expires_at,decision_note").limit(1).maybeSingle(),
          browser.from("data_room_documents").select("id,title,category,confidentiality_tier").order("category"),
        ]);
        setRequest((requestResult.data as DataRoomRequest | null) ?? null);
        setDocuments((documentResult.data as DataRoomDocument[] | null) ?? []);
      }
      setLoading(false);
    }
    void load();
    const { data: subscription } = browser.auth.onAuthStateChange(() => { void load(); });
    return () => subscription.subscription.unsubscribe();
  }, []);

  async function requestAccess(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("Sending request…");
    const response = await fetch("/api/investors/data-room/request", { method: "POST", body: new FormData(event.currentTarget) });
    const result = await response.json().catch(() => ({}));
    setMessage(response.ok ? "Request received. Check your email to authenticate, then wait for approval." : result.error ?? "Request failed.");
    if (response.ok) event.currentTarget.reset();
  }

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const form = new FormData(event.currentTarget);
    const address = String(form.get("email") ?? "");
    const { error } = await supabase.auth.signInWithOtp({ email: address, options: { emailRedirectTo: `${window.location.origin}/investors/data-room/callback` } });
    setMessage(error ? error.message : "Check your email for the secure sign-in link.");
  }

  async function download(document: DataRoomDocument) {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) { setMessage("Sign in again to download."); return; }
    const response = await fetch(`/api/investors/data-room/download/${document.id}`, { headers: { Authorization: `Bearer ${token}` } });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.url) { setMessage(result.error ?? "Download denied."); return; }
    window.location.assign(result.url);
  }

  if (loading) return <p className="mt-4 text-sm text-ink-muted">Checking your data-room session…</p>;
  if (!email) {
    return (
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <form onSubmit={requestAccess} className="grid gap-3 rounded-lg border border-line bg-white p-5" aria-label="Request data room access">
          <h3 className="font-semibold">Request access</h3>
          <label className="text-sm font-medium">Name *<input required name="name" autoComplete="name" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
          <label className="text-sm font-medium">Organization *<input required name="organization" autoComplete="organization" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
          <label className="text-sm font-medium">Email *<input required type="email" name="email" autoComplete="email" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
          <label className="text-sm font-medium">Purpose<textarea name="purpose" rows={3} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          {turnstileSiteKey ? <div className="cf-turnstile" data-sitekey={turnstileSiteKey} /> : null}
          <button className="w-fit rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" type="submit">Request access</button>
          <p role="status" className="text-sm text-ink-muted">{message}</p>
        </form>
        <form onSubmit={signIn} className="grid gap-3 rounded-lg border border-line bg-white p-5" aria-label="Investor sign in">
          <h3 className="font-semibold">Already approved? Sign in</h3>
          <p className="text-sm text-ink-muted">Use the email address on your approved request. We send a one-time sign-in link.</p>
          <label className="text-sm font-medium">Email *<input required type="email" name="email" autoComplete="email" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
          <button className="w-fit rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" type="submit">Email sign-in link</button>
          <p role="status" className="text-sm text-ink-muted">{message}</p>
        </form>
      </div>
    );
  }
  if (!request) return <div className="mt-5 rounded-lg border border-line bg-white p-5"><p className="font-semibold">Awaiting approval</p><p className="mt-2 text-sm text-ink-muted">Your account is authenticated, but no data-room request is linked yet. Contact Investor Relations if this persists.</p><p role="status" className="mt-2 text-sm text-ink-muted">{message}</p></div>;
  if (request.status !== "approved") return <div className="mt-5 rounded-lg border border-line bg-white p-5"><p className="font-semibold capitalize">{request.status === "requested" || request.status === "authenticated" ? "Awaiting approval" : request.status}</p><p className="mt-2 text-sm text-ink-muted">{request.decision_note ?? "The Investor Relations team reviews every request."}</p><p role="status" className="mt-2 text-sm text-ink-muted">{message}</p></div>;
  if (request.nda_required && !request.nda_signed) return <div className="mt-5 rounded-lg border border-line bg-white p-5"><p className="font-semibold">NDA confirmation required</p><p className="mt-2 text-sm text-ink-muted">Confirm the NDA in the approval email or contact Investor Relations to complete this step.</p></div>;
  if (!request.expires_at || new Date(request.expires_at) <= new Date()) return <div className="mt-5 rounded-lg border border-line bg-white p-5"><p className="font-semibold">Access expired</p><p className="mt-2 text-sm text-ink-muted">Request a new grant through Investor Relations.</p></div>;
  const grouped = documents.reduce<Record<string, DataRoomDocument[]>>((result, document) => { (result[document.category] ??= []).push(document); return result; }, {});
  return (
    <div className="mt-5 space-y-5">
      <p className="text-sm text-ink-muted">Approved tier {request.approved_tier ?? 0}. Files are scoped to your grant and every download is logged.</p>
      {Object.keys(grouped).length === 0 ? <p className="text-sm text-ink-muted">No documents have been published to your tier yet.</p> : Object.entries(grouped).map(([category, items]) => <section key={category}><h3 className="font-semibold capitalize">{category.replaceAll("_", " ")}</h3><ul className="mt-2 space-y-2">{items.map((document) => <li key={document.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white p-4 text-sm"><span>{document.title} <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs">Tier {document.confidentiality_tier}</span></span><button type="button" onClick={() => void download(document)} className="rounded-md border border-line px-3 py-1.5 font-semibold text-brand-deep hover:bg-muted">Download</button></li>)}</ul></section>)}
      <p role="status" className="text-sm text-ink-muted">{message}</p>
    </div>
  );
}
