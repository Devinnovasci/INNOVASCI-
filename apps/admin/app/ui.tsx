import type { ReactNode } from "react";

/**
 * Class contracts reused by every CPMS form.
 *
 * They wrap the shared primitives in `@innovasci/ui/typography.css`, so a change
 * to control height, radius or focus ring lands on all admin forms at once.
 */
export const inputClass = "field-control mt-1.5";
export const labelClass = "type-label";
export const buttonClass = "btn btn-primary";
export const secondaryButtonClass = "btn btn-secondary";

const tones = {
  error: "alert-error",
  warning: "alert-warning",
  success: "alert-success",
  info: "alert-info",
} as const;

export function Notice({ error, ok, warn }: { error?: string; ok?: string; warn?: string }) {
  if (!error && !ok && !warn) return null;
  const tone = tones[error ? "error" : warn ? "warning" : "success"];
  return (
    <p role={error ? "alert" : "status"} className={`alert ${tone}`}>
      {error ?? warn ?? ok}
    </p>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "published"
      ? "border-success-border bg-success-surface text-success"
      : status === "approved"
        ? "border-info-border bg-info-surface text-accent"
        : status === "in_review"
          ? "border-warning-border bg-warning-surface text-warning"
          : status === "archived"
            ? "border-line-strong bg-sunken text-ink-muted"
            : "border-line bg-muted text-ink-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-2xs font-semibold uppercase tracking-wide ${tone}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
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
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

/** Page title block used at the top of each admin section. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-line-subtle pb-5">
      <div className="max-w-2xl">
        <h1 className="type-h2">{title}</h1>
        {description ? <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
