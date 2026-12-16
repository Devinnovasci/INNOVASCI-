# InnovaSci — Netlify Compatibility Report

**Audit date:** 2026-12-12  
**Repository:** `Devinnovasci/INNOVASCI-`  
**Audit scope:** Existing production codebase only. No production code, Supabase schema, migrations, Vercel configuration, or deployment was changed.

---

## 1. Executive summary

The repository is a **Next.js 15.5.29 App Router + TypeScript monorepo** with a public app (`apps/web`), a private admin app (`apps/admin`), shared packages, and a Supabase backend.

The public read-only site is broadly compatible with Netlify's current Next.js runtime. However, **full functional parity is not ready** without configuration and targeted changes. The main blockers are:

1. No Netlify site/build configuration exists for the two-app monorepo.
2. The repository does **not** contain Payload CMS. The CMS is a custom Next.js + Supabase admin application. The stated Payload assumption is therefore a scope mismatch.
3. Netlify's buffered request/response limit is **6 MB** (about **4.5 MB** for binary uploads after Base64 overhead). Several forms advertise **10 MB** or **25 MB** uploads and will fail at the platform boundary.
4. Admin file uploads use Next.js Server Actions, which default to a **1 MB** body limit and have no `bodySizeLimit` override.
5. The press-kit ZIP route buffers the complete archive and can exceed Netlify's 6 MB buffered response limit.
6. Reusing the production Supabase project for a write-enabled Netlify test would allow the test site to create or modify production records. This must be isolated before any write testing.
7. Supabase Auth redirect URLs and the public site URL must be configured for the Netlify domain, especially for the investor data-room magic-link flow.

**Verdict:** **NO-GO for full functional parity on Netlify.** A read-only public-site smoke test is feasible after the P0 configuration items in `REQUIRED_CHANGES.md` are completed. Full form, upload, admin, and data-room testing requires the upload and isolation work described there.

---

## 2. Method and safety boundaries

### Inspected

- Root and workspace `package.json` files
- `package-lock.json` (lockfile v3)
- `apps/web/next.config.ts`
- `apps/admin/next.config.ts`
- `apps/admin/middleware.ts`
- All `apps/web` and `apps/admin` API route handlers
- Admin Server Action modules
- Supabase clients in `packages/db` and `apps/admin/lib/supabase`
- Supabase migrations, seed, functions, and `supabase/config.toml`
- CI workflow `.github/workflows/ci.yml`
- Existing environment variable names only, without values
- Existing build outputs in `apps/web/.next` and `apps/admin/.next`

### Not performed

- No files were modified except the four audit deliverables.
- No `netlify.toml` was created.
- No deployment was run.
- No Supabase migration, seed, or schema change was run.
- No Vercel project or domain setting was changed.
- No secret values were read into this report.

### External reference points

Netlify's current documentation (accessed 2026-12-12):

- Next.js on Netlify: <https://docs.netlify.com/frameworks/next-js/overview/>
- Function limits: <https://docs.netlify.com/build/functions/configuration/>
- Monorepos: <https://docs.netlify.com/build/configure-builds/monorepos/>
- Environment variables: <https://docs.netlify.com/build/environment-variables/overview/>

Netlify currently states that its OpenNext adapter supports Next.js versions starting from **13.5**, including App Router, SSR, ISR, Server Actions, middleware, route handlers, and image optimization. It also documents these relevant limits:

| Netlify limit | Value |
|---|---|
| Synchronous function execution | 60 seconds |
| Buffered request/response payload | 6 MB |
| Binary upload effective limit | Approximately 4.5 MB after Base64 overhead |
| Streamed response payload | 20 MB |
| Background function execution | 15 minutes |
| Background request/response payload | 256 KB |

---

## 3. Exact stack and versions

| Item | Version / value | Evidence |
|---|---|---|
| Next.js | `15.5.29` | `apps/web/package.json`, `apps/admin/package.json`, lockfile |
| React | `19.0.0` | Both app manifests and lockfile |
| React DOM | `19.0.0` | Both app manifests and lockfile |
| Node.js, local audit environment | `v24.22.3` | `node -v` |
| Node.js, CI | `22` | `.github/workflows/ci.yml` |
| Node.js, declared engine | `>=20` | Root `package.json` |
| Package manager | npm | `package-lock.json` |
| npm, local audit environment | `12.2.2` | `npm -v` |
| Lockfile | Version 3 | `package-lock.json` |
| Supabase JS | `2.120.0` resolved | Lockfile |
| Supabase SSR | `0.5.2` | `apps/admin/package.json` |
| Payload CMS | **Not present** | No dependency, config, or source directory |
| Current hosting | Vercel | `README.md`; no `vercel.json` in repository |
| Netlify configuration | **Not present** | No `netlify.toml` or `_redirects` |

### Payload CMS finding

**Classification: BLOCKER (scope mismatch)**

There is no Payload CMS application in this repository. Searches for `payload.config.*`, `payload` dependencies, and Payload source directories returned no CMS implementation. The only occurrences of the word `payload` are local variable names in admin actions.

The actual CMS is a custom Next.js App Router admin app (`apps/admin`) backed directly by Supabase Auth, RLS, tables, and Storage. A Payload-specific deployment audit cannot be completed against code that is not present. Do not add Payload or change the CMS architecture as part of the Netlify test.

---

## 4. Compatibility matrix

Every finding below is classified as **PASS**, **WARNING**, or **BLOCKER**.

| # | Finding | Classification | Summary |
|---|---|---|---|
| 1 | Next.js 15 App Router with Netlify adapter | **PASS** | Netlify's adapter supports Next 13.5+ and the features used here. The project's existing CI build passes. No Netlify build has been run yet. |
| 2 | React 19 | **PASS** | Supported by the Next.js 15 build and current adapter. |
| 3 | TypeScript `next.config.ts` | **PASS** | Next.js loads the TypeScript config during build; no Netlify-specific incompatibility found. |
| 4 | Monorepo build setup | **BLOCKER** | Two Next apps share one npm workspace. Netlify needs one site per app, a package directory, and a site-specific `netlify.toml`. None exists. |
| 5 | Node.js version pinning | **WARNING** | `engines` is `>=20`; local is Node 24 and CI is Node 22. Pin Node 22 for reproducible Netlify builds. |
| 6 | npm lockfile | **PASS** | Lockfile v3 is compatible with npm on Netlify. No `packageManager` pin exists. |
| 7 | Root build command | **PASS** | `npm run build` builds `apps/web`; `npm run build:admin` builds `apps/admin`. CI verifies both. |
| 8 | API route runtime | **PASS** | All 22 public API routes explicitly use `runtime = "nodejs"`. Admin API routes use the default Node runtime. No Edge route handlers. |
| 9 | `node:crypto`, `Buffer`, `timingSafeEqual` | **PASS** | Used only in Node-runtime route handlers. Netlify runs these in Node.js functions. |
| 10 | Server Actions | **PASS** | Netlify supports Next Server Actions. |
| 11 | Server Action body size | **BLOCKER** | Next.js defaults to a 1 MB Server Action body limit. Admin uploads advertise 10 MB and 25 MB. |
| 12 | Admin middleware | **PASS with WARNING** | Netlify runs Next middleware as Edge Functions. The middleware uses no filesystem or C++ addons, but it calls Supabase Auth on every matched request. |
| 13 | Supabase SSR cookies | **PASS with WARNING** | `@supabase/ssr` 0.5.2 uses the cookie API and is used in middleware and server components. It is older than the current release; no incompatibility was found in the build. |
| 14 | Image optimization | **PASS** | `next/image` is used with `unoptimized`; remote images are plain `<img>` or unoptimized. No `remotePatterns` are required today. Netlify Image CDN is not used. |
| 15 | `dangerouslyAllowSVG` | **WARNING** | The setting exists but optimized image delivery is bypassed by `unoptimized`. Review if SVG optimization is ever enabled. |
| 16 | Public multipart uploads | **BLOCKER** | Netlify's 6 MB buffered limit, with Base64 overhead, conflicts with 10 MB and 25 MB upload limits. |
| 17 | Press-kit ZIP response | **BLOCKER** | The route buffers the entire ZIP. A response over 6 MB exceeds Netlify's buffered response limit. |
| 18 | Signed-download redirects | **PASS** | Investor, collaboration, CV, and contact attachment routes return 302 redirects to Supabase signed URLs. No large response body is generated. |
| 19 | Supabase connectivity | **PASS** | Existing URL, anon key, and service-role key work unchanged. No schema change is required for Netlify. |
| 20 | Supabase write isolation | **BLOCKER** | A Netlify test using production service-role credentials can write to production. Use a separate Supabase project or a read-only test configuration. |
| 21 | Supabase Auth redirect URLs | **BLOCKER** | Data-room magic links use `NEXT_PUBLIC_SITE_URL`. The Netlify domain must be added to Supabase Auth URL configuration before the flow works. |
| 22 | On-demand and time-based revalidation | **PASS with WARNING** | Netlify supports App Router ISR and on-demand revalidation by path and tag. Existing Supabase Edge Functions currently point at `SITE_URL`, which may still be the Vercel production URL. |
| 23 | Background jobs and cron | **PASS** | Cron work is in Supabase `pg_cron`; evaluation dispatch and retention are Supabase Edge Functions. Netlify does not need to run them. |
| 24 | Persistent storage | **PASS** | All persistent files use Supabase Storage buckets. No local filesystem persistence was found. |
| 25 | Environment variables | **WARNING** | Names are consistent, but `NEXT_PUBLIC_*` values are build-time inlined. Missing values produce empty pages or broken links rather than a build failure. |
| 26 | Security headers and redirects | **PASS with WARNING** | `next.config.ts` defines headers and redirects. Netlify supports them, but documents that headers and redirects are evaluated after middleware, unlike standalone Next.js. |
| 27 | Admin noindex | **PASS** | Middleware and `next.config.ts` both set `X-Robots-Tag: noindex, nofollow`; admin config also sets `Cache-Control: no-store`. |
| 28 | Vercel coexistence | **PASS** | No Vercel configuration exists in the repository. A separate Netlify site does not alter the Vercel project or its domain. |
| 29 | Payload CMS operations | **BLOCKER (scope)** | Payload is absent. The stated CMS requirement cannot be audited or deployed from this repository. |
| 30 | Netlify config files | **BLOCKER** | No `netlify.toml`, `_headers`, or `_redirects` files exist. |

---

## 5. Detailed findings

### 5.1 Build and monorepo

The repository uses npm workspaces:

```text
apps/web
apps/admin
packages/db
packages/ui
```

The root `package.json` has:

```json
"build": "npm run build -w @innovasci/web",
"build:admin": "npm run build -w @innovasci/admin"
```

The existing CI successfully runs:

- `npm run build` for the public app
- `npm run build:admin` for the admin app
- client-bundle service-role scanning
- Playwright and Lighthouse against the public app

Netlify's recommended monorepo setup is to leave the base directory at the repository root and set the **package directory** to the app subdirectory. That lets npm install workspace dependencies at the root while Netlify reads the app-specific configuration.

Current gap: there is no Netlify site configuration. A single Netlify site cannot serve both `apps/web` and `apps/admin` as separate Next.js apps. The public and admin apps must be separate Netlify sites, or the admin app must remain on Vercel during the test.

### 5.2 Runtime and API routes

The public app has 22 route handlers under `apps/web/app/api`. Every one declares:

```ts
export const runtime = "nodejs";
```

Examples:

- `apps/web/app/api/revalidate/route.ts` uses `node:crypto` and `Buffer`.
- `apps/web/app/api/media/press-bundle/route.ts` uses `jszip`.
- `apps/web/app/api/careers/apply/route.ts` uses `node:crypto` and Supabase Storage.
- `apps/web/app/api/benchmarks/submit/route.ts` uses `node:crypto`, file scanning, and Supabase Storage.

This is compatible with Netlify Node.js functions. There are no public Edge route handlers.

The admin API routes:

- `apps/admin/app/api/careers/cv/[id]/route.ts`
- `apps/admin/app/api/contact/attachments/[id]/route.ts`

do not declare a runtime, so they use the Next.js default Node runtime. Both use `requireAdmin()` and `createServiceClient()`, so they remain server-only.

### 5.3 Server Actions

The admin app uses Server Actions for nearly all mutations and file uploads. Netlify supports Server Actions, but Next.js applies a default **1 MB** body limit unless `experimental.serverActions.bodySizeLimit` is configured.

Relevant upload paths:

| File | Advertised limit | Problem |
|---|---:|---|
| `apps/admin/app/actions.ts` (`uploadMedia`) | 10 MB | Above Next.js 1 MB default and near Netlify 6 MB buffered limit |
| `apps/admin/app/collaboration-actions.ts` (`uploadPartnerDocument`) | 25 MB | Above both limits |
| `apps/admin/app/investor-actions.ts` (`uploadDataRoomDocument`) | No explicit size check | Still constrained by Server Action body limit and Netlify payload limit |

Increasing `bodySizeLimit` alone is not a complete fix because Netlify's 6 MB buffered request limit still applies. Large admin uploads should use direct-to-Supabase Storage uploads, or the admin app should remain on a platform with a larger request limit.

### 5.4 Public file uploads

The following public routes accept multipart bodies:

| Route | Current advertised limit | Netlify impact |
|---|---:|---|
| `apps/web/app/api/careers/apply/route.ts` | 10 MB CV | Fails above roughly 4.5 MB binary |
| `apps/web/app/api/contact/submit/route.ts` | 10 MB attachment | Fails above roughly 4.5 MB binary |
| `apps/web/app/api/collaborations/apply/route.ts` | 3 files, 10 MB each | Fails above roughly 4.5 MB total buffered binary |
| `apps/web/app/api/benchmarks/submit/route.ts` | 25 MB artifact | Fails well below the advertised limit |

Netlify's limit applies before the route handler runs. The route's own size checks do not protect against this; the platform returns an error first.

**Classification: BLOCKER** for full upload parity.

### 5.5 Press-kit ZIP

`apps/web/app/api/media/press-bundle/route.ts`:

1. Fetches all approved press files.
2. Downloads each file from Supabase Storage.
3. Adds each file to an in-memory `JSZip` archive.
4. Calls `zip.generateAsync({ type: "arraybuffer" })`.
5. Returns the complete buffer as a `NextResponse`.

Netlify's buffered response limit is 6 MB. A press kit containing several high-resolution assets can exceed that. The route also downloads files sequentially and can approach the 60-second function limit.

**Classification: BLOCKER** for large press kits; **WARNING** for small kits. The safe fix is to stream the ZIP (20 MB streamed limit) or generate the archive asynchronously and return a signed download URL.

### 5.6 Authentication and middleware

The admin app has password authentication plus mandatory TOTP MFA:

- `apps/admin/app/login/page.tsx`
- `apps/admin/app/actions.ts`
- `apps/admin/lib/auth.ts`
- `apps/admin/app/mfa/page.tsx`
- `apps/admin/app/mfa/panel.tsx`
- `apps/admin/middleware.ts`

The middleware uses `@supabase/ssr` and `NextResponse` cookies. Netlify implements Next middleware as Edge Functions. The middleware contains no Node-only APIs, so it is structurally compatible. The main caveat is that it performs a Supabase Auth network call on every matched request, adding latency and dependency on Supabase availability.

The public investor data-room flow uses Supabase magic links:

- `apps/web/components/investors.tsx`
- `apps/web/app/api/investors/data-room/request/route.ts`

The request route builds the redirect target from `NEXT_PUBLIC_SITE_URL`:

```ts
const redirectTo = `${(process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin).replace(/\/$/, "")}/investors/data-room/callback`;
```

If `NEXT_PUBLIC_SITE_URL` still points to Vercel production, Netlify users will be sent to the production callback. If the Netlify URL is not in the Supabase Auth redirect allow-list, the magic link will fail.

**Classification: BLOCKER** until the Netlify URL is configured in both Netlify and Supabase Auth.

### 5.7 Image optimization

`next/image` is used in:

- `apps/web/components/logo.tsx`
- `apps/web/components/home.tsx`

Both usages set `unoptimized`. Other images are plain `<img>` tags. The public app does not rely on Next.js remote image optimization, and no `remotePatterns` are required for the current code.

Netlify Image CDN is not used by this implementation. This is compatible, but it also means the site does not benefit from Netlify's image optimizer.

`apps/web/next.config.ts` sets:

```ts
images: { dangerouslyAllowSVG: true }
```

Because optimized delivery is bypassed, this setting has little practical effect today. If SVG optimization is enabled later, review the security implications.

### 5.8 Supabase connectivity

The application uses:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

The service-role client is isolated in `packages/db/src/service.ts` and marked `server-only`. It is imported by route handlers and admin Server Actions, not by client components.

No schema changes are required to run the same code against an existing Supabase project. Netlify is only changing the Next.js host; Supabase remains the database, auth, storage, and Edge Function provider.

However, **connectivity is not the same as safety**. If the Netlify test uses the production Supabase URL and service-role key:

- Public forms can create real contact inquiries, applications, benchmark submissions, newsletter subscribers, and data-room requests.
- Admin actions can publish content, change roles, upload documents, and trigger revalidation.
- Auth users can be created by the data-room request flow.
- Storage objects can be added or removed.

**Classification: BLOCKER for a write-enabled test on production Supabase.** Use a separate Supabase project, a Supabase branch, or a read-only configuration that omits the service-role key.

### 5.9 Revalidation, ISR, and Supabase Edge Functions

The public app uses:

- `export const revalidate = 300` on most pages
- `unstable_cache` with tags in `apps/web/lib/data.ts`, `media.ts`, `branches.ts`, `research.ts`, and related libraries
- `/api/revalidate` with `revalidateTag` and `revalidatePath`

Netlify supports App Router ISR and on-demand revalidation. The route handler is Node-runtime and should work.

The cross-site dependency is the issue. Supabase Edge Functions such as:

- `supabase/functions/revalidate-platforms`
- `supabase/functions/revalidate-about`
- `supabase/functions/revalidate-pipelines`
- `supabase/functions/revalidate-research`
- `supabase/functions/revalidate-media`
- `supabase/functions/revalidate-branches`
- `supabase/functions/revalidate-home`
- `supabase/functions/revalidate-benchmarks`

read `SITE_URL` (or `NEXT_PUBLIC_SITE_URL`) from Supabase secrets. Those secrets currently belong to the production deployment. Changing them to the Netlify URL would redirect production webhooks away from Vercel.

Admin Server Actions also call the public `/api/revalidate` using the admin app's `NEXT_PUBLIC_SITE_URL`. For the admin Netlify site, that variable must point at the **public** site, not the admin host.

**Classification: PASS with WARNING.** Time-based revalidation works without changes. On-demand webhook revalidation for the Netlify test requires a separate Supabase function configuration or separate project.

### 5.10 Background jobs, queues, and persistent storage

Background work is implemented in Supabase, not in the Next.js app:

- `pg_cron` schedules in migrations (`0700_media_insights.sql`, `0804_about.sql`, `0805_benchmarks.sql`, `0806_collaborations.sql`, `0815_contact_retention_spam.sql`)
- `supabase/functions/dispatch-evaluation`
- `supabase/functions/careers-retention`
- `supabase/functions/security-validate-submission`
- `supabase/functions/evaluation-callback`

Netlify does not need to run these. They continue to run in Supabase as long as the same Supabase project and functions are used.

Persistent files are stored in Supabase Storage buckets:

- `public-media`
- `private-documents`
- `cv-uploads`
- `submissions`
- `data-room`

No Next.js code writes to local disk or assumes a persistent filesystem. This is compatible with Netlify's ephemeral functions.

**Classification: PASS** for architecture; **WARNING** for operational isolation because the test and production can share the same queues and storage if the same Supabase project is reused.

### 5.11 Environment variables and build-time inlining

`NEXT_PUBLIC_*` variables are compiled into the client bundle at build time. On Netlify they must be present in the **build environment**, not only in the runtime function environment. If they are missing:

- `createPublicClient()` returns `null` and pages may render empty content.
- `SITE_URL` falls back to `http://localhost:3000`.
- Canonical links, sitemap URLs, RSS links, and email links can point to the wrong host.
- The data-room magic-link redirect can point to the wrong host.

Server-only variables must be available to the Netlify Functions runtime. They must never be prefixed with `NEXT_PUBLIC_`.

See `NETLIFY_ENVIRONMENT_VARIABLES.md` for the full names and scopes.

### 5.12 Security headers and redirects

`apps/web/next.config.ts` defines:

- `X-Content-Type-Options`
- `Referrer-Policy`
- `X-Frame-Options`
- `Permissions-Policy`
- Permanent redirects for legacy technology routes

`apps/admin/next.config.ts` defines:

- `X-Robots-Tag`
- `X-Content-Type-Options`
- `X-Frame-Options`
- `Referrer-Policy`
- `Cache-Control: no-store`

Netlify supports these through the Next.js runtime, but its documentation notes that headers and redirects are evaluated after middleware, unlike standalone Next.js. The admin middleware also sets `X-Robots-Tag`, so the noindex control is redundant but not broken.

**Classification: PASS with WARNING.** Verify the actual response headers on the first Netlify deploy.

---

## 6. Feature-level readiness

| Area | Status | Notes |
|---|---|---|
| Public pages and layouts | **PASS** | App Router, Server Components, static and ISR pages. |
| Public search and filters | **PASS** | Server-side Supabase queries; no local persistence. |
| Sitemap and robots | **PASS** | Metadata routes are supported. |
| RSS | **PASS** | Route handler returns XML; Node runtime. |
| Legacy redirects | **PASS** | `next.config.ts` redirects are supported. |
| Public contact/career/collaboration forms without attachments | **PASS** | JSON/URL-encoded forms fit within limits. |
| Public forms with attachments | **BLOCKER** | 10 MB and 25 MB limits exceed Netlify's buffered request limit. |
| Press-kit download | **BLOCKER (large kits)** | Buffered ZIP can exceed 6 MB. |
| Signed document downloads | **PASS** | Redirects to Supabase signed URLs. |
| Data-room magic-link authentication | **BLOCKER until configured** | Requires Netlify URL in Supabase Auth redirects and `NEXT_PUBLIC_SITE_URL`. |
| Admin password login | **PASS with WARNING** | Netlify supports Server Actions and cookies; middleware runs at the edge. |
| Admin TOTP MFA | **PASS with WARNING** | Supabase Auth handles MFA; no Netlify-specific issue found. |
| Admin media and document uploads | **BLOCKER** | Next.js 1 MB Server Action limit and Netlify 6 MB request limit. |
| Admin revalidation calls | **WARNING** | `NEXT_PUBLIC_SITE_URL` must target the public site; do not point it at the admin host. |
| Supabase background jobs | **PASS** | They remain in Supabase. |
| Supabase Storage | **PASS** | No local disk dependency. |
| Production isolation | **BLOCKER** | Do not write to production Supabase from the Netlify test. |

---

## 7. Netlify-specific limitations that matter here

1. **Buffered payloads:** 6 MB request/response. Binary uploads are Base64-encoded, reducing the practical binary request limit to about 4.5 MB.
2. **Streamed responses:** 20 MB. A streaming ZIP implementation could raise the press-kit ceiling, but not to unlimited size.
3. **Synchronous execution:** 60 seconds. Sequential storage downloads and ZIP generation can approach this.
4. **Background functions:** 15 minutes and 256 KB payloads. The current code does not use Netlify background functions; Supabase handles background work.
5. **Middleware:** implemented via Edge Functions. The admin middleware uses no Node-only APIs, but it depends on Supabase Auth network availability.
6. **Headers/redirects:** evaluated after middleware. Verify admin `noindex` and `Cache-Control` headers after deploy.
7. **Monorepo:** one Netlify site per app; package directory and app-specific config are required.

---

## 8. What can be tested on Netlify without code changes

After creating the Netlify site configuration and setting environment variables, the following can be smoke-tested safely against a **test** Supabase project:

- Home page and all public routes
- Platform, pipeline, branch, research, media, benchmark, collaboration, investor, careers, and contact pages
- Sitemap and robots
- RSS feed
- Legacy redirects
- Image and brand asset delivery
- Read-only Supabase queries through the anon key
- Signed-download redirects, if test documents exist
- Admin login and MFA, if the admin app is deployed separately and uses test Supabase Auth
- Admin read-only pages
- Small admin uploads below 1 MB
- Small public attachments below roughly 4.5 MB
- Small press kits below 6 MB

The following should not be claimed as working until the blockers are fixed:

- 10 MB CV uploads
- 10 MB contact attachments
- 10 MB partnership documents
- 25 MB benchmark artifacts
- 25 MB admin partner documents
- Large press-kit ZIP downloads
- Production-safe write testing
- Data-room magic links without Supabase redirect configuration

---

## 9. Conclusion

The public Next.js application is a good fit for Netlify at the framework level. The incompatibilities are not primarily Next.js API incompatibilities; they are **deployment configuration, request/response size limits, Server Action body limits, and production isolation** issues.

**Recommendation:** Do not deploy the Netlify test as a full production-equivalent site yet. First complete the P0 changes in `REQUIRED_CHANGES.md`, create a separate Netlify site for `apps/web` (and optionally a second site for `apps/admin`), and point it at an isolated Supabase test project. Keep the Vercel production project, its domain, its Supabase project, and its Edge Function secrets untouched.

No production code, Supabase schema, migration, Vercel setting, or deployment was changed during this audit.
