import type { ReactNode } from "react";

export const inputClass =
  "mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink disabled:bg-muted disabled:text-ink-muted";
export const labelClass = "block text-xs font-semibold uppercase tracking-wide text-ink-muted";
export const buttonClass =
  "rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric disabled:opacity-50";
export const secondaryButtonClass =
  "rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:border-brand-deep";

export function Notice({ error, ok, warn }: { error?: string; ok?: string; warn?: string }) {
  if (!error && !ok && !warn) return null;
  const tone = error
    ? "border-red-300 bg-red-50 text-red-800"
    : warn
      ? "border-amber-300 bg-amber-50 text-amber-900"
      : "border-emerald-300 bg-emerald-50 text-emerald-800";
  return (
    <p role={error ? "alert" : "status"} className={`rounded-md border px-4 py-3 text-sm ${tone}`}>
      {error ?? warn ?? ok}
    </p>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "published"
      ? "bg-emerald-100 text-emerald-800"
      : status === "approved"
        ? "bg-blue-100 text-blue-800"
        : status === "in_review"
          ? "bg-amber-100 text-amber-800"
          : status === "archived"
            ? "bg-slate-200 text-slate-700"
            : "bg-slate-100 text-slate-700";
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{status}</span>;
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-ink-muted">{hint}</span> : null}
    </label>
  );
}
