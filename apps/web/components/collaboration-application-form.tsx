"use client";

import { useState } from "react";

type Option = { id: string; name: string };
type State = { kind: "idle" | "sending" | "success" | "error"; reference?: string; message?: string };

export function CollaborationApplicationForm({
  types,
  models,
  defaultModelId,
  platforms,
  branches,
  turnstileSiteKey,
}: {
  types: Option[];
  models: Option[];
  defaultModelId?: string;
  platforms: Option[];
  branches: Option[];
  turnstileSiteKey?: string;
}) {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setState({ kind: "sending" });
    try {
      const response = await fetch("/api/collaborations/apply", { method: "POST", body: new FormData(form) });
      const payload = (await response.json()) as { error?: string; reference?: string };
      if (!response.ok) {
        setState({ kind: "error", message: payload.error ?? "The application could not be accepted." });
        return;
      }
      setState({ kind: "success", reference: payload.reference });
      form.reset();
    } catch {
      setState({ kind: "error", message: "The application could not be accepted." });
    }
  }

  if (state.kind === "success") {
    return (
      <div className="rounded-lg border border-line bg-white p-6">
        <p className="text-lg font-semibold">Application received</p>
        <p className="mt-2 text-sm text-ink-muted">Your reference is <strong>{state.reference}</strong>. The partnerships team will review it and contact you.</p>
        <button className="mt-5 rounded-md border border-line px-4 py-2 text-sm font-semibold" type="button" onClick={() => setState({ kind: "idle" })}>Submit another application</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-lg border border-line bg-white p-6 md:grid-cols-2" encType="multipart/form-data">
      <p className="md:col-span-2 text-sm text-ink-muted">Fields marked * are required. We use this information only to review the proposed collaboration.</p>
      <label className="text-sm font-medium">Organization *<input required name="organization" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Contact name *<input required name="contact_name" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Role<input name="role" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Email *<input required type="email" name="email" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Organization type *
        <select required name="organization_type_id" className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">Select</option>{types.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      </label>
      <label className="text-sm font-medium">Country / region<input name="country_region" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Collaboration model *
        <select required name="collaboration_model_id" defaultValue={defaultModelId ?? ""} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">Select</option>{models.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      </label>
      <label className="text-sm font-medium">Scientific / technology area<input name="scientific_technology_area" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Related platform
        <select name="related_platform_id" className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">None</option>{platforms.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      </label>
      <label className="text-sm font-medium">Related branch
        <select name="related_branch_id" className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">None</option>{branches.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      </label>
      <label className="text-sm font-medium md:col-span-2">Website<input type="url" name="website" placeholder="https://" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">Proposed collaboration *<textarea required name="proposed_collaboration" rows={5} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">Additional message<textarea name="message" rows={3} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">Supporting documents (PDF or DOCX, up to 3, scanned before storage)<input type="file" name="files" multiple accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="hidden" aria-hidden="true">Website<input name="website_confirm" tabIndex={-1} autoComplete="off" /></label>
      <label className="flex items-start gap-2 text-sm md:col-span-2"><input required type="checkbox" name="consent" value="true" className="mt-1" /><span>I consent to InnovaSci processing this application and contacting me about it.</span></label>
      {turnstileSiteKey ? <div className="cf-turnstile md:col-span-2" data-sitekey={turnstileSiteKey} /> : null}
      {state.kind === "error" ? <p role="alert" className="md:col-span-2 rounded-md bg-red-50 p-3 text-sm text-red-800">{state.message}</p> : null}
      <div className="md:col-span-2"><button disabled={state.kind === "sending"} className="rounded-md bg-brand-deep px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-electric disabled:opacity-60" type="submit">{state.kind === "sending" ? "Sending…" : "Submit application"}</button></div>
    </form>
  );
}
