import Image from "next/image";
import { FormPending } from "@innovasci/ui/client/form-pending";
import { PrefetchOnIntent } from "@innovasci/ui/client/prefetch-on-intent";
import { RouteProgress } from "@innovasci/ui/client/route-progress";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_BASE_PATH } from "@/lib/base-path";
import { signOut } from "../actions";
import { NavLinks } from "./nav-links";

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
  const roleName = profile.role.replaceAll("_", " ");

  return (
    <div className="min-h-screen bg-muted">
      <RouteProgress />
      <FormPending />
      <PrefetchOnIntent />

      <header className="sticky top-0 z-40 border-b border-brand-navy/40 bg-brand-navy text-white">
        <div className="mx-auto flex max-w-[92rem] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Image
              src={`${ADMIN_BASE_PATH}/brand/innovasci-icon-on-dark.svg`}
              alt=""
              width={32}
              height={32}
              unoptimized
              className="h-8 w-8"
            />
            <div className="leading-tight">
              <p className="type-label text-brand-cyan">InnovaSci CPMS</p>
              <p className="text-sm font-medium text-white/85">Content management</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-2xs font-semibold uppercase tracking-wider text-white/90">
              {roleName}
            </span>
            <span className="hidden text-xs text-white/60 md:inline">{user.email}</span>
            <form action={signOut}>
              <button
                type="submit"
                className="btn btn-sm border border-white/25 bg-transparent text-white hover:bg-white/10"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-white/10">
          <nav aria-label="CPMS" className="mx-auto max-w-[92rem] overflow-x-auto px-4 sm:px-6 lg:px-8">
            <div className="py-1.5">
              <NavLinks links={visible} />
            </div>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[92rem] px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
