"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { CareerArea, CareerBenefit, CareerPerson, Job, JobQuestion, LifeItem } from "@/lib/careers";

function label(value: string) { return value.replaceAll("_", " "); }

export function JobCard({ job }: { job: Job }) {
  return (
    <li className="rounded-lg border border-line bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{job.careerAreaName}{job.departmentName ? ` · ${job.departmentName}` : ""}</p>
      <h3 className="mt-1 text-lg font-semibold"><Link className="hover:text-brand-deep" href={`/careers/jobs/${job.slug}`}>{job.title}</Link></h3>
      {job.shortDescription ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{job.shortDescription}</p> : null}
      <p className="mt-3 text-xs text-ink-muted">{job.branchName}{job.locationLabel ? ` · ${job.locationLabel}` : ""} · {label(job.employmentType)} · {label(job.workMode)} · {label(job.experienceLevel)}</p>
      {job.platformNames.length > 0 ? <p className="mt-2 text-xs text-ink-muted">Platforms: {job.platformNames.join(", ")}</p> : null}
      <div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-ink-muted">{job.publishedAt ? `Posted ${job.publishedAt.slice(0, 10)}` : ""}</span><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href={`/careers/jobs/${job.slug}`}>View Position →</Link></div>
    </li>
  );
}

export function JobList({ jobs, empty = "No open positions right now. Join our Talent Community." }: { jobs: Job[]; empty?: string }) {
  if (jobs.length === 0) return <p className="mt-4 text-sm text-ink-muted">{empty}</p>;
  return <ul className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{jobs.map((job) => <JobCard key={job.id} job={job} />)}</ul>;
}

export function CareerAreaGrid({ areas, jobs }: { areas: CareerArea[]; jobs: Job[] }) {
  if (areas.length === 0) return <p className="mt-4 text-sm text-ink-muted">Nothing to show yet.</p>;
  return <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{areas.map((area) => { const count = jobs.filter((job) => job.careerAreaId === area.id).length; return <li key={area.id} className="rounded-lg border border-line bg-white p-4"><h3 className="font-semibold"><Link className="hover:text-brand-deep" href={`/careers/jobs?area=${area.slug}`}>{area.name}</Link></h3>{area.description ? <p className="mt-1 text-sm text-ink-muted">{area.description}</p> : null}<p className="mt-2 text-xs text-ink-muted">{count} open position{count === 1 ? "" : "s"}</p></li>; })}</ul>;
}

export function PlatformCareerCards({ platforms }: { platforms: Array<{ slug: string; name: string; count?: number }> }) {
  if (platforms.length === 0) return <p className="mt-4 text-sm text-ink-muted">No open positions for a platform right now.</p>;
  return <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{platforms.map((platform) => <li key={platform.slug} className="rounded-lg border border-line bg-white p-4"><h3 className="font-semibold"><Link className="hover:text-brand-deep" href={`/careers/platforms/${platform.slug}`}>{platform.name} Careers →</Link></h3>{platform.count ? <p className="mt-1 text-xs text-ink-muted">{platform.count} open position{platform.count === 1 ? "" : "s"}</p> : null}</li>)}</ul>;
}

export function BranchCareerCards({ branches }: { branches: Array<{ slug: string; name: string; count: number }> }) {
  if (branches.length === 0) return <p className="mt-4 text-sm text-ink-muted">No open positions for a branch right now.</p>;
  return <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{branches.map((branch) => <li key={branch.slug} className="rounded-lg border border-line bg-white p-4"><h3 className="font-semibold"><Link className="hover:text-brand-deep" href={`/careers/branches/${branch.slug}`}>{branch.name} →</Link></h3><p className="mt-1 text-xs text-ink-muted">{branch.count} open position{branch.count === 1 ? "" : "s"}</p></li>)}</ul>;
}

export function LifeGallery({ items }: { items: LifeItem[] }) {
  if (items.length === 0) return <p className="mt-4 text-sm text-ink-muted">Nothing to show yet.</p>;
  return <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((item) => <li key={item.id} className="rounded-lg border border-line bg-white p-5"><p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{label(item.groupKey)}</p><h3 className="mt-1 font-semibold">{item.title}</h3>{item.body ? <p className="mt-2 text-sm text-ink-muted">{item.body}</p> : null}</li>)}</ul>;
}

export function PeopleGrid({ people }: { people: CareerPerson[] }) {
  if (people.length === 0) return <p className="mt-4 text-sm text-ink-muted">Nothing to show yet.</p>;
  return <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{people.map((person) => <li key={person.id} className="rounded-lg border border-line bg-white p-5"><p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{label(person.peopleGroup)}</p><h3 className="mt-1 font-semibold">{person.name}</h3>{person.roleTitle ? <p className="text-sm text-ink-muted">{person.roleTitle}</p> : null}{person.expertise ? <p className="mt-2 text-sm text-ink-muted">{person.expertise}</p> : null}<div className="mt-3 flex gap-3 text-sm font-semibold text-brand-deep">{person.linkedinUrl ? <a href={person.linkedinUrl} target="_blank" rel="noopener noreferrer">LinkedIn ↗<span className="sr-only"> (opens in a new tab)</span></a> : null}{person.researcherId ? <Link href="/research/iird">Research profile →</Link> : null}</div></li>)}</ul>;
}

export function BenefitsGrid({ benefits }: { benefits: CareerBenefit[] }) {
  if (benefits.length === 0) return <p className="mt-4 text-sm text-ink-muted">Nothing to show yet.</p>;
  return <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{benefits.map((benefit) => <li key={benefit.id} className="rounded-lg border border-line bg-white p-4"><h3 className="font-semibold">{benefit.label}</h3>{benefit.description ? <p className="mt-1 text-sm text-ink-muted">{benefit.description}</p> : null}</li>)}</ul>;
}

export function ApplicationForm({ job, questions, turnstileSiteKey }: { job: Job; questions: JobQuestion[]; turnstileSiteKey?: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const draftKey = `innovasci-application-${job.id}`;
  useEffect(() => {
    const saved = sessionStorage.getItem(draftKey);
    if (!saved || !formRef.current) return;
    try {
      const values = JSON.parse(saved) as Record<string, string>;
      for (const [name, value] of Object.entries(values)) {
        const element = formRef.current.elements.namedItem(name);
        if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
          if (element instanceof HTMLInputElement && element.type === "file") continue;
          element.value = value;
        }
      }
    } catch { sessionStorage.removeItem(draftKey); }
  }, [draftKey]);
  function saveDraft(event: React.FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const values: Record<string, string> = {};
    for (const [name, value] of new FormData(form).entries()) {
      if (typeof value !== "string" || name === "website" || name === "cf-turnstile-response") continue;
      values[name] = value;
    }
    sessionStorage.setItem(draftKey, JSON.stringify(values));
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/careers/apply", { method: "POST", body: form });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) { setStatus("error"); setMessage(result.error ?? "Application could not be submitted."); return; }
    setStatus("sent"); setMessage(`Application received. Reference: ${result.reference}`);
    sessionStorage.removeItem(draftKey);
    event.currentTarget.reset();
  }
  return (
    <form ref={formRef} onSubmit={submit} onChange={saveDraft} className="mt-5 grid gap-4 rounded-lg border border-line bg-white p-5 md:grid-cols-2" aria-label={`Apply for ${job.title}`}>
      <input type="hidden" name="job_id" value={job.id} />
      <label className="text-sm font-medium">Full name *<input required name="full_name" autoComplete="name" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Email *<input required type="email" name="email" autoComplete="email" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Phone<input name="phone" autoComplete="tel" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Country<input name="country" autoComplete="country-name" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Portfolio URL<input name="portfolio_url" type="url" placeholder="https://" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">GitHub URL<input name="github_url" type="url" placeholder="https://" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">LinkedIn URL<input name="linkedin_url" type="url" placeholder="https://" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Scientific / technical skills<input name="skills" placeholder="Comma-separated" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">Education (JSON or plain text)<textarea name="education" rows={3} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">Experience (JSON or plain text)<textarea name="experience" rows={3} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">Publications<textarea name="publications" rows={2} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">Research projects<textarea name="research_projects" rows={2} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">Cover letter / statement *<textarea required name="cover_letter" rows={5} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">References (optional)<textarea name="references_info" rows={2} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">CV / resume (PDF or DOCX, max 10 MB) *<input required type="file" name="cv" accept=".pdf,.doc,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      {questions.map((question) => <label key={question.id} className="text-sm font-medium md:col-span-2">{question.prompt}{question.required ? " *" : ""}<textarea required={question.required} name={`question_${question.id}`} maxLength={question.maxLength} rows={3} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>)}
      <label className="flex items-start gap-2 text-sm md:col-span-2"><input required type="checkbox" name="consent" className="mt-1" /><span>I consent to InnovaSci processing this application under the privacy notice.</span></label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {turnstileSiteKey ? <div className="cf-turnstile md:col-span-2" data-sitekey={turnstileSiteKey} /> : null}
      <div className="md:col-span-2"><button disabled={status === "sending"} className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric disabled:opacity-60" type="submit">{status === "sending" ? "Submitting…" : "Submit application"}</button></div>
      <p role="status" className={`text-sm md:col-span-2 ${status === "error" ? "text-red-700" : "text-ink-muted"}`}>{message}</p>
    </form>
  );
}

export function TalentForm({ areas, turnstileSiteKey }: { areas: CareerArea[]; turnstileSiteKey?: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const response = await fetch("/api/careers/talent", { method: "POST", body: new FormData(event.currentTarget) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) { setStatus("error"); setMessage(result.error ?? "Profile could not be submitted."); return; }
    setStatus("sent"); setMessage("Profile received. This is not an application to a specific job.");
    event.currentTarget.reset();
  }
  return (
    <form onSubmit={submit} className="mt-5 grid gap-4 rounded-lg border border-line bg-white p-5 md:grid-cols-2" aria-label="Join the Talent Community">
      <label className="text-sm font-medium">Full name *<input required name="full_name" autoComplete="name" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Email *<input required type="email" name="email" autoComplete="email" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Country<input name="country" autoComplete="country-name" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Preferred location<input name="preferred_location" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium md:col-span-2">Skills (comma-separated)<input name="skills" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <fieldset className="md:col-span-2"><legend className="text-sm font-medium">Areas of interest</legend><div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{areas.map((area) => <label key={area.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="areas" value={area.id} />{area.name}</label>)}</div></fieldset>
      <label className="text-sm font-medium md:col-span-2">Research interests<textarea name="research_interests" rows={4} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">Portfolio<input name="portfolio_url" type="url" placeholder="https://" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="text-sm font-medium">LinkedIn<input name="linkedin_url" type="url" placeholder="https://" className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
      <label className="flex items-start gap-2 text-sm md:col-span-2"><input required type="checkbox" name="consent" className="mt-1" /><span>I consent to InnovaSci retaining this profile in the private Talent Community.</span></label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {turnstileSiteKey ? <div className="cf-turnstile md:col-span-2" data-sitekey={turnstileSiteKey} /> : null}
      <div className="md:col-span-2"><button disabled={status === "sending"} className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric disabled:opacity-60" type="submit">{status === "sending" ? "Submitting…" : "Join Talent Community"}</button></div>
      <p role="status" className={`text-sm md:col-span-2 ${status === "error" ? "text-red-700" : "text-ink-muted"}`}>{message}</p>
    </form>
  );
}
