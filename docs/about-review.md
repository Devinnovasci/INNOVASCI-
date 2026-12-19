# About upgrade: review for Gate A2

Branch `feat/about-upgrade`. Nothing merged, nothing deployed, production untouched.
Everything below was verified against the local stack (Supabase at 127.0.0.1, apps on
port 3000/3001).

## 1. What this delivers

- Every one of the 18 locked sections stays on `/about`. Heavy "will be published
  once approved" boxes are replaced by one quiet note style (`SectionNote`), so an
  empty section looks deliberate instead of broken.
- Real content for hero, company introduction, mission, vision, what we build and
  the closing call to action, plus the Governing Principle as the Organisation
  subtitle. All of it is `draft`.
- Per-section validation in the admin save path, with a field guide and an
  "Insert example" button, so an editor never starts from `{}`.
- Images are supported (hero, image_text, logo walls) with a gradient fallback, no
  layout shift, and enforced alt text. No images are shipped yet (see section 5).
- External HTTPS links are allowed for hero and CTA buttons with
  `rel="noopener noreferrer"`.
- SEO: canonical, Open Graph, Twitter card, a generated 1200x630 OG image at
  `/about/opengraph-image`, and Organization JSON-LD with `legalName`,
  `slogan` and `logo` taken only from approved text and existing brand assets.

## 2. Files changed

| File | Change |
| --- | --- |
| `packages/db/src/about-content.ts` | New `validateAboutContent`, `aboutContentExample`, `ABOUT_FIELD_GUIDE` |
| `packages/db/src/index.ts`, `packages/db/package.json` | Export the new module |
| `apps/web/lib/about-owner-text.ts` | `LEGAL_NAME`, `TAGLINE`, `MISSION`, `VISION`, `PRINCIPLE` (verbatim) |
| `apps/web/components/about.tsx` | `SectionNote`, hero images + heading fallback, `image_text`, logo items, video poster, external links, quieter empty states, subtitle line breaks, intro heading |
| `apps/web/lib/about.ts` | `ogImageUrl` from `seo_meta.og_image_id` |
| `apps/web/lib/seo.ts` | `buildAboutJsonLd` adds `legalName`, `slogan`, `logo` |
| `apps/web/app/about/page.tsx` | Metadata, canonical, OG/Twitter only when a real image exists |
| `apps/web/app/about/[...section]/page.tsx` | Metadata cleaned up |
| `apps/web/app/about/opengraph-image.tsx` | New generated OG image |
| `apps/web/next.config.ts` | Security headers, Supabase public-media remote patterns |
| `apps/admin/app/(dashboard)/about/content-editor.tsx` | New client editor with field guide, example insert, public-state note |
| `apps/admin/app/(dashboard)/about/page.tsx` | Uses the editor, adds section source map and a media URL list |
| `apps/admin/app/about-actions.ts` | Validates content before saving |
| `supabase/migrations/0821_about_content_seed.sql` | Fills empty title/subtitle/content only |
| `supabase/migrations/0822_about_content_followup.sql` | Names Materia42 on the clean technology card, adds the confirmed office as a draft presence row |
| `supabase/migrations/0823_about_content_ensure.sql` | Creates the page shell and 18 sections when absent, then fills content, so migration and seed order no longer matter |
| `supabase/tests/0821_about_content_test.sql` | Proves owner text is exact and edits are never overwritten |
| `supabase/tests/0822_about_content_followup_test.sql` | Proves Materia42, the office row and the single introduction heading |
| `apps/web/tests/unit/about-content.test.ts` | 14 validator tests |
| `apps/web/e2e/about.spec.ts` | 4 new tests, cleaner state between tests |
| `docs/about-content/*.json` | One file per section (19 files) |

## 3. Migration 0821 (additive, idempotent)

- Updates only rows on the About page with `status = 'draft'`.
- Fills `title` only when null, `subtitle` only when null, `content` only when `'{}'`.
- Never changes status, visibility, audience, order or schedule.
- Rollback note in the file header. Re-running it changes nothing.
- 851 pgTAP assertions pass, including the new About tests.
- 0823 exists because the structure seed runs after the migrations on a fresh
  database. 0821 alone saw no rows there and did nothing.

## 4. Verified results

| Check | Result |
| --- | --- |
| `npm run typecheck` / `lint` | PASS |
| `npm run typecheck -w @innovasci/admin` / `lint` | PASS |
| `npm test` | 32 PASS |
| `npm run build` / `build:admin` | PASS |
| `supabase test db` | 851 PASS on a clean database |
| About e2e (13 tests) | 13 PASS |
| Lighthouse mobile `/about` | Performance 99, Accessibility 100, Best practices 100, SEO 100 |
| Console errors at 360/768/1440 | 0 |
| Freshness after edit (production build) | Public page updates on the next request after `/api/revalidate` |

## 5. Decisions I need from you

1. Quiet notes instead of "will be published once approved" boxes. Say if you
   want the louder wording back.
2. Statistics: 3 domains and 7 programmes are ready in
   `docs/about-content/statistics.json`, but the CTA must stay last, so a new
   section cannot go after position 18. Adding statistics means inserting a
   section before the CTA, which needs your approval and a reorder decision.
3. Images: no licensed stock images were obtained. The session had no stock API
   key, and Pexels/Pixabay block automated access. I did not scrape. Gradient
   fallbacks are live; the brief with keywords, sizes and licence checklist is in
   `docs/about-image-credits.md`.
4. Values, partners, people, impact, presence, news and story stages stay draft
   or empty. Publishing any of them is your call (Gate R5).
5. Organisation subtitle carries the Governing Principle. The section title I
   wrote is "Organisation" (British) while your principle says "organization"
   (American). Say which form you want.

## 6. How to test locally

```bash
supabase db reset                 # or: supabase migration up
npm run dev                       # public site on 3000
npm run dev:admin                 # CPMS on 3001
npm run test:e2e                  # needs the e2e fixture applied first
```

To see the new content publicly, publish the section in CPMS `/about` as Super
Admin. Draft rows are invisible to visitors by design.

## 7. How to roll back

- Code: `git revert` the merge commit, or redeploy the previous Vercel build.
- Content: restore any previous version from CPMS revisions, or set the section
  back to `draft` (it disappears from the public page immediately).
- Migration: leave it. It only filled empty fields. To undo, set those rows back
  to `content = '{}'` and null titles, or restore the pre-migration backup.

## 8. Known limitations

- The scientific ecosystem diagram is clipped on narrow screens. It stays inside
  its container (no horizontal page scroll) and the "View as table" fallback
  works. A mobile layout for that diagram is a separate change.
- The hero H1 is the tagline once the hero is published, and "About INNOVASCI"
  while it is draft. If you want one stable H1, keep the tagline in the statement
  field instead.
- Local dev note: this container's local Supabase gateway rejected the new
  `sb_publishable_...` key with "Expected 3 parts in JWT". Local env files use the
  legacy anon/service JWT keys. Production key handling is unchanged.
