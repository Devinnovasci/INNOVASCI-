"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = { href: string; label: string };

function Pending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-brand-cyan transition-opacity ${pending ? "opacity-100" : "opacity-0"}`}
    />
  );
}

export function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname() ?? "";
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <ul className="flex gap-1">
      {links.map((link) => {
        const active = isActive(link.href);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              prefetch={false}
              aria-current={active ? "page" : undefined}
              className={`inline-flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                active ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              {link.label}
              <Pending />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
