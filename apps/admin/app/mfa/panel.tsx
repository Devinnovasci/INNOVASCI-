"use client";

import { useActionState } from "react";
import { beginMfaEnrollment, verifyMfa, type MfaEnrollmentState, type MfaVerifyState } from "../actions";
import { buttonClass, inputClass, labelClass } from "../ui";

export function MfaPanel({ factorId }: { factorId?: string }) {
  const [enrollment, enroll, enrolling] = useActionState<MfaEnrollmentState, FormData>(beginMfaEnrollment, {});
  const [verification, verify, verifying] = useActionState<MfaVerifyState, FormData>(verifyMfa, {});
  const activeFactor = factorId ?? enrollment.factorId;

  if (!activeFactor) {
    return (
      <form action={enroll} className="space-y-4">
        {enrollment.error ? (
          <p className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {enrollment.error}
          </p>
        ) : null}
        <p className="text-sm text-ink-muted">
          Add this account to Google Authenticator, 1Password, Authy or another TOTP app.
        </p>
        <button className={buttonClass} type="submit" disabled={enrolling}>
          {enrolling ? "Preparing…" : "Set up authenticator"}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      {enrollment.qr ? (
        <div className="rounded-lg border border-line bg-muted p-4 text-center">
          {/* Supabase returns a data URI for the TOTP QR code. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={enrollment.qr} alt="Authenticator QR code" className="mx-auto h-44 w-44" />
          <p className="mt-3 text-xs text-ink-muted">Manual setup key</p>
          <code className="mt-1 block break-all text-xs text-ink">{enrollment.secret}</code>
        </div>
      ) : null}

      <form action={verify} className="space-y-4">
        <input type="hidden" name="factor_id" value={activeFactor} />
        <label className="block">
          <span className={labelClass}>6-digit code</span>
          <input
            className={inputClass}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
          />
        </label>
        {verification.error ? (
          <p className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {verification.error}
          </p>
        ) : null}
        <button className={buttonClass} type="submit" disabled={verifying}>
          {verifying ? "Verifying…" : "Verify and continue"}
        </button>
      </form>
    </div>
  );
}
