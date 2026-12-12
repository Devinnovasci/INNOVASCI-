"use client";

import Link from "next/link";
import type { ReactNode } from "react";

function track(branchId: string, event: "click" | "external_redirect") {
  if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") return;
  const body = new Blob([JSON.stringify({ branchId, event })], { type: "application/json" });
  navigator.sendBeacon("/api/track-branch", body);
}

export function BranchTrackedLink({
  id,
  href,
  external,
  newTab = false,
  className,
  children,
}: {
  id: string;
  href: string;
  external: boolean;
  newTab?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const onClick = () => track(id, external ? "external_redirect" : "click");

  if (external) {
    return (
      <a
        href={href}
        target={newTab ? "_blank" : undefined}
        rel="noopener noreferrer"
        className={className}
        onClick={onClick}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
