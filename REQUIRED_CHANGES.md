# InnovaSci — Required Changes for a Safe Netlify Test

**Status:** Audit only. No changes have been applied.  
**Approval required before any file in this document is created or modified.**

The existing Vercel production deployment, Supabase production project, migrations, and Edge Function secrets must remain untouched.

---

## 1. Priority summary

| Priority | Change | Classification | Blocks |
|---|---|---|---|
| P0 | Add Netlify site configuration for the monorepo | **BLOCKER** | Any Netlify deploy |
| P0 | Isolate the test Supabase environment | **BLOCKER** | Safe write testing |
| P0 | Configure Netlify environment variables and Supabase Auth redirects | **BLOCKER** | Public links, data-room auth |
| P0 | Move large uploads off buffered Next.js request bodies | **BLOCKER** | 10 MB and 25 MB forms/uploads |
| P0 | Fix the buffered press-kit ZIP response | **BLOCKER** | Large press kits |
| P1 | Pin Node.js 22 | **WARNING** | Reproducible builds |
| P1 | Add service-role bundle scan to the Netlify build | **WARNING** | Secret-leak regression detection |
| P1 | Add monorepo ignore rules | **WARNING** | Unnecessary builds |
| P1 | Keep Supabase Edge Function revalidation pointed away from production | **WARNING** | On-demand revalidation on Netlify |
| P1 | Add noindex protection to the test site | **WARNING** | Search indexing of the test deployment |

---

## 2. P0 — Netlify site configuration

### 2.1 Why

The repository is an npm workspace with two separate Next.js applications:

```text
apps/web
apps/admin
packages/db
packages/ui
```

A single Netlify site cannot serve both apps as separate Next.js applications. Netlify's recommended monorepo pattern is:

- Base directory: repository root (leave unset/default)
- Package directory: `apps/web` for the public site
- Package directory: `apps/admin` for the admin site
- One Netlify site per app
- App-specific `netlify.toml` inside each package directory

Netlify finds configuration in this order: package directory, base directory, repository root.

### 2.2 Files to add

#### `apps/web/netlify.toml` — public site

```toml
[build]
  command = "npm run build"
  ignore = "git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF -- apps/web packages package.json package-lock.json"

[build.environment]
  NODE_VERSION = "22"
```

Netlify UI configuration for this site:

| Setting | Value |
|---|---|
| Base directory | leave unset / repository root |
| Package directory | `apps/web` |
| Build command | from `netlify.toml`: `npm run build` |
| Publish directory | let the Next.js runtime auto-detect; do not set a root-relative `.next` path manually |

The root `npm run build` runs `npm run build -w @innovasci/web`, which is the correct public build.

#### `apps/admin/netlify.toml` — optional admin site

```toml
[build]
  command = "npm run build:admin"
  ignore = "git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF -- apps/admin packages package.json package-lock.json"

[build.environment]
  NODE_VERSION = "22"
```

Netlify UI configuration for this site:

| Setting | Value |
|---|---|
| Base directory | leave unset / repository root |
| Package directory | `apps/admin` |
| Build command | from `netlify.toml`: `npm run build:admin` |
| Publish directory | let the Next.js runtime auto-detect |

The admin site is optional for the first Netlify test. If it is not needed, keep CPMS on Vercel and deploy only `apps/web`.

### 2.3 Why not set `base = "apps/web"`

Netlify's documented recommendation for npm workspaces is to leave the base at the repository root and use the package directory. Setting the base to `apps/web` changes where dependency installation and build commands run and can break workspace resolution for `@innovasci/db` and `@innovasci/ui`.

### 2.4 Do not add a root-level `netlify.toml`

A root-level file would apply to both sites and would make it easy to build the wrong app. Use one file per package directory.

---

## 3. P0 — Isolate the test Supabase environment

### 3.1 Why

The public routes and admin actions use the Supabase service-role key. If the Netlify test points at the production Supabase project, the test can:

- Create contact inquiries, candidates, applications, benchmark submissions, newsletter subscribers, and data-room requests.
- Create Auth users through the data-room request route.
- Upload files to production Storage buckets.
- Publish or modify content through CPMS.
- Trigger production revalidation.

This violates the requirement to preserve the existing production deployment.

### 3.2 Required action

Use one of these approaches:

1. **Preferred:** Create a separate Supabase project for the Netlify test. Apply the existing migrations there. Do not apply production data. Use separate Auth users, Storage buckets, and Edge Function secrets.
2. **Acceptable for a read-only smoke test:** Point the Netlify site at the production Supabase URL and anon key, but **omit `SUPABASE_SERVICE_ROLE_KEY`**. Public read-only pages can render; forms that require the service role fail closed. Do not claim forms are working in this mode.
3. **Not acceptable:** Point a write-enabled Netlify site at production Supabase with the production service-role key.

No schema changes are required for Netlify itself. The existing migrations and seed remain valid.

### 3.3 Production Supabase items that must not change

- Do not run `supabase db push`, `supabase db reset`, or any migration against production.
- Do not change production Supabase Auth `site_url` or redirect URLs to the Netlify test URL.
- Do not change production Edge Function secrets (`SITE_URL`, `PUBLIC_APP_URL`, `REVALIDATE_SECRET`) to the Netlify URL.
- Do not add Netlify database webhooks to production tables.
- Do not reuse the production service-role key in a public Netlify site.

---

## 4. P0 — Netlify environment variables and Supabase Auth URLs

### 4.1 Why

`NEXT_PUBLIC_*` variables are inlined at build time. Missing or incorrect values can produce empty pages, localhost canonical URLs, broken email links, and data-room redirects to the wrong host.

### 4.2 Required Netlify variables

Set the variables in the Netlify UI for the test site. Do not put secret values in `netlify.toml`.

At minimum, for the public site:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL
SUPABASE_SERVICE_ROLE_KEY        # only for a write-enabled isolated test
REVALIDATE_SECRET
TRACK_VIEW_SALT
SUBMISSION_SALT
TURNSTILE_SECRET_KEY             # or TURNSTILE_SECRET
SCAN_UPLOAD_URL
SCAN_UPLOAD_TOKEN
RESEND_API_KEY
RESEND_FROM
```

Set `NEXT_PUBLIC_SITE_URL` to the Netlify test URL, not the Vercel production URL.

For the admin site, `NEXT_PUBLIC_SITE_URL` must point at the **public** site, because admin Server Actions use it to call `/api/revalidate` and to build public links. It must not point at the admin host.

See `NETLIFY_ENVIRONMENT_VARIABLES.md` for the complete table and scopes.

### 4.3 Supabase Auth URL configuration

For the data-room magic-link flow, add the Netlify callback URL to the Supabase Auth allow-list:

```text
https://<netlify-site>/investors/data-room/callback
```

If using Deploy Previews, add the preview URL pattern or the exact preview callback URL. Do not point production Supabase Auth at an untrusted preview URL.

### 4.4 Files affected

No code change is required if `NEXT_PUBLIC_SITE_URL` is set correctly.

The code that consumes it:

- `apps/web/lib/site.ts`
- `apps/web/app/api/investors/data-room/request/route.ts`
- `apps/web/components/investors.tsx`
- `apps/web/app/sitemap.ts`
- `apps/web/app/robots.ts`
- `apps/web/app/pipelines/rss.xml/route.ts`
- Admin revalidation helpers:
  - `apps/admin/app/home-actions.ts`
  - `apps/admin/app/about-actions.ts`
  - `apps/admin/app/branch-actions.ts`
  - `apps/admin/app/benchmark-actions.ts`
  - `apps/admin/app/collaboration-actions.ts`

---

## 5. P0 — Large public uploads

### 5.1 Why

Netlify's buffered request limit is 6 MB. Binary multipart uploads are Base64-encoded, which reduces the practical binary limit to roughly 4.5 MB. The following routes advertise larger limits:

| File | Current limit |
|---|---:|
| `apps/web/app/api/careers/apply/route.ts` | 10 MB CV |
| `apps/web/app/api/contact/submit/route.ts` | 10 MB attachment |
| `apps/web/app/api/collaborations/apply/route.ts` | 3 × 10 MB documents |
| `apps/web/app/api/benchmarks/submit/route.ts` | 25 MB artifact |

The platform rejects oversized bodies before the route's own checks execute.

### 5.2 Required change

Use direct-to-Supabase Storage uploads for files larger than roughly 4 MB:

1. Add a server route that authenticates and authorizes the request, then creates a Supabase Storage signed upload URL or signed upload token.
2. Upload the file directly from the browser to Supabase Storage.
3. Submit only the storage path and metadata to the existing application route.
4. Verify the object path, size, MIME type, and ownership on the server before inserting the database row.
5. Run the existing file scanner against the stored object, not the request body.

### 5.3 Files that would change

New route (name is illustrative; final name requires approval):

```text
apps/web/app/api/uploads/sign/route.ts
```

Existing routes to modify:

```text
apps/web/app/api/careers/apply/route.ts
apps/web/app/api/contact/submit/route.ts
apps/web/app/api/collaborations/apply/route.ts
apps/web/app/api/benchmarks/submit/route.ts
```

Client forms to modify:

```text
apps/web/components/careers.tsx
apps/web/components/contact.tsx
apps/web/components/collaboration-application-form.tsx
apps/web/components/benchmark-submit-form.tsx
```

### 5.4 Alternative

If direct upload is not approved, reduce the advertised limits to **4 MB or less** and update the form copy and server checks. This is a product behavior change and should be explicitly accepted.

---

## 6. P0 — Admin Server Action uploads

### 6.1 Why

Admin uploads use Next.js Server Actions. Next.js defaults to a **1 MB** Server Action body limit. The admin app has no `experimental.serverActions.bodySizeLimit` override.

Relevant files:

```text
apps/admin/app/actions.ts                 # uploadMedia, 10 MB
apps/admin/app/collaboration-actions.ts   # uploadPartnerDocument, 25 MB
apps/admin/app/investor-actions.ts        # uploadDataRoomDocument, no explicit max
apps/admin/app/(dashboard)/media/page.tsx
apps/admin/app/(dashboard)/investors/page.tsx
apps/admin/app/(dashboard)/collaborations/page.tsx
```

### 6.2 Required change

Use the same direct-to-Supabase Storage pattern for admin uploads. Do not rely on raising the Server Action body limit alone; Netlify's 6 MB buffered request limit still applies.

If an interim limit is needed for small files, `apps/admin/next.config.ts` can set a body size limit below 5 MB:

```ts
experimental: {
  serverActions: {
    bodySizeLimit: "5mb",
  },
},
```

This is **not** a complete fix for the 10 MB and 25 MB upload features. It only allows files that also fit within Netlify's request limit.

---

## 7. P0 — Press-kit ZIP response

### 7.1 Why

`apps/web/app/api/media/press-bundle/route.ts` creates the entire ZIP in memory and returns a buffered `NextResponse`. Netlify's buffered response limit is 6 MB. The route also downloads storage objects sequentially and can approach the 60-second function limit.

### 7.2 Required change

Choose one:

1. **Stream the ZIP** with a `ReadableStream` and keep the archive below Netlify's 20 MB streamed-response limit.
2. **Generate asynchronously** into Supabase Storage or Netlify Blobs, then return a signed or time-limited download URL.
3. **Split the kit** into smaller downloads by category.

### 7.3 File to modify

```text
apps/web/app/api/media/press-bundle/route.ts
```

Also review the Supabase Edge Function equivalent:

```text
supabase/functions/build-press-bundle/index.ts
```

The Edge Function is not hosted by Netlify, but it has its own limits and should remain consistent with the web behavior.

---

## 8. P1 — Pin Node.js 22

### Why

- CI uses Node 22.
- The local audit environment uses Node 24.
- `package.json` only declares `>=20`.
- Netlify's default Node version depends on the build image and can change.

### Change

Add one of the following at the repository root or in each app package directory:

```text
.nvmrc
```

with:

```text
22
```

or set `NODE_VERSION = "22"` in both `netlify.toml` files (already shown above).

Do not use a version below 20. Next.js 15 requires Node.js 18.18 or newer, and this project declares Node 20+.

---

## 9. P1 — Add the service-role bundle scan to the Netlify build

### Why

`scripts/check-no-service-role.mjs` protects against the service-role key or variable name reaching client output. CI runs it, but the root `npm run build` script does not.

### Change

For the public site, use a build command such as:

```toml
[build]
  command = "npm run build && node scripts/check-no-service-role.mjs apps/web/.next/static"
```

or add a dedicated script in the root `package.json`:

```json
"netlify:build:web": "npm run build && node scripts/check-no-service-role.mjs apps/web/.next/static"
```

and call that from `apps/web/netlify.toml`.

This is a build-time safety check only. It does not change runtime behavior.

---

## 10. P1 — Monorepo ignore rules

### Why

Without ignore rules, a commit that changes only the admin app can trigger a public-site build and vice versa.

### Change

The proposed `netlify.toml` files already include an `ignore` command. Adjust the paths if the final package layout changes.

Do not ignore changes to `package.json`, `package-lock.json`, or shared packages, because those can affect both apps.

---

## 11. P1 — Keep revalidation away from production

### Why

Supabase Edge Functions use production secrets:

- `SITE_URL`
- `PUBLIC_APP_URL`
- `REVALIDATE_SECRET`

Changing those to the Netlify URL would break production revalidation. Leaving them unchanged means the Netlify test will not receive on-demand webhook revalidation.

### Required action

For the test:

- Prefer a separate Supabase test project with its own Edge Function secrets.
- If reusing production Supabase, do not change the existing secrets. Rely on the 300-second ISR window and test `/api/revalidate` manually with the test site's own secret.
- Do not add production database webhooks that point at the Netlify preview URL.
- Do not point the production admin app's `NEXT_PUBLIC_SITE_URL` at Netlify.

### Files involved

```text
supabase/functions/revalidate-*/index.ts
supabase/functions/careers-publish-hook/index.ts
supabase/functions/ir-publish-hook/index.ts
apps/admin/app/*-actions.ts
```

No source change is required if a separate Supabase test project is used.

---

## 12. P1 — Noindex protection for the test site

### Why

The test site should not be indexed while it points at test data or duplicates production content.

### Change

Use one of:

- Netlify UI: add an `X-Robots-Tag: noindex, nofollow` header for the test site.
- A Netlify header rule for the test site only.
- Keep the public app's `robots.ts` behavior but add the header at the Netlify edge.

Do not add a permanent noindex rule to the eventual production Netlify site unless that is intentional.

---

## 13. What must not be changed

The following are explicitly out of scope for this test:

- `apps/web/next.config.ts` redirects or security headers, unless a verified Netlify issue requires it
- `apps/admin/next.config.ts` security headers
- Supabase migrations and seed files
- Supabase RLS policies and database functions
- Vercel project settings, domains, or environment variables
- Production Supabase Auth settings
- Production Supabase Edge Function secrets
- Existing production database webhooks
- Existing dependencies, unless a specific incompatibility is proven

Do not replace `@supabase/ssr`, `@supabase/supabase-js`, `next`, `react`, or `jszip` merely to test Netlify. No dependency replacement is justified by this audit.

---

## 14. Rollback plan

The Netlify test is reversible without touching production:

1. Delete or unpublish the Netlify site.
2. Remove the Netlify deploy preview URL from any test-only documentation.
3. If a separate Supabase test project was created, pause or delete it after exporting any needed test evidence.
4. Remove the proposed `netlify.toml` files if the test is abandoned.
5. Confirm Vercel still serves the production domain and production Supabase is unchanged.

No database rollback is required because this audit performs no migrations, seeds, or writes.

---

## 15. Approval checklist

Before implementation, approve each item:

- [ ] Add `apps/web/netlify.toml`
- [ ] Add `apps/admin/netlify.toml` (optional)
- [ ] Create separate Netlify sites with package directories
- [ ] Use a separate Supabase test project, or accept read-only-only testing
- [ ] Set Netlify environment variables
- [ ] Add Netlify callback URL to Supabase Auth redirects (test project only)
- [ ] Implement direct-to-Supabase uploads
- [ ] Fix or stream the press-kit ZIP
- [ ] Pin Node 22
- [ ] Add the service-role scan to the Netlify build
- [ ] Add noindex protection to the test site

Until these are approved, the correct state is: **audit complete, no implementation started.**
