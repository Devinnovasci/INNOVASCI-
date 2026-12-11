# BRANCH 05 — InnovaSci Open University (ISOU)

Read `00_FOUNDATION.md` and `PAGE_05_BRANCHES.md` first; both are binding. Do not ask clarifying questions. ISOU is an **EXTERNAL, independent platform, NOT built in this repo.** This spec covers its launch card on `/branches`, its `branches` record, the outbound redirect, admin editing and an optional honest placeholder route.

## 1. Locked facts (source: Branches page prompt)
- InnovaSci Open University (ISOU); category EDUCATION ("Build knowledge. Develop scientific talent."); `entity_type=PLATFORM`, `destination_type=EXTERNAL`, `internal_route=null`.
- Independent platform with no InnovaSci-site route; Branches never renders or embeds its content (no iframe).
- Typical launch: New Tab, CTA "Open InnovaSci Open University ↗"; admin-configurable, never hard-coded by name.
- Source card sample: card shows "InnovaSci Open University / ISOU / Higher education platform / Explore Platform".
- Never ISCF/LabSynape (those are Platforms).
- TODO-from-owner: external URL/domain, logo, thumbnail, tagline, launch date, exact descriptor wording, features, audience, pricing, accreditation, partners.

## 2. Branches record (PAGE_05 §5; seed = structure only, `draft`)
| Field | Value |
|---|---|
| slug / short_name | `open-university` / `ISOU` |
| category | Education |
| entity_type / destination_type | PLATFORM / EXTERNAL |
| launch_behavior | `new_tab` default, editable |
| external_url | Not seeded; Super Admin enters, HTTPS only (TODO-from-owner) |
| short_description | "Higher education platform" is the source sample; confirm with owner (TODO-from-owner) |
| cta_label | Default "Open InnovaSci Open University" + `↗`; editable |

**Env-configurable URL.** Server-only env `ISOU_EXTERNAL_URL` (HTTPS) is a fallback: resolved URL = `branches.external_url` if set, else the env var, else null. DB wins. The env value gets the same HTTPS rule and `check-external-url` validation and reaches the client only via the resolved `v_public_branches` output, never `NEXT_PUBLIC_*`.

**Launching-soon state** (additive migration `0501_branches_launch_status.sql`): enum `branch_launch_status ('launching_soon','live')`, column `launch_status` NOT NULL default `launching_soon`.
- `launching_soon`: "Launching soon" badge and a disabled CTA with no `href`. No date unless Super Admin enters one.
- `live`: requires a resolved valid HTTPS URL (trigger); normal `<LaunchLink>` (↗, `rel="noopener noreferrer"`, "opens in a new tab" announced).
- Publishing in `launching_soon` without a URL is allowed.
- Required PAGE_05 fix: its EXTERNAL check demands `external_url` on every row, which breaks the draft seed and this state. Replace with `destination_type <> 'EXTERNAL' or internal_route is null` plus `status <> 'published' or launch_status <> 'live' or destination_type <> 'EXTERNAL' or external_url is not null`.

## 3. Allowed / forbidden claims
Allowed: the name; "independent InnovaSci platform" in Education; the category tagline; "Higher education platform" (source sample text); anything a Super Admin publishes in BPMS.
Forbidden unless published in BPMS: dates, "now open/enrolling", course or program counts, degrees, accreditation, partner or university names, learner numbers, pricing, rankings, testimonials, screenshots, any claim it is hosted by or part of this site, any link to ISCF/LabSynape/Virtual Labs.

## 4. Card on `/branches`
Generic `<BranchCard>`/`<LaunchLink>`; no `ISOU` conditionals. Shows logo, thumbnail, name, acronym, type "Independent Platform", description, status badge, CTA. Missing logo/thumbnail: text-only card, never a fake logo.

## 5. Redirect / interstitial
- Normal: direct link, no interstitial, works without JS; `/api/track-branch` beacon (`external_redirect`) never blocks navigation.
- `live` with `external_url_ok=false`: card stays a link, admin sees a warning; never auto-unpublish.
- Optional `/go/open-university` Route Handler (no service role): resolves URL server-side, 307s, 404s unless `live`; host must pass BPMS Domain Management allow-list and HTTPS. The target is never read from a query string.

## 6. Optional placeholder route `/open-university`
Build only if the owner asks. Server page, `noindex` until live: name heading, one line ("InnovaSci Open University is an independent platform. It is launching soon."), link back to `/branches`; when live, one external link (or 308 to it). Text from the `branches` row; no marketing copy, features or forms. Not in nav or sitemap.

## 7. Admin (BPMS)
| Field | Who may edit |
|---|---|
| `external_url`, `launch_behavior`, `launch_status`, `destination_type`, category, order, visibility, publish | Super Admin only (column-level trigger) |
| name, short_name, tagline, short_description, key_focus, cta_label, logo, thumbnail | Content Admin (draft/in_review), Super Admin |
| link-check schedule, revalidation, media health | System Admin (no entity edits) |
Going `live`: Super Admin runs "Validate external URL"; failure needs a logged confirmation. Audited, revisioned.

## 8. Acceptance checklist
- [ ] Draft seed row has no URL, copy or assets; migrations apply.
- [ ] `launching_soon`: badge, CTA without `href`, announced as "Launching soon".
- [ ] `live`: ↗, `rel="noopener noreferrer"`, new tab announced; env fallback used only when DB URL is null.
- [ ] Non-HTTPS URL, or `live` without URL, rejected.
- [ ] Content Admin cannot change URL, state or behavior (pgTAP).
- [ ] No iframe or inline content; grep finds no `ISOU` in conditional logic.
- [ ] Placeholder (if built) has no unsourced claim.
- [ ] Unpublished record absent from page, menu, JSON-LD, sitemap.

## 9. Anti-patterns
- Inventing or seeding a URL, date, description, logo or feature list.
- Treating ISOU as an internal sub-site, or embedding/proxying it.
- Hard-coding URL, icon or tab behavior; exposing the env var to the client.
- Redirect targets from user input; omitting `rel="noopener noreferrer"`.
- A fake "Enroll now" button or countdown while `launching_soon`.
- Putting ISCF, LabSynape or other infrastructure under this branch.
