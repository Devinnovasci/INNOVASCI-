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
    <div className="rounded-lg border border-line bg-muted px-6 py-12 text-center">
      <p className="text-lg font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-measure text-sm text-ink-muted">{message}</p>
      {action ? (
        <Link
          href={action.href}
          className="mt-5 inline-flex rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric focus-visible:ring-offset-2"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
