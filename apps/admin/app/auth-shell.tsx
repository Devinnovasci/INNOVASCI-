import Image from "next/image";
import type { ReactNode } from "react";
import { ADMIN_BASE_PATH } from "@/lib/base-path";

const guarantees = [
  ["Password plus authenticator", "Every administrator account signs in with a password and a six-digit TOTP code."],
  ["Rate limited", "Repeated attempts are throttled per account and per network before verification runs."],
  ["Least privilege", "Roles are enforced by database policies, not by the interface."],
];

/**
 * Shared frame for `/login` and `/mfa`: one brand panel, one focused column.
 * Both steps of sign-in look like the same product.
 */
export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden bg-brand-navy text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-brand-cyan/15 blur-3xl"
        />
        <div className="relative">
          <Image
            src={`${ADMIN_BASE_PATH}/brand/innovasci-logo-on-dark.svg`}
            alt="INNOVASCI"
            width={220}
            height={44}
            priority
            unoptimized
            className="h-9 w-auto"
          />
          <p className="mt-10 max-w-sm type-lead text-white/80">
            Custom Platform Management System for InnovaSci scientific platforms, pipelines,
            research and publications.
          </p>
        </div>
        <dl className="relative mt-12 space-y-5 border-t border-white/15 pt-8">
          {guarantees.map(([term, detail]) => (
            <div key={term}>
              <dt className="type-label text-brand-cyan">{term}</dt>
              <dd className="mt-1 max-w-sm text-sm leading-relaxed text-white/75">{detail}</dd>
            </div>
          ))}
        </dl>
        <p className="relative mt-10 text-xs text-white/70">
          Private administration. This system is monitored and access is logged.
        </p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-[26rem]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Image
              src={`${ADMIN_BASE_PATH}/brand/innovasci-icon.svg`}
              alt=""
              width={36}
              height={36}
              priority
              unoptimized
              className="h-9 w-9"
            />
            <span className="type-label text-brand-deep">INNOVASCI CPMS</span>
          </div>

          <p className="type-eyebrow">{eyebrow}</p>
          <h1 className="mt-2 type-h1 text-3xl">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>

          <div className="mt-8">{children}</div>
          {footer ? <div className="mt-8 border-t border-line pt-5 text-xs text-ink-subtle">{footer}</div> : null}
        </div>
      </main>
    </div>
  );
}
