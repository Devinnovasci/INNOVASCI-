import { redirect } from "next/navigation";
import { requireAdminBase } from "@/lib/auth";
import { AuthShell } from "../auth-shell";
import { MfaPanel } from "./panel";

export const metadata = { title: "Two-factor authentication" };

export default async function MfaPage() {
  const { supabase, user } = await requireAdminBase();
  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel === "aal2") redirect("/");

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verified = (factors?.all ?? []).find((factor) => factor.status === "verified");

  return (
    <AuthShell
      eyebrow="Step 2 of 2"
      title={verified ? "Confirm it is you" : "Set up two-factor authentication"}
      description={
        verified
          ? "Enter the six-digit code from your authenticator app to finish signing in."
          : "Every CPMS account uses an authenticator app: Super Admin, System Admin and Content Admin alike."
      }
      footer={
        <p>
          Signed in as {user.email ?? "an administrator"}. If you lose access to your
          authenticator, another Super Admin must restore your access.
        </p>
      }
    >
      <MfaPanel factorId={verified?.id} />
    </AuthShell>
  );
}
