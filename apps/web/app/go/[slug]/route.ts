import { NextResponse } from "next/server";
import { getBranchesPage } from "@/lib/branches";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!["open-university", "open-academy"].includes(slug)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { branches } = await getBranchesPage();
  const branch = branches.find((item) => item.shortName?.toLowerCase() === (slug === "open-university" ? "isou" : "isoa") || item.slug === slug);
  if (!branch || branch.destinationType !== "EXTERNAL" || branch.launchStatus !== "live" || !branch.externalUrl) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.redirect(branch.externalUrl, { status: 307, headers: { "cache-control": "no-store" } });
}
