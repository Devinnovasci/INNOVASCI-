import { redirect } from "next/navigation";
import { requireAdminBase } from "@/lib/auth";
import { MfaPanel } from "./panel";

export const metadata = { title: "Two-factor authentication" };

export default async function MfaPage() {
  const { supabase } = await requireAdminBase();
  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel === "aal2") redirect("/");

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verified = (factors?.all ?? []).find((factor) => factor.status === "verified");

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-line bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-deep">InnovaSci</p>
        <h1 className="mt-2 text-2xl font-semibold text-ink">Two-factor authentication</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Every CPMS account must use an authenticator app. This is required for Super Admin, System Admin and Content Admin.
        </p>
        <div className="mt-6">
          <MfaPanel factorId={verified?.id} />
        </div>
      </div>
    </main>
  );
}
