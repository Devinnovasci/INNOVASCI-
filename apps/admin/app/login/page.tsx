import { redirect } from "next/navigation";
import { signIn, signOut } from "../actions";
import { Notice, buttonClass, inputClass, labelClass } from "../ui";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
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
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-line bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-deep">InnovaSci</p>
        <h1 className="mt-2 text-2xl font-semibold text-ink">Custom Platform Management System</h1>
        <p className="mt-2 text-sm text-ink-muted">Private administration. No public access.</p>
        <div className="mt-6 space-y-4">
          <Notice error={error} />
          {user ? (
            <form action={signOut}>
              <button className="text-sm font-semibold text-brand-deep" type="submit">
                Sign out of this account
              </button>
            </form>
          ) : null}
          <form action={signIn} className="space-y-4">
            <label className="block">
              <span className={labelClass}>Email</span>
              <input className={inputClass} name="email" type="email" autoComplete="email" required />
            </label>
            <label className="block">
              <span className={labelClass}>Password</span>
              <input
                className={inputClass}
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            <button className={`${buttonClass} w-full`} type="submit">
              Sign in
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
