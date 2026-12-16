import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { signOut } from "../actions";

const links = [
  { href: "/", label: "Overview" },
  { href: "/home", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/platforms", label: "Platform registry" },
  { href: "/pipelines", label: "Pipelines" },
  { href: "/branches", label: "Branches" },
  { href: "/benchmarks", label: "Benchmarks" },
  { href: "/collaborations", label: "Collaborations" },
  { href: "/investors", label: "Investors" },
  { href: "/careers", label: "Careers" },
  { href: "/contact", label: "Contact" },
  { href: "/research", label: "Research" },
  { href: "/categories", label: "Categories" },
  { href: "/media", label: "Media" },
  { href: "/media-insights", label: "Media & Insights" },
  { href: "/relationships", label: "Relationships" },
  { href: "/approvals", label: "Approvals" },
  { href: "/revisions", label: "Revisions" },
  { href: "/analytics", label: "Analytics" },
  { href: "/audit", label: "Audit" },
  { href: "/team", label: "Team & Access" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, user } = await requireAdmin();
  const visible = links.filter((link) => {
    if (link.href === "/team") return profile.role === "super_admin";
    if (link.href === "/audit") return profile.role !== "content_admin";
    if (link.href === "/relationships") return profile.role !== "content_admin";
    return true;
  });

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-brand-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-cyan">InnovaSci CPMS</p>
            <p className="text-sm text-white/80">Platforms content management</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
              {profile.role.replace("_", " ")}
            </span>
            <span className="hidden text-white/80 sm:inline">{user.email}</span>
            <form action={signOut}>
              <button className="rounded-md border border-white/30 px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/10">
                Sign out
              </button>
            </form>
          </div>
        </div>
        <nav aria-label="CPMS" className="mx-auto max-w-7xl overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8">
          <ul className="flex gap-1">
            {visible.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex rounded-md px-3 py-2 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
