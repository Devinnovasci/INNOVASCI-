# InnovaSci — Netlify Environment Variables

**Purpose:** List the environment variable names and scopes required for a Netlify test deployment.  
**Secret values are intentionally omitted.** Set values through the Netlify UI or the Supabase dashboard, never in this document or in a committed `.env` file.

---

## 1. Rules

1. `NEXT_PUBLIC_*` values are embedded in the client bundle at **build time**. Changing one requires a new Netlify build.
2. Server-only values are read by Netlify Functions at runtime. They must never be prefixed with `NEXT_PUBLIC_`.
3. `SUPABASE_SERVICE_ROLE_KEY` must never appear in a client component, a `NEXT_PUBLIC_*` variable, or client output.
4. Use separate values for the Netlify test environment and Vercel production.
5. Do not commit real values to `netlify.toml`, `.env.example`, or any tracked file.
6. The public and admin Netlify sites are separate apps. Their `NEXT_PUBLIC_SITE_URL` values have different meanings; see the table notes.

---

## 2. Public site: `apps/web`

### 2.1 Required public variables

These are safe to expose in the browser bundle. They are still environment-specific.

| Variable | Build / runtime | Required | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Build + runtime | Yes | Supabase project URL used by public reads and browser clients |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Build + runtime | Yes | RLS-bound anon key |
| `NEXT_PUBLIC_SITE_URL` | Build + runtime | Yes | Canonical site origin for metadata, sitemap, RSS, emails, and data-room redirects. Set to the Netlify test URL, not Vercel production. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Build + runtime | Conditional | Cloudflare Turnstile site key. If the server secret is set, this must also be set or forms will fail verification. |

### 2.2 Required server-only variables

| Variable | Build / runtime | Required | Purpose |
|---|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Runtime | Yes for write-enabled forms | Privileged Supabase client used by public route handlers. Omit for a read-only smoke test; forms will fail closed. |
| `REVALIDATE_SECRET` | Runtime | Yes | Shared secret for `POST /api/revalidate` |
| `TRACK_VIEW_SALT` | Runtime | Yes | Salt for privacy-safe view and branch tracking hashes |
| `SUBMISSION_SALT` | Runtime | Yes | Salt for submission, rate-limit, and data-room IP hashes |
| `TURNSTILE_SECRET_KEY` | Runtime | Conditional | Cloudflare Turnstile server secret. The code also accepts the legacy name `TURNSTILE_SECRET`. |
| `TURNSTILE_SECRET` | Runtime | Conditional | Legacy alias accepted by the code. Prefer `TURNSTILE_SECRET_KEY` for new deployments. |
| `SCAN_UPLOAD_URL` | Runtime | Conditional | File-scanning service endpoint used by public upload routes |
| `SCAN_UPLOAD_TOKEN` | Runtime | Conditional | Bearer token for the file-scanning service |
| `RESEND_API_KEY` | Runtime | Conditional | Resend API key for public form emails |
| `RESEND_FROM` | Runtime | Conditional | From address for public form emails |

### 2.3 Optional or feature-specific variables

| Variable | Build / runtime | Required | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Build + runtime | Conditional | Only needed when Turnstile is enabled |
| `SUBMISSION_SALT` | Runtime | Recommended | Use a unique value per environment |
| `TRACK_VIEW_SALT` | Runtime | Recommended | Use a unique value per environment |

### 2.4 Public-site files that consume these names

```text
apps/web/lib/site.ts
apps/web/lib/data.ts
apps/web/lib/media.ts
apps/web/lib/branches.ts
apps/web/lib/research.ts
apps/web/lib/home.ts
apps/web/lib/investors.ts
apps/web/lib/collaborations.ts
apps/web/app/api/revalidate/route.ts
apps/web/app/api/track-view/route.ts
apps/web/app/api/track-branch/route.ts
apps/web/app/api/contact/submit/route.ts
apps/web/app/api/careers/apply/route.ts
apps/web/app/api/careers/talent/route.ts
apps/web/app/api/collaborations/apply/route.ts
apps/web/app/api/benchmarks/submit/route.ts
apps/web/app/api/newsletter/subscribe/route.ts
apps/web/app/api/investors/*/route.ts
apps/web/app/api/media/press-bundle/route.ts
```

---

## 3. Admin site: `apps/admin`

### 3.1 Required variables

| Variable | Build / runtime | Required | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Build + runtime | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Build + runtime | Yes | RLS-bound anon key used for Supabase Auth cookies |
| `NEXT_PUBLIC_SITE_URL` | Build + runtime | Yes | **Must be the public web site URL**, not the admin host. Admin Server Actions use it to call the public `/api/revalidate` endpoint and to build public links. |
| `SUPABASE_SERVICE_ROLE_KEY` | Runtime | Yes | Server-only privileged client for admin API routes and storage operations |
| `REVALIDATE_SECRET` | Runtime | Yes | Must match the public site's revalidation secret |
| `SCAN_UPLOAD_URL` | Runtime | Conditional | File-scanning endpoint for admin document uploads |
| `SCAN_UPLOAD_TOKEN` | Runtime | Conditional | Bearer token for the scanning endpoint |
| `RESEND_API_KEY` | Runtime | Conditional | Admin reply and notification emails |
| `RESEND_FROM` | Runtime | Conditional | From address for admin emails |

### 3.2 Admin-specific notes

- The admin app's `NEXT_PUBLIC_SITE_URL` is used by `apps/admin/app/home-actions.ts`, `about-actions.ts`, `branch-actions.ts`, `benchmark-actions.ts`, and `collaboration-actions.ts` to call the public revalidation route.
- Do not set the admin site's `NEXT_PUBLIC_SITE_URL` to the admin hostname. That would send revalidation requests to the wrong application.
- The admin app's `middleware.ts` reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. If either is missing, the middleware returns without authentication enforcement; do not deploy the admin site with missing values.
- The admin app requires TOTP MFA through Supabase Auth. No Netlify-specific MFA variable is needed.

### 3.3 Admin files that consume these names

```text
apps/admin/middleware.ts
apps/admin/lib/supabase/server.ts
apps/admin/lib/supabase/client.ts
apps/admin/lib/auth.ts
apps/admin/app/actions.ts
apps/admin/app/about-actions.ts
apps/admin/app/benchmark-actions.ts
apps/admin/app/branch-actions.ts
apps/admin/app/branch-record-actions.ts
apps/admin/app/career-actions.ts
apps/admin/app/collaboration-actions.ts
apps/admin/app/contact-actions.ts
apps/admin/app/home-actions.ts
apps/admin/app/investor-actions.ts
apps/admin/app/media-actions.ts
apps/admin/app/api/careers/cv/[id]/route.ts
apps/admin/app/api/contact/attachments/[id]/route.ts
```

---

## 4. Supabase Edge Function secrets

These are **not Netlify environment variables**. They belong to the Supabase project that hosts the Edge Functions. They are listed because the Netlify test must not accidentally change production values.

| Secret | Used by | Purpose |
|---|---|---|
| `SUPABASE_URL` | Supabase Edge Functions | Auto-injected Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase Edge Functions | Anon key for user-scoped clients |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Edge Functions | Service-role client for trusted operations |
| `SITE_URL` | Revalidation functions | Public site origin for revalidation callbacks |
| `PUBLIC_APP_URL` | Publish hooks and proxy functions | Public app origin |
| `REVALIDATE_SECRET` | Revalidation functions | Shared secret for `/api/revalidate` |
| `RESEND_API_KEY` | Email functions | Resend API key |
| `RESEND_FROM` | Email functions | From address |
| `NEWSLETTER_FROM` | `subscribe-newsletter` | Newsletter from address |
| `TURNSTILE_SECRET_KEY` | Submission functions | Turnstile server secret |
| `TURNSTILE_SECRET` | Legacy submission functions | Legacy alias |
| `SCAN_ENGINE_URL` | `_shared/security.ts` | File-scanning engine endpoint |
| `SCAN_ENGINE_TOKEN` | `_shared/security.ts` | File-scanning engine token |
| `RATE_LIMIT_SALT` | Partnership submission | Salt for IP hashes |
| `TRACK_VIEW_SALT` | Newsletter subscription | Salt for subscriber hashes |
| `ADMIN_ACTION_TOKEN` | `data-room-decision` | Token for admin data-room decisions |
| `CRON_SECRET` | `careers-retention` | Cron invocation secret |
| `ISCF_API_URL` | `_shared/iscf.ts` | Evaluation compute endpoint |
| `ISCF_SIGNING_SECRET` | `_shared/iscf.ts` | Evaluation compute signing secret |

### Production safety

If the Netlify test uses the production Supabase project:

- Do not change `SITE_URL`, `PUBLIC_APP_URL`, or `REVALIDATE_SECRET` in production Supabase.
- Do not add production webhooks pointing at the Netlify preview URL.
- Expect on-demand revalidation to continue targeting Vercel. Use the 300-second ISR window or call the Netlify `/api/revalidate` endpoint manually with the test secret.

For full revalidation testing, use a separate Supabase test project with its own function secrets.

---

## 5. Supabase Auth settings (not environment variables)

These are dashboard settings, not Netlify variables:

| Setting | Test value |
|---|---|
| Site URL | Netlify test public URL |
| Additional redirect URL | `https://<netlify-site>/investors/data-room/callback` |
| Additional redirect URL for previews | Exact preview callback URL or an approved wildcard pattern |

The investor data-room flow uses Supabase magic links. If the Netlify callback URL is not allowed, the flow fails even when all environment variables are correct.

Do not change production Supabase Auth settings for the Netlify test. Use a separate test Supabase project.

---

## 6. Netlify build and context variables

Netlify provides these automatically. They are useful in `netlify.toml` ignore rules and context-specific settings.

| Variable | Meaning |
|---|---|
| `URL` | Primary site URL |
| `DEPLOY_PRIME_URL` | Primary URL for the current deploy |
| `DEPLOY_URL` | Unique deploy URL |
| `CONTEXT` | `production`, `deploy-preview`, `branch-deploy`, or `dev` |
| `BRANCH` | Git branch |
| `COMMIT_REF` | Current commit SHA |
| `CACHED_COMMIT_REF` | Previous successful build commit SHA |
| `NODE_VERSION` | Node.js version selected for the build |
| `NODE_ENV` | Not set by default on Netlify |

Do not use `DEPLOY_PRIME_URL` as a secret. It is public.

---

## 7. Environment separation matrix

| Variable group | Vercel production | Netlify test | Shared? |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production Supabase URL | Test Supabase URL preferred | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production anon key | Test anon key preferred | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Production service key | Test service key; omit for read-only | No |
| `NEXT_PUBLIC_SITE_URL` | Production domain | Netlify test URL | No |
| `REVALIDATE_SECRET` | Production secret | New test secret | No |
| `TRACK_VIEW_SALT` | Production salt | New test salt | No |
| `SUBMISSION_SALT` | Production salt | New test salt | No |
| `TURNSTILE_SECRET_KEY` | Production secret | Test secret or same Turnstile widget | Prefer separate |
| `RESEND_API_KEY` | Production key | Test key or disabled | Prefer separate |
| `SCAN_UPLOAD_URL/TOKEN` | Production scanner | Test scanner or disabled | Prefer separate |

**Do not share production secrets with a Netlify test site.** If a separate test Supabase project is not available, run a read-only smoke test without the service-role key and accept that forms are disabled.

---

## 8. Minimal safe read-only configuration

For a public read-only smoke test, set only:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL
```

Do not set `SUPABASE_SERVICE_ROLE_KEY`, `REVALIDATE_SECRET`, or email/scanner secrets. Public pages that use the anon client can render. Forms that require the service role will fail closed. This is the safest way to test Netlify hosting without touching production data.

For a write-enabled test, use a separate Supabase project and set the full variable set described above.

---

## 9. Variable-name gotchas found in the code

| Code path | Accepted names | Recommendation |
|---|---|---|
| Turnstile server verification | `TURNSTILE_SECRET_KEY` then `TURNSTILE_SECRET` | Set `TURNSTILE_SECRET_KEY`; keep the legacy alias only if already used |
| Public form email | `RESEND_FROM` | Set `RESEND_FROM` |
| Newsletter Edge Function | `NEWSLETTER_FROM` | Set `NEWSLETTER_FROM` in Supabase, not Netlify |
| Public file scanner | `SCAN_UPLOAD_URL` / `SCAN_UPLOAD_TOKEN` | Set in Netlify |
| Edge function scanner | `SCAN_ENGINE_URL` / `SCAN_ENGINE_TOKEN` | Set in Supabase |
| Edge function public origin | `SITE_URL` or `NEXT_PUBLIC_SITE_URL` | Set `SITE_URL` in Supabase; do not rely on the Next public variable in Edge Functions |
| Admin revalidation origin | `NEXT_PUBLIC_SITE_URL` | Set to the public site URL, not the admin host |

No variable values are included in this document.
