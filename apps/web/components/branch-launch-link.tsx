"use client";

import Link from "next/link";
import type { BranchItem } from "@/lib/branches";

type LaunchLinkProps = Pick<
  BranchItem,
  "id" | "name" | "destinationType" | "internalRoute" | "externalUrl" | "launchBehavior" | "ctaLabel"
> & {
  className?: string;
  showIcon?: boolean;
};

function track(branchId: string, event: "click" | "external_redirect") {
  if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") return;
  const body = new Blob([JSON.stringify({ branchId, event })], { type: "application/json" });
  navigator.sendBeacon("/api/track-branch", body);
}

export function BranchLaunchLink({
  id,
  name,
  destinationType,
  internalRoute,
  externalUrl,
  launchBehavior,
  ctaLabel,
  className,
  showIcon = true,
}: LaunchLinkProps) {
  const external = destinationType === "EXTERNAL";
  const label = ctaLabel?.trim() || `${external ? "Open" : "Explore"} ${name}`;
  const icon = external ? "↗" : "→";
  const classes =
    className ??
    "inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-brand-deep hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric";

  const content = (
    <>
      {label}
      {showIcon ? <span aria-hidden="true">{icon}</span> : null}
      {external && launchBehavior === "new_tab" ? (
        <span className="sr-only"> (opens in a new tab)</span>
      ) : null}
    </>
  );

  if (external) {
    if (!externalUrl) return null;
    return (
      <a
        href={externalUrl}
        target={launchBehavior === "new_tab" ? "_blank" : undefined}
        rel="noopener noreferrer"
        aria-label={`${label} — ${name} (external${launchBehavior === "new_tab" ? ", opens in a new tab" : ""})`}
        className={classes}
        onClick={() => track(id, "external_redirect")}
      >
        {content}
      </a>
    );
  }

  if (!internalRoute) return null;
  return (
    <Link
      href={internalRoute}
      aria-label={`${label} — ${name}`}
      className={classes}
      onClick={() => track(id, "click")}
    >
      {content}
    </Link>
  );
}
