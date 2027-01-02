"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { signIn } from "../actions";
import { PasswordField } from "../password-field";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary w-full" disabled={pending} aria-live="polite">
      {pending ? (
        <>
          <span className="spinner" aria-hidden="true" />
          Signing in…
        </>
      ) : (
        "Sign in"
      )}
    </button>
  );
}

export function LoginForm({ error, defaultEmail = "" }: { error?: string; defaultEmail?: string }) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });

  const emailError =
    touched.email && email.trim() !== "" && !EMAIL.test(email.trim())
      ? "Use the full address, for example name@innovasci.com."
      : touched.email && email.trim() === ""
        ? "Enter your administrator email address."
        : undefined;
  const passwordError =
    touched.password && password === "" ? "Enter your password." : undefined;

  return (
    <form action={signIn} data-pending-managed="true" className="space-y-5">
      {error ? (
        <div className="alert alert-error" role="alert">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="mt-0.5 h-4 w-4 shrink-0">
            <path d="M10 2.2a7.8 7.8 0 1 0 0 15.6 7.8 7.8 0 0 0 0-15.6Zm0 3.2a.9.9 0 0 1 .9.9v4.2a.9.9 0 1 1-1.8 0V6.3a.9.9 0 0 1 .9-.9Zm0 9.5a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z" />
          </svg>
          <span>{error}</span>
        </div>
      ) : null}

      <div className="field">
        <label htmlFor="login-email" className="type-label">
          Email
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          autoFocus
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "login-email-error" : undefined}
          className="field-control mt-1.5"
          placeholder="you@innovasci.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={() => setTouched((current) => ({ ...current, email: true }))}
        />
        {emailError ? (
          <p id="login-email-error" className="field-error">
            <span aria-hidden="true">●</span>
            {emailError}
          </p>
        ) : null}
      </div>

      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
        error={passwordError}
        onValueChange={setPassword}
        onBlur={() => setTouched((current) => ({ ...current, password: true }))}
      />

      <SubmitButton />

      <p className="text-xs leading-relaxed text-ink-subtle">
        The next step asks for the six-digit code from your authenticator app. Sessions are
        signed, http-only and checked on the server for every request.
      </p>
    </form>
  );
}
