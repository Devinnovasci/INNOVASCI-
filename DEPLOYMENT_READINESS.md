# InnovaSci — Netlify Deployment Readiness

**Audit date:** 2026-12-12  
**Decision:** **NOT READY for full functional parity.**  
**Safe next step:** Read-only public-site smoke test after the P0 configuration items are approved and applied.

---

## 1. Readiness verdict

| Question | Answer |
|---|---|
| Can the public Next.js app build on Netlify? | **Likely yes**, after a Netlify site and package directory are configured. The existing CI build passes, and Netlify supports Next.js 15 App Router. |
| Can the full public site run with all forms and uploads? | **No.** Large uploads and the press-kit ZIP exceed Netlify's buffered payload limits. |
| Can the admin app run on Netlify? | **Partially.** Login, MFA, and read-only pages are structurally compatible. Large uploads via Server Actions are blocked by the 1 MB Next.js default and Netlify's 6 MB request limit. |
| Can the test use production Supabase safely? | **No for writes.** A write-enabled test can modify production data. Use a separate Supabase project or a read-only configuration. |
| Is Payload CMS present? | **No.** The repository uses a custom Next.js + Supabase admin. The Payload assumption is a scope mismatch. |
| Is Vercel at risk from this audit? | **No.** No Vercel setting, domain, environment variable, or deployment was changed. |

---

## 2. Readiness scorecard

| Area | Status | Why |
|---|---|---|
| Next.js framework compatibility | **PASS** | Next.js 15.5.29 App Router is within Netlify's supported range. |
| Build reproducibility | **WARNING** | Node is not pinned; local is Node 24, CI is Node 22. |
| Monorepo deployment configuration | **BLOCKER** | No Netlify site/package configuration exists. |
| Public page rendering | **PASS** | Server Components, ISR, static routes, metadata routes. |
| Public API routes | **PASS** | All use Node runtime; no Edge-only APIs. |
| Public forms without files | **PASS** | Body sizes are small. |
| Public forms with files | **BLOCKER** | 10 MB and 25 MB limits exceed Netlify's buffered request limit. |
| Press-kit download | **BLOCKER for large kits** | Buffered ZIP response can exceed 6 MB. |
| Signed document downloads | **PASS** | Redirects to Supabase signed URLs. |
| Data-room magic links | **BLOCKER until configured** | Requires Netlify URL in Supabase Auth redirects and `NEXT_PUBLIC_SITE_URL`. |
| Admin authentication | **PASS with WARNING** | Middleware and Server Actions are supported; edge middleware adds a Supabase call per request. |
| Admin large uploads | **BLOCKER** | Next.js 1 MB Server Action default and Netlify 6 MB request limit. |
| Supabase database connectivity | **PASS** | Same client code and credentials work. No schema change required. |
| Supabase production isolation | **BLOCKER** | A write-enabled test on production Supabase can mutate production. |
| Revalidation and ISR | **PASS with WARNING** | Netlify supports both; production Edge Function secrets still point at Vercel. |
| Background jobs | **PASS** | Supabase `pg_cron` and Edge Functions remain in Supabase. |
| Persistent storage | **PASS** | Supabase Storage; no local disk dependency. |
| Secret handling | **PASS with WARNING** | Service-role client is server-only; verify bundle scanning on Netlify. |
| Security headers | **PASS with WARNING** | Netlify supports Next headers, but evaluates them after middleware. |
| Vercel coexistence | **PASS** | Separate Netlify site; no Vercel changes. |

---

## 3. Go / no-go checklist

### Required before any Netlify deploy

- [ ] Approve the audit and the changes in `REQUIRED_CHANGES.md`.
- [ ] Create a Netlify site for `apps/web`.
- [ ] Set the Netlify package directory to `apps/web`.
- [ ] Leave the base directory at the repository root.
- [ ] Add `apps/web/netlify.toml` with the public build command and Node 22.
- [ ] Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` in the Netlify build environment.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the Netlify test URL, not Vercel production.
- [ ] Decide whether the test is read-only or write-enabled.
- [ ] For read-only: omit `SUPABASE_SERVICE_ROLE_KEY` and accept that forms are disabled.
- [ ] For write-enabled: create a separate Supabase test project and use its URL, anon key, and service-role key.
- [ ] Add the Netlify data-room callback URL to the **test** Supabase Auth redirect allow-list.
- [ ] Confirm the Vercel production project is not connected to the Netlify site.
- [ ] Confirm no production Supabase webhook or Edge Function secret is changed.

### Required before claiming full functional parity

- [ ] Direct-to-Supabase upload flow for 10 MB and 25 MB public uploads.
- [ ] Direct-to-Supabase upload flow for 10 MB and 25 MB admin uploads.
- [ ] Press-kit ZIP streaming or asynchronous generation.
- [ ] Test of every public form with a file near the new limit.
- [ ] Test of admin media, data-room, and partnership document uploads.
- [ ] Test of data-room magic-link callback on the Netlify domain.
- [ ] Test of `/api/revalidate` from the admin site to the public site.
- [ ] Verify `X-Robots-Tag` and `Cache-Control` on admin responses.
- [ ] Verify service-role material is absent from the public client bundle.

---

## 4. Safe, reversible test plan

This plan assumes the audit has been approved. It does not deploy anything by itself.

### Phase A — Read-only public smoke test

**Goal:** Verify Netlify hosting, Next.js rendering, routing, headers, and Supabase reads without writing to production.

1. Create a Netlify site from the repository.
2. Set the package directory to `apps/web`.
3. Leave the base directory at the repository root.
4. Add the approved `apps/web/netlify.toml`.
5. Set only:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL`
6. Deploy a Deploy Preview, not a production domain.
7. Verify:
   - `/` renders
   - `/platforms` renders
   - `/pipelines` renders
   - `/about` renders
   - `/research` renders
   - `/media-insights` renders
   - `/investors` renders
   - `/careers` renders
   - `/contact` renders
   - `/sitemap.xml` is valid
   - `/robots.txt` is valid
   - `/pipelines/rss.xml` is valid
   - legacy redirects return the expected status
   - security headers are present
8. Confirm no Netlify function errors in the deploy log.
9. Confirm the Vercel production domain is unchanged.

**Expected limitation:** forms that need the service-role key will fail closed. Do not report them as working.

### Phase B — Isolated write test

**Goal:** Verify forms and admin writes without touching production.

1. Create a separate Supabase test project.
2. Apply the existing migrations to the test project. Do not apply production data.
3. Create test Auth users and test Storage objects only.
4. Point the Netlify site at the test project.
5. Add the test Netlify URL to the test Supabase Auth redirect allow-list.
6. Test public forms with test data.
7. Test admin login, MFA, and small uploads.
8. Test large uploads only after the direct-upload changes are implemented.
9. Test `/api/revalidate` with the test secret.
10. Confirm no production Supabase records, users, or storage objects were created.

### Phase C — Full parity validation

Only after the P0 upload and press-kit changes are implemented:

1. Test 10 MB CV, contact, and partnership uploads.
2. Test 25 MB benchmark artifacts and admin documents.
3. Test a press kit larger than 6 MB.
4. Test data-room magic-link sign-in on the Netlify domain.
5. Test admin-to-public revalidation.
6. Run the existing Playwright suite against the Netlify URL, using test Supabase and test fixtures.
7. Run Lighthouse against the Netlify URL.
8. Confirm client bundles contain no service-role material.

---

## 5. Verification commands

These are examples for the test environment only. Do not run them against production with write credentials.

### Headers and routing

```bash
curl -I https://<netlify-site>/
curl -I https://<netlify-site>/platforms
curl -I https://<netlify-site>/smart-agriculture-food-safety
```

Check for:

- Expected 200 or redirect status
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy`
- `X-Frame-Options`
- `Permissions-Policy`

### Sitemap, robots, and RSS

```bash
curl -sS https://<netlify-site>/sitemap.xml | head
curl -sS https://<netlify-site>/robots.txt
curl -sS https://<netlify-site>/pipelines/rss.xml | head
```

Confirm absolute URLs use the Netlify test host, not `localhost` or the Vercel production host.

### Revalidation

```bash
curl -X POST https://<netlify-site>/api/revalidate \
  -H "content-type: application/json" \
  -H "x-revalidate-secret: $REVALIDATE_SECRET" \
  -d '{"tags":["home","nav"],"paths":["/"]}'
```

Use the test secret only.

### Service-role bundle scan

```bash
node scripts/check-no-service-role.mjs apps/web/.next/static
```

This should report no service-role material.

### Playwright against Netlify

Only with a test Supabase project and test fixtures:

```bash
PLAYWRIGHT_BASE_URL=https://<netlify-site> npm run test:e2e
```

Do not run write-heavy tests against production Supabase.

---

## 6. Rollback plan

The test is reversible without touching production:

1. Delete or unpublish the Netlify site.
2. Remove the Deploy Preview URL from any test notes.
3. If a separate Supabase test project was created, pause or delete it after collecting evidence.
4. Remove the proposed `netlify.toml` files if the test is abandoned.
5. Confirm the Vercel production domain still resolves and serves the expected deployment.
6. Confirm production Supabase migrations, Auth settings, Edge Function secrets, and webhooks are unchanged.

No database rollback is needed because this audit performed no migrations, seeds, or writes.

---

## 7. What can be signed off now

| Item | Can be signed off? |
|---|---|
| Audit completed | Yes |
| No production code changed | Yes |
| No Supabase schema changed | Yes |
| No Vercel configuration changed | Yes |
| Public read-only Netlify test prepared | Not until P0 config is applied |
| Full public functional parity | No |
| Admin functional parity | No |
| Production-safe write testing | No |

---

## 8. Final recommendation

Proceed in this order:

1. Approve `REQUIRED_CHANGES.md`.
2. Create the Netlify public site with the package directory and Node 22.
3. Run the read-only public smoke test against the production anon key.
4. If forms must be tested, create an isolated Supabase test project first.
5. Implement direct-to-Supabase uploads and press-kit streaming before claiming full parity.
6. Keep Vercel production and production Supabase untouched throughout.

**Current state:** audit complete, no implementation started, no deployment performed.
