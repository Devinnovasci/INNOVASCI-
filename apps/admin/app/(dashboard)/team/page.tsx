import { Link } from "@/app/link";
import { createServiceClient } from "@innovasci/db/service";
import { isAdminRole, requireAdmin, type AdminRole } from "@/lib/auth";
import { createAdmin, revokeAdminAccess, updateAdminRole } from "../../team-actions";
import { Field, Notice, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../ui";

export const metadata = { title: "Team & Access" };

type Account = {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole | null;
  mfaEnrolled: boolean;
  lastSignInAt: string | null;
  invitedAt: string | null;
  emailConfirmedAt: string | null;
};

const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  system_admin: "System Admin",
  content_admin: "Content Admin",
};

const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  super_admin: "Full CPMS access, publishing, approvals, role assignment and team management.",
  system_admin: "Operational access: analytics, audit, infrastructure health and read-only content review. Cannot edit content or publish.",
  content_admin: "Drafting and content operations: create and edit drafts, upload media and submit for review. Cannot publish, approve, manage relationships or read audit history.",
};

function roleLabel(role: AdminRole | null): string {
  return role ? ROLE_LABELS[role] : "No access";
}

function formatWhen(value: string | null): string {
  return value ? new Date(value).toLocaleString() : "Never";
}

function accountStatus(account: Account): string {
  if (account.role) return account.invitedAt && !account.lastSignInAt ? "Invited" : "Active";
  return account.emailConfirmedAt ? "No access" : "Unconfirmed";
}

export default async function TeamPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { profile } = await requireAdmin();

  if (profile.role !== "super_admin") {
    return (
      <div className="rounded-lg border border-line bg-white p-6">
        <h1 className="text-xl font-semibold text-ink">Team &amp; Access</h1>
        <p className="mt-2 text-sm text-ink-muted">Only a Super Admin can manage administrator accounts.</p>
      </div>
    );
  }

  let service: ReturnType<typeof createServiceClient> | null = null;
  let loadError = "";
  try {
    service = createServiceClient();
  } catch {
    loadError = "The server is missing SUPABASE_SERVICE_ROLE_KEY, so team management is unavailable.";
  }

  let accounts: Account[] = [];
  if (service) {
    const [usersResult, profilesResult] = await Promise.all([
      service.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      service.from("profiles").select("*").order("created_at", { ascending: true }),
    ]);

    if (usersResult.error) {
      loadError = usersResult.error.message;
    } else if (profilesResult.error) {
      loadError = profilesResult.error.message;
    } else {
      const profilesById = new Map((profilesResult.data ?? []).map((row) => [row.id, row]));
      accounts = (usersResult.data?.users ?? [])
        .filter((user) => user.app_metadata?.account_type !== "investor")
        .map((user) => {
          const row = profilesById.get(user.id);
          const role = row?.role && isAdminRole(row.role) ? row.role : null;
          return {
            id: user.id,
            email: user.email ?? "",
            fullName: row?.full_name ?? String(user.user_metadata?.full_name ?? ""),
            role,
            mfaEnrolled: Boolean(row?.mfa_enrolled),
            lastSignInAt: user.last_sign_in_at ?? null,
            invitedAt: user.invited_at ?? null,
            emailConfirmedAt: user.email_confirmed_at ?? null,
          };
        })
        .sort((a, b) => {
          const rank = (role: AdminRole | null) => (role === "super_admin" ? 0 : role === "system_admin" ? 1 : role === "content_admin" ? 2 : 3);
          return rank(a.role) - rank(b.role) || a.email.localeCompare(b.email);
        });
    }
  }

  const admins = accounts.filter((account) => account.role !== null);
  const counts = {
    super: admins.filter((account) => account.role === "super_admin").length,
    system: admins.filter((account) => account.role === "system_admin").length,
    content: admins.filter((account) => account.role === "content_admin").length,
    pending: accounts.filter((account) => account.role === null).length,
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-deep">CPMS administration</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink">Team &amp; Access</h1>
        <p className="mt-2 max-w-3xl text-sm text-ink-muted">
          Create or invite System Admins and Content Admins, assign roles and revoke access. All three roles use the
          same CPMS login; the role controls which navigation items and actions are available.
        </p>
      </div>

      <Notice error={params.error ?? loadError} ok={params.ok} />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Super Admins", value: counts.super },
          { label: "System Admins", value: counts.system },
          { label: "Content Admins", value: counts.content },
          { label: "No access", value: counts.pending },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-line bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{item.label}</p>
            <p className="mt-2 text-3xl font-semibold text-ink">{item.value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">Create with a temporary password</h2>
          <p className="mt-1 text-sm text-ink-muted">
            The account is created immediately. Share the temporary password through a secure channel and ask the
            administrator to enroll TOTP MFA on first sign-in.
          </p>
          <form action={createAdmin} className="mt-4 grid gap-4">
            <input type="hidden" name="mode" value="password" />
            <Field label="Full name">
              <input className={inputClass} name="full_name" required maxLength={200} />
            </Field>
            <Field label="Email">
              <input className={inputClass} name="email" type="email" required autoComplete="off" />
            </Field>
            <Field label="Role">
              <select className={inputClass} name="role" defaultValue="content_admin">
                <option value="content_admin">Content Admin</option>
                <option value="system_admin">System Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </Field>
            <Field label="Temporary password" hint="At least 12 characters. Do not reuse another account password.">
              <input className={inputClass} name="password" type="password" minLength={12} required autoComplete="new-password" />
            </Field>
            <button className={buttonClass} type="submit">Create administrator</button>
          </form>
        </div>

        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">Invite by email</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Supabase sends an invitation link. This requires working Auth email/SMTP configuration. The account has no
            admin access until the invited person accepts and the role is assigned.
          </p>
          <form action={createAdmin} className="mt-4 grid gap-4">
            <input type="hidden" name="mode" value="invite" />
            <Field label="Full name">
              <input className={inputClass} name="full_name" required maxLength={200} />
            </Field>
            <Field label="Email">
              <input className={inputClass} name="email" type="email" required autoComplete="off" />
            </Field>
            <Field label="Role">
              <select className={inputClass} name="role" defaultValue="content_admin">
                <option value="content_admin">Content Admin</option>
                <option value="system_admin">System Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </Field>
            <button className={buttonClass} type="submit">Send invitation</button>
          </form>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-semibold text-ink">Administrator accounts</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Accounts without a role cannot enter CPMS. Revoking access keeps the Supabase Auth account but removes
            every admin permission.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-line text-sm">
            <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-4 py-3">Administrator</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">MFA</th>
                <th className="px-4 py-3">Last sign-in</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {accounts.map((account) => {
                const isSelf = account.id === profile.id;
                return (
                  <tr key={account.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{account.fullName || account.email}</p>
                      <p className="text-xs text-ink-muted">{account.email}</p>
                      <p className="mt-1 font-mono text-[10px] text-ink-muted">{account.id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-ink">
                        {roleLabel(account.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{account.mfaEnrolled ? "Enrolled" : "Not enrolled"}</td>
                    <td className="px-4 py-3 text-ink-muted">{formatWhen(account.lastSignInAt)}</td>
                    <td className="px-4 py-3 text-ink-muted">{accountStatus(account)}</td>
                    <td className="px-4 py-3">
                      {isSelf ? (
                        <span className="text-xs text-ink-muted">Current account</span>
                      ) : (
                        <div className="flex flex-wrap items-start gap-2">
                          <form action={updateAdminRole} className="flex items-end gap-2">
                            <input type="hidden" name="id" value={account.id} />
                            <label className="block">
                              <span className={labelClass}>Role</span>
                              <select className={inputClass} name="role" defaultValue={account.role ?? ""}>
                                <option value="">No access</option>
                                <option value="content_admin">Content Admin</option>
                                <option value="system_admin">System Admin</option>
                                <option value="super_admin">Super Admin</option>
                              </select>
                            </label>
                            <button className={secondaryButtonClass} type="submit">Save</button>
                          </form>
                          {account.role ? (
                            <form action={revokeAdminAccess}>
                              <input type="hidden" name="id" value={account.id} />
                              <button className={secondaryButtonClass} type="submit">Revoke</button>
                            </form>
                          ) : null}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {accounts.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-sm text-ink-muted" colSpan={6}>
                    No administrator accounts found.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        {(["super_admin", "system_admin", "content_admin"] as const).map((role) => (
          <div key={role} className="rounded-lg border border-line bg-white p-5">
            <h2 className="font-semibold text-ink">{ROLE_LABELS[role]}</h2>
            <p className="mt-2 text-sm text-ink-muted">{ROLE_DESCRIPTIONS[role]}</p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-muted">Workspace entry points</p>
            <ul className="mt-2 space-y-1 text-sm">
              {role === "super_admin" ? (
                <>
                  <li><Link className="text-brand-deep hover:underline" href="/approvals">Approvals queue</Link></li>
                  <li><Link className="text-brand-deep hover:underline" href="/revisions">Revisions</Link></li>
                  <li><Link className="text-brand-deep hover:underline" href="/audit">Audit log</Link></li>
                  <li><Link className="text-brand-deep hover:underline" href="/team">Team &amp; Access</Link></li>
                </>
              ) : role === "system_admin" ? (
                <>
                  <li><Link className="text-brand-deep hover:underline" href="/analytics">Analytics</Link></li>
                  <li><Link className="text-brand-deep hover:underline" href="/audit">Audit log</Link></li>
                  <li><Link className="text-brand-deep hover:underline" href="/research">Research health</Link></li>
                  <li><Link className="text-brand-deep hover:underline" href="/benchmarks">Benchmark operations</Link></li>
                </>
              ) : (
                <>
                  <li><Link className="text-brand-deep hover:underline" href="/home">Home drafts</Link></li>
                  <li><Link className="text-brand-deep hover:underline" href="/about">About drafts</Link></li>
                  <li><Link className="text-brand-deep hover:underline" href="/platforms">Platform drafts</Link></li>
                  <li><Link className="text-brand-deep hover:underline" href="/media">Media library</Link></li>
                </>
              )}
            </ul>
          </div>
        ))}
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">How the three roles work</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full divide-y divide-line text-sm">
            <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-3 py-2">Capability</th>
                <th className="px-3 py-2">Super Admin</th>
                <th className="px-3 py-2">System Admin</th>
                <th className="px-3 py-2">Content Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[
                ["Create and edit content drafts", "Yes", "No", "Yes"],
                ["Upload media and documents", "Yes", "No", "Yes"],
                ["Publish and approve", "Yes", "No", "No"],
                ["Manage categories, routing and visibility", "Yes", "No", "No"],
                ["Manage relationships", "Yes", "No", "No"],
                ["Analytics and audit", "Yes", "Yes", "No"],
                ["Create and manage administrators", "Yes", "No", "No"],
              ].map(([capability, superAdmin, systemAdmin, contentAdmin]) => (
                <tr key={capability}>
                  <td className="px-3 py-2 font-medium text-ink">{capability}</td>
                  <td className="px-3 py-2 text-ink-muted">{superAdmin}</td>
                  <td className="px-3 py-2 text-ink-muted">{systemAdmin}</td>
                  <td className="px-3 py-2 text-ink-muted">{contentAdmin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-ink-muted">
          A Super Admin can perform every role&apos;s work without creating another account. System Admin and Content
          Admin accounts are for delegation, separation of duties and audit attribution. They sign in at the same
          <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">/login</code>
          URL; the role changes the navigation and the server-side guards.
        </p>
      </section>
    </div>
  );
}
