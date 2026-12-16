"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { TableInsert } from "@innovasci/db";
import type { Json } from "@innovasci/db/types";
import { createServiceClient } from "@innovasci/db/service";
import { isAdminRole, requireAdmin, type AdminRole } from "@/lib/auth";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type ServiceClient = ReturnType<typeof createServiceClient>;

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function fail(message: string): never {
  redirect(`/team?error=${encodeURIComponent(message)}`);
}

function done(message: string): never {
  redirect(`/team?ok=${encodeURIComponent(message)}`);
}

function refresh() {
  revalidatePath("/team");
  revalidatePath("/");
}

async function adminOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  if (!host) return "http://localhost:3001";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${protocol}://${host}`;
}

async function recordAudit(
  service: ServiceClient,
  actor: string,
  actorRole: AdminRole,
  action: string,
  targetId: string,
  diff: Json,
) {
  await service.from("audit_log").insert({
    actor,
    actor_role: actorRole,
    action,
    table_name: "profiles",
    row_id: targetId,
    diff,
  });
}

async function changeRole(
  service: ServiceClient,
  actorId: string,
  actorRole: AdminRole,
  targetId: string,
  nextRole: AdminRole | null,
): Promise<string | null> {
  if (targetId === actorId && nextRole !== "super_admin") {
    return "You cannot remove your own Super Admin access";
  }

  const target = await service.from("profiles").select("id, role").eq("id", targetId).maybeSingle();
  if (target.error) return target.error.message;
  if (!target.data) return "That administrator account no longer exists";

  if (target.data.role === "super_admin" && nextRole !== "super_admin") {
    const count = await service
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin");
    if ((count.count ?? 0) <= 1) return "At least one Super Admin must remain";
  }

  const updated = await service.from("profiles").update({ role: nextRole }).eq("id", targetId);
  if (updated.error) return updated.error.message;

  await recordAudit(service, actorId, actorRole, nextRole ? "admin_role_changed" : "admin_access_revoked", targetId, {
    from: target.data.role,
    to: nextRole,
  });

  return null;
}

export async function createAdmin(form: FormData) {
  const { user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may create administrator accounts");

  const fullName = text(form, "full_name").slice(0, 200);
  const email = text(form, "email").toLowerCase().slice(0, 320);
  const role = text(form, "role");
  const mode = text(form, "mode") === "invite" ? "invite" : "password";

  if (!fullName) fail("A full name is required");
  if (!EMAIL.test(email)) fail("A valid email is required");
  if (!isAdminRole(role)) fail("Choose a valid administrator role");

  const service = createServiceClient();
  let authUserId: string;

  if (mode === "invite") {
    const redirectTo = `${await adminOrigin()}/login`;
    const invited = await service.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
      redirectTo,
    });
    if (invited.error || !invited.data.user) {
      fail(invited.error?.message ?? "The invitation could not be sent. Check Supabase Auth email/SMTP settings.");
    }
    authUserId = invited.data.user.id;
  } else {
    const password = text(form, "password");
    if (password.length < 12) fail("Use a temporary password of at least 12 characters");

    const created = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (created.error || !created.data.user) {
      fail(created.error?.message ?? "The administrator account could not be created");
    }
    authUserId = created.data.user.id;
  }

  const profileRow: TableInsert<"profiles"> = {
    id: authUserId,
    full_name: fullName,
    role,
  };
  const profileResult = await service.from("profiles").upsert(profileRow, { onConflict: "id" });
  if (profileResult.error) {
    fail(`The account was created, but the role could not be assigned: ${profileResult.error.message}`);
  }

  await recordAudit(service, user.id, profile.role, "admin_user_created", authUserId, {
    email,
    role,
    mode,
  });

  refresh();
  done(`${fullName} was created as ${role.replaceAll("_", " ")}`);
}

export async function updateAdminRole(form: FormData) {
  const { user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may change administrator roles");

  const targetId = text(form, "id");
  const requestedRole = text(form, "role");
  if (!UUID.test(targetId)) fail("Invalid administrator account");

  const nextRole: AdminRole | null = requestedRole === "" ? null : (requestedRole as AdminRole);
  if (nextRole !== null && !isAdminRole(nextRole)) fail("Choose a valid administrator role");

  const service = createServiceClient();
  const error = await changeRole(service, user.id, profile.role, targetId, nextRole);
  if (error) fail(error);

  refresh();
  done(nextRole ? `Role updated to ${nextRole.replaceAll("_", " ")}` : "Administrator access revoked");
}

export async function revokeAdminAccess(form: FormData) {
  const { user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin may revoke administrator access");

  const targetId = text(form, "id");
  if (!UUID.test(targetId)) fail("Invalid administrator account");

  const service = createServiceClient();
  const error = await changeRole(service, user.id, profile.role, targetId, null);
  if (error) fail(error);

  refresh();
  done("Administrator access revoked");
}
