import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LOGIN_EMAIL_COOKIE } from "@/lib/login-cookie";
import { createServerSupabase } from "@/lib/supabase/server";
import { signOut } from "../actions";
import { AuthShell } from "../auth-shell";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const rememberedEmail = (await cookies()).get(LOGIN_EMAIL_COOKIE)?.value ?? "";
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user && params.error !== "not_admin") redirect("/");

  const error =
    params.error === "not_admin"
      ? "That account is not an InnovaSci administrator."
      : params.error;

  return (
    <AuthShell
      eyebrow="InnovaSci CPMS"
      title="Sign in"
      description="Administration for scientific platforms, pipelines, research, media and company content."
      footer={
        <>
          <p>
            Access is limited to InnovaSci Super Admin, System Admin and Content Admin
            accounts. Contact the Super Admin if you need an account.
          </p>
          {user ? (
            <form action={signOut} className="mt-3">
              <button type="submit" className="btn btn-ghost btn-sm px-0">
                Sign out of {user.email ?? "this account"}
              </button>
            </form>
          ) : null}
        </>
      }
    >
      <LoginForm error={error} defaultEmail={rememberedEmail} />
    </AuthShell>
  );
}
