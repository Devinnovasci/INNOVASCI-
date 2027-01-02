"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { beginMfaEnrollment, verifyMfa, type MfaEnrollmentState, type MfaVerifyState } from "../actions";
import { OtpField } from "./otp-field";

/** Supabase TOTP codes are valid for 30 seconds. */
const TOTP_PERIOD = 30;

function useTotpWindow(): number {
  const remainingFrom = () => TOTP_PERIOD - (Math.floor(Date.now() / 1000) % TOTP_PERIOD);
  const [remaining, setRemaining] = useState(remainingFrom);

  useEffect(() => {
    const timer = setInterval(() => setRemaining(remainingFrom()), 1000);
    return () => clearInterval(timer);
  }, []);

  return remaining;
}

function Alert({ tone, children }: { tone: "error" | "info" | "success"; children: React.ReactNode }) {
  return (
    <div className={`alert alert-${tone}`} role={tone === "error" ? "alert" : "status"}>
      <span>{children}</span>
    </div>
  );
}

export function MfaPanel({ factorId }: { factorId?: string }) {
  const [enrollment, enroll, enrolling] = useActionState<MfaEnrollmentState, FormData>(beginMfaEnrollment, {});
  const [verification, verify, verifying] = useActionState<MfaVerifyState, FormData>(verifyMfa, {});
  const activeFactor = factorId ?? enrollment.factorId;

  const formRef = useRef<HTMLFormElement>(null);
  const [code, setCode] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const lastSubmitted = useRef("");
  const remaining = useTotpWindow();
  const complete = /^\d{6}$/.test(code);

  const submit = useCallback(() => {
    setSubmitted(true);
    formRef.current?.requestSubmit();
  }, []);

  // A complete code submits itself; the button stays as a fallback and for
  // assistive technology that prefers an explicit action.
  useEffect(() => {
    if (!complete || verifying || !activeFactor) return;
    if (lastSubmitted.current === code) return;
    lastSubmitted.current = code;
    submit();
  }, [activeFactor, code, complete, submit, verifying]);

  // A rejected code is cleared so the next attempt starts clean.
  useEffect(() => {
    if (!submitted || verifying || !verification.error) return;
    setCode("");
    lastSubmitted.current = "";
  }, [submitted, verification.error, verifying]);

  if (!activeFactor) {
    return (
      <form action={enroll} className="space-y-5" data-pending-managed="true">
        {enrollment.error ? <Alert tone="error">{enrollment.error}</Alert> : null}
        <div className="rounded-lg border border-line bg-surface-muted p-4">
          <p className="text-sm leading-relaxed text-ink-muted">
            Add this account to Google Authenticator, Microsoft Authenticator, 1Password, Authy
            or any other TOTP app. You will be asked for a code at every sign-in.
          </p>
          <ol className="mt-3 space-y-1.5 text-sm text-ink-muted">
            <li>1. Press “Set up authenticator”.</li>
            <li>2. Scan the QR code, or type the setup key by hand.</li>
            <li>3. Enter the six-digit code your app shows.</li>
          </ol>
        </div>
        <button type="submit" className="btn btn-primary w-full" disabled={enrolling}>
          {enrolling ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Preparing…
            </>
          ) : (
            "Set up authenticator"
          )}
        </button>
      </form>
    );
  }

  const error = verification.error ?? "";
  const expired = /expire/i.test(error);
  const throttled = /too many/i.test(error);

  return (
    <div className="space-y-6">
      {enrollment.qr ? (
        <div className="rounded-lg border border-line bg-surface-muted p-5 text-center">
          {/* Supabase returns the TOTP QR code as a data URI. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={enrollment.qr} alt="QR code to add this account to your authenticator app" className="mx-auto h-44 w-44" />
          <p className="mt-4 type-label">Manual setup key</p>
          <code className="mt-1 block break-all font-mono text-sm text-ink">{enrollment.secret}</code>
          <p className="mt-2 text-xs text-ink-subtle">Keep this key private. Anyone with it can generate codes.</p>
        </div>
      ) : null}

      <form
        ref={formRef}
        action={verify}
        data-pending-managed="true"
        aria-busy={verifying}
        onSubmit={() => setSubmitted(true)}
      >
        <input type="hidden" name="factor_id" value={activeFactor} />
        <input type="hidden" name="code" value={code.replace(/\s/g, "")} readOnly />

        <fieldset disabled={verifying} className="space-y-4">
          <legend className="type-label mb-2">Six-digit code</legend>

          <OtpField
            value={code}
            onChange={setCode}
            disabled={verifying}
            invalid={Boolean(error)}
            describedBy={error ? "mfa-error" : "mfa-hint"}
          />

          <noscript>
            <label className="field mt-4">
              <span className="type-label">Code from your authenticator app</span>
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                className="field-control mt-1.5"
              />
            </label>
          </noscript>

          <div className="flex items-center justify-between gap-3">
            <p id="mfa-hint" className="text-xs text-ink-subtle">
              The code submits automatically once all six digits are entered.
            </p>
            <p className="hidden text-xs tabular-nums text-ink-subtle sm:block" aria-hidden="true">
              Refreshes in {remaining}s
            </p>
          </div>

          <div aria-live="polite" className="min-h-[1.25rem]">
            {verifying ? (
              <p className="flex items-center gap-2 text-sm text-ink-muted">
                <span className="spinner" aria-hidden="true" />
                Checking the code…
              </p>
            ) : null}
          </div>

          {error ? (
            <div id="mfa-error">
              <Alert tone="error">
                {expired
                  ? "That code has expired. Enter the code your authenticator shows now."
                  : throttled
                    ? error
                    : `${error} Check that your device clock is accurate, then enter the current code.`}
              </Alert>
            </div>
          ) : null}

          <button type="submit" className="btn btn-primary w-full" disabled={verifying || !complete}>
            {verifying ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Verifying…
              </>
            ) : (
              "Verify and continue"
            )}
          </button>
        </fieldset>
      </form>

      <div className="rounded-md border border-line-subtle bg-surface p-4">
        <p className="text-xs leading-relaxed text-ink-subtle">
          Codes are single use. InnovaSci never asks for a code by email or phone, and a code
          cannot be reused after it has been accepted.
        </p>
      </div>
    </div>
  );
}
