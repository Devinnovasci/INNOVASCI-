"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = { href: string; label: string };

/**
 * `useLinkStatus` reports whether this link's navigation is in flight, which is
 * the only honest way to show per-link progress during a server render.
 */
function PendingDot() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      data-pending={pending ? "true" : "false"}
      className="h-1 w-1 rounded-full bg-brand-cyan opacity-0 transition-opacity data-[pending=true]:opacity-100"
    />
  );
}

export function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname() ?? "";
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <ul className="flex min-w-max items-center gap-0.5">
      {links.map((link) => {
        const active = isActive(link.href);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              prefetch={false}
              aria-current={active ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-white text-brand-navy shadow-xs"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              {link.label}
              <PendingDot />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
