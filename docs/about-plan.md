# About upgrade plan

Branch `feat/about-upgrade`. Phase 1 output. No code written yet. Gate A1 approval
needed before Phase 2.

## 1. Baseline (measured in this container)

| Check | Result |
| --- | --- |
| Branch | `feat/about-upgrade`, clean, created from `main` (`2c3f3c0`) |
| Environment | Local only. Docker + local Supabase (127.0.0.1:54321/54322). No staging project, no production access. |
| `npm run typecheck` (web, admin) | PASS |
| `npm run lint` (web, admin) | PASS |
| `npm run build` (web) | PASS with local Supabase. FAIL without a database: `/sitemap.xml` times out after 3 x 60 s. Not an About defect. |
| `npm run build:admin` | PASS |
| `supabase test db` | PASS, 16 files, 830 assertions |
| `GET /about` on the production build | HTTP 200, 18 sections, all empty states |

## 2. Briefing spot-check

Confirmed as described: hero special-cased in `AboutSections`; `cta()` accepts
internal `/` hrefs only; `safeHref()` allow-list; `saveAboutSection` validates only
`page_id`, `section_type` and "content is an object"; `SectionShell` renders title
and subtitle for every non-hero section; `company_intro.heading` is read but never
rendered; `image_text` shares the `rich_text` branch and renders no image;
`values.icon`, `about_people.photo_id`, `about_milestones.image_id` are never
rendered.

Corrections to the briefing:

1. `about_settings.embed_hosts` is seeded as `[]`, not `youtube`. Custom embeds are
   blocked for every host until a Super Admin adds one. No allow-list is
   weakened by leaving it empty.
2. Story rows with `stage_label` only can be published. `about_publish_validation`
   requires `event_date` for `kind = 'milestone'` only. Seeded story rows have
   `title = stage_label`, so they pass. Re-checked: PASS.
3. There are 7 platform records, not 6: `virtual-labs` (InnovaSci Virtual Labs™)
   is seeded and is listed in `PAGE_03_PLATFORMS.pdf`. The owner FACTS name 6.
   See `docs/about-owner-questions.md` Q1.
4. `apps/web/next.config.ts` and `apps/admin/next.config.ts` have no
   `images.remotePatterns`. Remote `next/image` sources would fail. Home works
   around this with `unoptimized`. Plan adds `remotePatterns` for the Supabase host.

## 3. Findings from the "not yet investigated" list

Public read path
- `apps/web/lib/about.ts` uses the anon client with `unstable_cache` (300 s) tags
  `about`, `nav`, `branches`, `platforms`, `research`, `media`. Page files set
  `revalidate = 300`.
- Visibility is enforced twice: RLS `about_sections_public_read` (published,
  visible, public, not archived, inside publish window, parent page published) and
  the same filters in `lib/about.ts`. Data tables use `status = 'published'`,
  `is_visible`, `archived_at is null`, plus consent/confirmation flags.
- `/api/revalidate` requires `x-revalidate-secret`, accepts tags and paths.
  Admin actions call `revalidateWeb()` after every save.

SEO
- `generateMetadata` reads `seo_meta` only. No `openGraph` block, no OG image, no
  `twitter` card on `/about`. Sub-pages emit a generic description string
  ("Published only from approved company records").
- JSON-LD is `Organization` (name = "INNOVASCI", no legal name), `AboutPage`,
  `BreadcrumbList`. No `logo`, no `legalName`, no `sameAs`.

Media
- Public URL format: `{NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/{bucket}/{path}`.
  Bucket `public-media`, 10 MB, png/jpeg/webp/svg/avif. RLS allows anon read of the
  bucket; `media_assets` rows are public when `status='published'` and `is_public`.
- Upload is `uploadMedia` in `apps/admin/app/actions.ts`. The media admin page shows
  `bucket/path` but not a copyable full URL, so editors cannot easily reference an
  asset. Plan adds a read-only URL list on the About admin page (About-owned).
- `next/image` is used only by `logo.tsx` and `home.tsx` (both local or
  `unoptimized`). No remote patterns configured.

Admin coverage per data-driven section (verified in `apps/admin/app/(dashboard)/about/page.tsx`)
- values, milestones/story, people, leadership groups, presence, impact metrics,
  about menu, settings, SEO, revisions: editable on `/about`.
- platforms: `/platforms` (CPMS). branches: `/branches` (BPMS). news: `/media-insights`.
  research teasers: `/research`. No About-owned editor, by design.
- Gap: `about_people.photo_id` and `about_milestones.image_id` have no admin field
  (the renderer ignores them today). Plan exposes them only if Phase 2a keeps risk low.

## 4. Platform and branch inventory (repo-sourced)

All rows are seeded `status = 'draft'`. Sources: `supabase/seed.sql` lines 5-48
(platforms), 266-310 (branches), `PAGE_03_PLATFORMS.pdf`, `PAGE_05_BRANCHES.md`,
`BRANCH_01..06` specs.

| Name | Acronym | Category | Purpose stated in repo | Domain | Source | Status |
| --- | --- | --- | --- | --- | --- | --- |
| LifeSynthara™ | — | Scientific & discovery | AI-Powered Computational Life Sciences, Therapeutic Discovery & Precision Medicine Platform | Biotechnology | seed.sql:16, PAGE_03 | draft |
| AgriIntelliX™ | — | Scientific & discovery | AI-Powered Computational Agriculture, Plant Biotechnology & Sustainable Food Systems Platform | Agritechnology | seed.sql:22, PAGE_03 | draft |
| InnovaSci Scientific Compute Fabric | ISCF | Compute, orchestration & lab automation | Scientific compute infrastructure and orchestration (CPU, GPU, HPC, queues, scheduling) | All three | seed.sql:28, PAGE_03 | draft |
| LabSynape | — | Compute, orchestration & lab automation | Autonomous Laboratory Orchestration & Experimental Execution Platform (physical labs) | All three | seed.sql:33, PAGE_03 | draft |
| ModelForge™ | — | AI model & developer | AI Model Development, Training & Adaptation Platform | All three (AI method) | seed.sql:39, PAGE_03 | draft |
| ModelGateway™ | — | AI model & developer | Model serving, routing, APIs, access and commercialization | All three | seed.sql:45, PAGE_03 | draft |
| InnovaSci Virtual Labs™ | — | Scientific simulation & virtual lab | Virtual Laboratory, Scientific Simulation & Computational Experimentation Platform | Education and Research | seed.sql:44, PAGE_03 | draft |

| Branch | Acronym | Category | Route / launch | Domain link | Source | Status |
| --- | --- | --- | --- | --- | --- | --- |
| InnovaSci Open University | ISOU | Education | External, `launching_soon` | Education (owner FACTS) | seed.sql:278, BRANCH_05 | draft |
| InnovaSci Open Academy | ISOA | Education | External, `launching_soon` | Education | seed.sql:283, BRANCH_06 | draft |
| InnovaSci Institute of Research & Development | IIR&D | Research & Development | Internal `/research/iird`, live | Research | seed.sql:289, BRANCH_01 | draft |
| InnovaSci AI & Scientific Technologies | IAI&ST | Technology & Commercialization | Internal, live | Clean technology and advanced materials | seed.sql:295, BRANCH_04 | draft |
| InnovaSci Pharmaceuticals | IP | Technology & Commercialization | Internal, live | Biotechnology | seed.sql:300, BRANCH_02 | draft |
| InnovaSci Smart Agriculture & Food Safety | ISA&FS | Technology & Commercialization | Internal, live | Agritechnology | seed.sql:305, BRANCH_03 | draft |

Mapping the Governing Principle to repo structure:

| Principle word | Repo concept | State |
| --- | --- | --- |
| People own responsibilities | `about_people`, `about_leadership` | table exists, 0 rows |
| Departments own functions | `departments` (RMS) | table exists, 0 rows |
| Laboratories execute scientific work | `laboratories` (RMS), `research_teams` | table exists, 0 rows |
| Platforms provide technology | `platforms` | 7 rows, all draft |
| Factories commercialize validated products | nothing in the repo | no concept |
| Corporate leadership governs the organization | `about_people` group `leadership` | 0 rows |

## 5. Routes verified (no 404 risk)

`/`, `/about`, `/about/{mission,story,values,organization,leadership,team,science,presence,impact}`,
`/platforms`, `/platforms/[slug]` (7 records), `/platforms/modelgateway/marketplace`,
`/pipelines`, `/research`, `/research/iird`, `/research/[section]`, `/branches`,
`/collaborations`, `/media-insights`, `/media-insights/[section]`, `/contact`,
`/careers`, `/investors`, `/benchmarks`.

`/about/awards` stays 404 (documented and tested).
`/research/iird/departments/[slug]` is served by the catch-all
`/research/iird/[...section]`; the research teaser links resolve.

## 6. Decisions requested at Gate A1

D1. Empty locked sections on public pages.
Recommendation: public pages render a locked section only when it has real
content; sections with no data are omitted, and one quiet page-level line
replaces a stack of empty boxes on a sub-page with nothing to show. Hero and CTA
always render (they have approved defaults). The admin page gains a read-only
"public state" note per section (renders / hidden: no data) so editors know what
is live. Risk: the public page gets shorter until data is published; the owner
cannot preview a hidden section on the public site. Mitigation: the note in admin
plus the existing draft/review workflow. Consequence: the existing e2e assertion
"18 sections always" must change to the approved rule. I will update that test in
the same commit and say so.

D2. Governing Principle placement.
Recommendation: subtitle of `organization_tree` (position 9), as one paragraph.
`SectionShell` already renders the subtitle, so no new content slot is needed. I
will add `whitespace-pre-line` to the subtitle so a future line break renders
without another code change. If you prefer one sentence per line, say so and I
will store the same words with line breaks only. Alternative (not recommended):
`rich_text` at position 19, which puts it after the CTA.

D3. Hero Title and Subtitle fallback.
Recommendation: yes, fall back. `heading` = content `heading`, else section
`title`, else the tagline default; `statement` = content `statement`, else
`subtitle`. Backward compatible because existing JSON still wins.

D4. `safeHref` extension.
Recommendation: add `/pipelines` and `/contact` to the teaser prefixes, and allow
`https://` external links on hero and CTA buttons with `rel="noopener noreferrer"`
and a new-tab label. Every internal prefix stays a route that exists.

D5. Validation.
The repo has no zod. Recommendation: one shared pure validator module with
per-section schemas, used by `saveAboutSection`. No new dependency. Unknown keys
are kept. Mission, Vision and Principle bodies get a 4,000 character limit, well
above their real length, and a test proves the exact strings pass.

D6. Images.
Recommendation: `src` accepts a site-relative path or an https URL on the
Supabase public-media host. `next/image` with `sizes`; `remotePatterns` added from
`NEXT_PUBLIC_SUPABASE_URL` plus `*.supabase.co`. Gradient fallback when an image
is missing or fails. Alt text required whenever `src` is set. Phase 3 uses
Unsplash/Pexels/Pixabay, verified licences, WebP, credit file. If the licence
check cannot be completed, the slot keeps its gradient and the file records why.

D7. Statistics.
Recommendation: publish 3 domains and 7 AI-powered R&D programmes. Do not publish
a platform count until you resolve Q1 (6 named vs 7 records).

## 7. Change plan, risk and order

| # | File | Change | Risk |
| --- | --- | --- | --- |
| 1 | `packages/db/src/about-content.ts` (new), `index.ts` | Pure per-section validators, shared by web and admin | Low. No DB, no render path. |
| 2 | `apps/web/components/about.tsx` | Image support (hero, image_text, logo_wall, partner_grid), external CTA hrefs, `whitespace-pre-line` subtitle, empty-section policy, consistent empty states | Medium. Touches every public About page. Covered by e2e + screenshots. |
| 3 | `apps/web/lib/about.ts` | Optional media URL resolution for About image fields; no change to visibility rules | Low. Read-only. |
| 4 | `apps/web/app/about/page.tsx`, `[...section]/page.tsx` | `openGraph`, canonical, OG image, richer JSON-LD (`legalName`, `logo`, `sameAs` from confirmed rows) | Low. Metadata only. |
| 5 | `apps/web/lib/seo.ts` | `buildAboutJsonLd` gains optional legal name and logo | Low. Shared by other pages only through About. |
| 6 | `apps/web/next.config.ts` | `images.remotePatterns` for the Supabase host | Low. |
| 7 | `apps/admin/app/about-actions.ts` | Call the validator; clear error messages; keep role checks | Medium. Saves only; no schema change. |
| 8 | `apps/admin/app/(dashboard)/about/page.tsx` | Field guide per section type, "Insert example" button, "where to edit" notes for data-driven sections, media URL list, public-state note | Low. Admin UI only. |
| 9 | `supabase/migrations/0821_about_content_seed.sql` (new) | Fill title/subtitle/content only where content is `{}` and title/subtitle are null; status stays `draft` | Medium. Additive, idempotent, rollback note. Applied locally only. |
| 10 | `supabase/tests/0821_about_content_test.sql` (new) | Prove seeded Mission/Vision/Principle match the approved strings; prove the migration does not overwrite edited content | Low. Test only. |
| 11 | `apps/web/tests/unit/about-content.test.ts` (new) | Validator unit tests | Low. |
| 12 | `apps/web/e2e/about.spec.ts` | Extend: images, CTA targets, hidden-empty policy, axe at 360/768/1440 | Low. Test only, one assertion updated per D1. |
| 13 | `apps/web/public/images/about/*`, `docs/about-image-credits.md` | Phase 3 assets and credits | Low. Static files only. |
| 14 | `docs/about.md`, `docs/about-review.md`, `docs/about-sources.md`, `docs/about-owner-questions.md`, `docs/about-editing-guide.md` | Documentation | Low. |

Not changed: RLS, roles, triggers, guards, embed allow-list, publish workflow,
platform/branch/research records, other pages, dependencies.

Priority order: 1, 2, 7, 6, 3, 4, 5, 8, 9, 10, 11, 12, 13, 14.

## 8. Test plan

- Unit: validators (valid, wrong type, bad URL, over-long, unknown keys, owner text
  passes unchanged).
- pgTAP: additive file for the content seed, exact-string assertions.
- e2e: existing About spec, extended. Empty-state policy, image alt text, external
  CTA rel/target, 18 vs visible-section rule, axe.
- Build both apps; screenshots at 360, 768, 1440; Lighthouse mobile.

## 9. Known gaps that are not code

- 0 departments, 0 laboratories, 0 people, 0 presence rows, 0 metrics, 0 partners,
  0 news. All About data-driven sections stay empty until you supply records.
- Every platform and branch record is `draft`, so the ecosystem, organization and
  technology teasers stay empty on the public site until they are published.
- No clean-technology platform record exists. The Clean Technology card will link
  to `/platforms` without naming a platform.
- No "factories" concept exists in the repo.
