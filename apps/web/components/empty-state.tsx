import Link from "next/link";

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="surface-card bg-surface-muted px-6 py-12 text-center">
      <p className="type-subheading text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-measure-narrow text-sm leading-relaxed text-ink-muted">{message}</p>
      {action ? (
        <Link
          href={action.href}
          className="btn btn-primary mt-6"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
