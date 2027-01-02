# InnovaSci CMS — JSON content schema reference

**Applies to:** this repository, migration head `0823_about_content_ensure.sql`,
Next.js 15.5 public site (`apps/web`) and CPMS (`apps/admin`).

This document describes the JSON that the CMS **already accepts today**. Every
field, limit, enum and rule below is read out of the implementation, not designed
for this document:

| What | Where it is defined |
| --- | --- |
| About section validator, field limits, editor examples | `packages/db/src/about-content.ts` |
| About tables and publish rules | `supabase/migrations/0804_about.sql` |
| Home tables | `supabase/migrations/0819_home.sql` |
| Page and section tables | `supabase/migrations/0001_foundation.sql`, `0802_branch_sites.sql` |
| Media (`content_items`) tables | `supabase/migrations/0700_media_insights.sql` |
| Media body rendering | `apps/web/app/media-insights/[section]/[slug]/page.tsx` |
| Contact section and form configuration | `supabase/migrations/0809_contact.sql`, `apps/admin/app/contact-actions.ts` |
| HTTP payloads | `apps/web/app/api/*/route.ts` |
| TypeScript row types | `packages/db/src/database.types.ts` |

Every `json about:<section-type>` example in this file is validated against
`validateAboutContent()` by `apps/web/tests/unit/cms-doc.test.ts`.

---

## 1. Three different JSON layers — do not mix them

The word "JSON" refers to three distinct things in this system. Mixing them up is
the most common source of rejected content.

| Layer | Example | Who accepts it |
| --- | --- | --- |
| **A. Database JSONB** | `about_sections.content`, `page_sections.data`, `content_items.body` | Postgres. Stored as-is after the editor or action writes it. |
| **B. Editor payload** | The text you paste into a CPMS `Content JSON` textarea, or the `FormData` a server action builds from a form | The validator in `packages/db/src/about-content.ts` and the server action. |
| **C. HTTP payload** | `POST /api/revalidate`, `POST /api/track-view` | A Next.js Route Handler. Never stored as content. |

This document separates them. Sections 2–7 are layer A/B (content). Section 8 is
layer C (HTTP).

### Common vocabulary

| Term | Rule |
| --- | --- |
| `status` | Enum `content_status`: `draft`, `in_review`, `approved`, `published`, `archived`. |
| `slug` | Must match `^[a-z0-9]+(-[a-z0-9]+)*$` (lowercase, digits, single hyphens, no leading or trailing hyphen). |
| `route` | Must start with `/`. Rows validated by the About/branch triggers use `^/[a-z0-9/#_-]*$`; pages use `^/[a-z0-9/-]*[a-z0-9]$` or exactly `/`. |
| Internal link | A string starting with a single `/`, for example `/platforms`. `//host` is rejected. |
| External link | An `https://` URL. Plain `http://` is rejected wherever HTTPS is required. |
| Paragraphs | Plain text, paragraphs separated by a **blank line** (`\n\n`). There is no HTML and no Markdown. Renderers use `whitespace-pre-line`. |
| Media reference | `{ "src": "/images/… or https://…", "alt": "…" }`. `alt` is mandatory and must be at least 3 characters. |
| Unknown keys | Kept and stored unchanged. Adding a key that the renderer does not read is not an error, but it will not be displayed. |
| Empty values | `""`, `null` and a missing key are all treated as "not set". Text limits apply to non-empty strings. |

---

## 2. About module — `about_sections.content`

Row shape (`public.about_sections`):

| Column | Type | Notes |
| --- | --- | --- |
| `page_id` | uuid | Must point at the About `pages` row. |
| `section_type` | enum `about_section_type` | One of the 28 values listed in §2.1. |
| `title` | text, nullable | Section heading stored as a column, not in JSON. |
| `subtitle` | text, nullable | Section subheading stored as a column. |
| `content` | jsonb, default `{}` | **This is the JSON described below.** Must be an object, never an array. |
| `display_order` | int | Unique per page (deferred constraint). |
| `is_visible` | boolean | `false` hides the section even when published. |
| `is_featured` | boolean | Optional emphasis flag. |
| `audience` | enum `section_audience` | `public` or `authenticated_preview`. Only `public` renders on the website. |
| `publish_at`, `unpublish_at` | timestamptz | Publication window. `unpublish_at` must be later than `publish_at`. |
| `status` | `content_status` | See §7. |
| `version` | int | Incremented automatically on every update. |
| `archived_at` | timestamptz | Non-null rows are never public. |

### 2.1 Section types

```
hero, company_intro, rich_text, mission, vision, values_grid, story_timeline,
what_we_build, scientific_ecosystem, organization_tree, people_grid,
research_teaser, technology_teaser, global_presence, partnerships_teaser,
impact_metrics, milestones, latest_news, cta, platform_grid, technology_grid,
statistics, map, logo_wall, partner_grid, image_text, video, custom_embed
```

**Data-driven types never read `content`.** These build themselves from their own
tables and ignore the JSON entirely:

```
values_grid, story_timeline, scientific_ecosystem, organization_tree, people_grid,
research_teaser, technology_teaser, global_presence, impact_metrics, milestones,
latest_news, platform_grid, technology_grid, map
```

Sending JSON for a data-driven type is accepted and stored, but nothing renders
from it. Edit the records instead (Values, Milestones, People, Presence, Impact
metrics — the section editor links to each module).

### 2.2 Field schema per section type

Limits are enforced by `validateAboutContent()`. `≤` is characters unless stated
otherwise.

#### `hero`

| Field | Type | Required | Limit / values |
| --- | --- | --- | --- |
| `eyebrow` | string | optional | ≤ 120 |
| `heading` | string | optional | ≤ 160 |
| `statement` | string | optional | ≤ 1000 |
| `body` | string | optional | ≤ 4000 |
| `visual_steps` | string[] | optional | ≤ 8 items, each ≤ 60 |
| `primary_cta` | `{label, href}` | optional | `label` ≤ 80; `href` internal or `https://` |
| `secondary_cta` | `{label, href}` | optional | same as `primary_cta` |
| `image` | `{src, alt}` | optional | see media rules |
| `images` | `{src, alt}[]` | optional | ≤ 3 images |

If a CTA object is present, **both** `label` and `href` are required.

#### `company_intro`

| Field | Type | Required | Limit |
| --- | --- | --- | --- |
| `heading` | string | optional | ≤ 160 |
| `body` | string | optional | ≤ 1500 |
| `long_body` | string | optional | ≤ 20000, blank line between paragraphs |
| `primary_areas` | string[] | optional | ≤ 12 items, each ≤ 80 |

#### `mission` and `vision`

| Field | Type | Required | Limit |
| --- | --- | --- | --- |
| `body` | string | optional | ≤ 4000 |
| `statement` | string | optional | ≤ 4000 |

Rendered by `/about/mission` ("Mission & Vision", `ABOUT_SUBPAGES.mission`). Use
owner-approved wording only — the renderer prints nothing when a field is empty
rather than substituting placeholder text.

#### `rich_text`

| Field | Type | Required | Limit |
| --- | --- | --- | --- |
| `body` | string | optional | ≤ 20000 |

#### `image_text`

| Field | Type | Required | Limit / values |
| --- | --- | --- | --- |
| `heading` | string | optional | ≤ 160 |
| `body` | string | optional | ≤ 20000 |
| `layout` | string | optional | `"left"` or `"right"` — any other value is rejected |
| `image` | `{src, alt}` | optional | see media rules |

#### `what_we_build`

| Field | Type | Required | Limit |
| --- | --- | --- | --- |
| `items` | object[] | optional | ≤ 8 items |
| `items[].label` | string | optional | ≤ 80 |
| `items[].description` | string | optional | ≤ 400 |
| `items[].href` | string | optional | **internal path only** (`/platforms`) |
| `items[].platform` | string | optional | ≤ 80 |

#### `partnerships_teaser`

| Field | Type | Required | Limit |
| --- | --- | --- | --- |
| `partner_types` | string[] | optional | ≤ 12 items, each ≤ 80 |

Category labels only ("Universities", "Research Institutions") — never partner
names.

#### `cta`

| Field | Type | Required | Limit |
| --- | --- | --- | --- |
| `heading` | string | optional | ≤ 160 |
| `body` | string | optional | ≤ 600 |
| `primary_cta` | `{label, href}` | optional | see §2.3 |
| `secondary_cta` | `{label, href}` | optional | see §2.3 |

#### `statistics`

| Field | Type | Required | Limit |
| --- | --- | --- | --- |
| `items` | object[] | optional | ≤ 8 items |
| `items[].value` | string | optional | ≤ 40 |
| `items[].label` | string | optional | ≤ 120 |
| `items[].source` | string | optional | ≤ 200 |
| `items[].as_of` | string | optional | ≤ 40 |

Figures must be verified. `value` is a **string** so `"3"`, `"12+"` and `"≈40%"` are
all valid.

#### `logo_wall` and `partner_grid`

| Field | Type | Required | Limit |
| --- | --- | --- | --- |
| `items` | object[] | optional | ≤ 24 items |
| `items[].label` | string | optional | ≤ 120 |
| `items[].href` | string | optional | internal or `https://` |
| `items[].logo` | `{src, alt}` | optional | see media rules |

#### `video`

| Field | Type | Required | Limit |
| --- | --- | --- | --- |
| `url` | string | optional | must start with `https://` |
| `poster` | `{src, alt}` | optional | see media rules |

#### `custom_embed`

| Field | Type | Required | Limit |
| --- | --- | --- | --- |
| `url` | string | optional | `https://` **and** the host must be on the allow-list |

Super Admin only. The database trigger `about_section_guard()` rejects the write if
the host is not listed in `about_settings` under key `embed_hosts` (a JSON array of
hostnames).

### 2.3 Nested object contracts

**CTA** — `primary_cta`, `secondary_cta`:

```json
{ "label": "Explore Our Platforms", "href": "/platforms" }
```

* `label`: string, ≤ 80 characters, required when the object exists.
* `href`: string, required when the object exists. Internal path (`/…`) or
  `https://…`. A bare `http://` URL, `#anchor`, `mailto:` and `tel:` are rejected.

**Image** — `image`, `images[]`, `items[].logo`, `poster`:

```json
{ "src": "/images/about/hero.webp", "alt": "Abstract network of connected points" }
```

* `src`: string, ≤ 2000 characters, cannot be empty. Allowed forms:
  * an internal site path starting with `/`;
  * an `https://` URL on the project media host (`NEXT_PUBLIC_SUPABASE_URL`);
  * an `https://` URL on any `*.supabase.co` host.
    Any other host is rejected with `… .src host must be the project media host …`.
* `alt`: string, 3–220 characters, required.

Uploaded media on Supabase Storage resolves to:

```
https://<project>.supabase.co/storage/v1/object/public/public-media/<path>
```

`src` may be that absolute URL, or a `/images/...` path served by the web app.

### 2.4 Complete About examples

Each block below is validated by the documentation test.

**Hero**

```json about:hero
{
  "eyebrow": "AI-Powered Research and Development",
  "heading": "Intelligence for Life, Innovation for Tomorrow",
  "statement": "InnovaSci builds AI-driven scientific platforms across biotechnology, agritechnology, clean technology and advanced materials.",
  "body": "We connect education, research, technology and commercialisation so that scientific work reaches the people who need it.",
  "visual_steps": ["Education", "Research", "Technology", "Commercialisation", "Impact"],
  "primary_cta": { "label": "Explore Our Platforms", "href": "/platforms" },
  "secondary_cta": { "label": "Explore Our Research", "href": "/research" },
  "images": [
    {
      "src": "/images/about/hero.webp",
      "alt": "Abstract visualisation of connected scientific data points"
    }
  ]
}
```

**Company overview (`company_intro`)**

```json about:company_intro
{
  "heading": "Who we are",
  "body": "InnovaSci is an AI-driven scientific innovation company.",
  "long_body": "InnovaSci brings artificial intelligence, laboratory science and engineering together in one operating model.\n\nOur teams work across four domains: biotechnology, agritechnology, clean technology and advanced materials.\n\nEvery programme is published only after scientific and technical sign-off.",
  "primary_areas": ["Biotechnology", "Agritechnology", "Clean Technology and Advanced Materials"]
}
```

**Mission**

```json about:mission
{
  "body": "To accelerate scientific discovery that improves human health, food security, environmental sustainability and industrial capability."
}
```

**Vision**

```json about:vision
{
  "body": "A world where AI-assisted science turns difficult problems into practical solutions within a single generation.",
  "statement": "Intelligence for life, innovation for tomorrow."
}
```

**Rich text**

```json about:rich_text
{
  "body": "InnovaSci operates as a single research and development organisation with several connected branches.\n\nEach branch runs its own programmes, laboratories and partnerships while sharing one scientific review process, one platform registry and one publication pipeline."
}
```

**Image and text**

```json about:image_text
{
  "heading": "Science, engineered",
  "body": "Platforms are designed for repeatability: an experiment on one platform can be reproduced on another with the same data model.\n\nThis is what makes our results comparable across domains.",
  "layout": "right",
  "image": {
    "src": "/images/about/laboratory.webp",
    "alt": "Researcher operating an automated laboratory instrument"
  }
}
```

**What we build**

```json about:what_we_build
{
  "items": [
    { "label": "Biotechnology", "description": "Platforms for molecular discovery and bioprocess design.", "href": "/platforms" },
    { "label": "Agritechnology", "description": "Tools for crop resilience and food safety.", "href": "/platforms" },
    { "label": "Clean Technology and Advanced Materials", "description": "Materials and processes that reduce industrial impact.", "href": "/platforms" },
    { "label": "Commercialisation", "description": "A route from validated result to partnership and licence.", "href": "/collaborations" }
  ]
}
```

**Statistics**

```json about:statistics
{
  "items": [
    { "value": "3", "label": "Research domains", "source": "InnovaSci operating structure", "as_of": "2026" },
    { "value": "7", "label": "AI-powered R&D programmes", "source": "Platform registry", "as_of": "2026" }
  ]
}
```

**Call to action**

```json about:cta
{
  "heading": "Work with InnovaSci",
  "body": "Partner with our research teams or bring a scientific challenge to the platform.",
  "primary_cta": { "label": "Contact InnovaSci", "href": "/contact" },
  "secondary_cta": { "label": "Explore Collaborations", "href": "/collaborations" }
}
```

**Partner types**

```json about:partnerships_teaser
{
  "partner_types": ["Universities", "Research Institutions", "Industry Partners", "Public Bodies"]
}
```

**Logo wall**

```json about:logo_wall
{
  "items": [
    {
      "label": "Example University",
      "href": "https://example.com",
      "logo": { "src": "/images/about/partner-example.webp", "alt": "Example University logo" }
    }
  ]
}
```

**Video**

```json about:video
{
  "url": "https://www.youtube.com/watch?v=00000000000",
  "poster": { "src": "/images/about/video-poster.webp", "alt": "Still frame from the InnovaSci introduction video" }
}
```

**Custom embed** (Super Admin, allow-listed host)

```json about:custom_embed
{
  "url": "https://www.youtube.com/embed/00000000000"
}
```

---

## 3. Home — `page_sections.data` for route `/`

The Home page owns exactly thirteen sections, in this order
(`HOME_SECTION_ORDER` in `apps/web/lib/home.ts`):

```
hero, about_teaser, ecosystem, platforms_teaser, pipelines_teaser,
branches_teaser, research_teaser, benchmarks_teaser, media_teaser,
collaborations_teaser, investors_teaser, careers_teaser, contact_cta
```

Row shape (`public.page_sections`): `page_id`, `type`, `position`, `data` (jsonb
object), `status`, `archived_at`.

Keys read from `data`:

| Section | Keys |
| --- | --- |
| `hero` | `heading`, `body`, `image_url`, `image_alt`, `image_width`, `image_height` |
| every other section | `heading`, `body` |

`image_width` / `image_height` are read with `Number(...)` and default to `1600` /
`900` when absent or non-numeric.

```json
{
  "heading": "Intelligence for Life, Innovation for Tomorrow",
  "body": "AI-driven scientific platforms across biotechnology, agritechnology, clean technology and advanced materials.",
  "image_url": "/images/home/hero.webp",
  "image_alt": "Laboratory automation equipment",
  "image_width": 1600,
  "image_height": 900
}
```

Positions are locked: the CPMS Home page lists the thirteen rows and lets you edit
`data` and `status` only.

### 3.1 Teasers — `home_teasers`

One row per section type (`section_type` unique), holding presentation only:

| Column | Type | Rule |
| --- | --- | --- |
| `section_type` | text | One of the thirteen names above. |
| `headline` | text, nullable | |
| `subheadline` | text, nullable | |
| `cta_label` | text, nullable | |
| `cta_route` | text, nullable | |
| `item_limit` | int | 1–6, default 3. |
| `selection_mode` | text | `latest`, `featured` or `manual`. |
| `status` | `content_status` | |

`manual` selection uses `home_featured_items`, which only accepts a published owning
row:

| Column | Values |
| --- | --- |
| `content_type` | `research_project`, `publication`, `benchmark`, `media_item`, `collaboration`, `program` |
| `content_id` | uuid of the published row |
| `position` | int |

A featured pointer to an unpublished row is rejected by
`home_featured_items_check()`.

### 3.2 Home navigation and footer

| Table | Locked columns | Editable by |
| --- | --- | --- |
| `nav_items` | `key`, `label`, `route`, `position` (cannot change or delete) | Super Admin may hide a row (`is_visible`). |
| `footer_groups`, `footer_links` | `route` or `ref_id`/`ref_table` | Home module in the CPMS. |

`footer_links` needs `route` **or** a `ref_table`/`ref_id` pair from
`platforms`, `branches`, `pipelines`.

---

## 4. Branch sub-site pages — `page_sections.data`

Branch sub-sites (`/pharmaceuticals`, `/technology/smart-agriculture-food-safety`,
`/research/iird`, …) render `pages` + `page_sections` through
`BranchPageFrame` (`apps/web/components/branch-site.tsx`).

Per-row keys:

| Key | Type | Read by |
| --- | --- | --- |
| `heading` | string | section heading (`title` is used as a fallback) |
| `title` | string | fallback heading |
| `body` | string | paragraph block, `whitespace-pre-line`, blank line between paragraphs |
| `items` | array of `{label, description, href}` | card grid |

The `hero` section (`type: "hero"`) renders only `body`; the page title comes from
`pages.title`.

```json
{
  "heading": "Our programmes",
  "body": "Each programme runs through scientific review before publication.\n\nProgramme pages list the laboratories and partners involved.",
  "items": [
    { "label": "Molecular discovery", "description": "Target identification and lead optimisation.", "href": "/pharmaceuticals/programmes/molecular-discovery" }
  ]
}
```

An item without a non-empty `label` is skipped. `href` is optional; without it the
card renders as text.

---

## 5. Contact page — `page_sections.data`

`/contact` renders published contact `page_sections` in `position` order. Only the
heading and body are stored in JSON; the form itself comes from
`contact_categories` and `contact_form_fields`.

```json
{
  "heading": "General enquiries",
  "body": "Use the form to reach the right team. We reply within three working days."
}
```

When the CPMS saves this section it **merges** into the existing object (it does not
replace it), so keys written by other tools survive a heading edit.

Form configuration lives in tables, not JSON:

| Table | Columns that configure the form |
| --- | --- |
| `contact_categories` | `slug`, `name`, `description`, `form_variant`, `redirect_href`, `route_id`, `department_id`, `priority`, `auto_response_template_id`, `required_function_key`, `show_as_card`, `active`, `display_order`, `status` |
| `contact_form_fields` | `category_id`, `field_key`, `label`, `required`, `enabled`, `position` |

`field_key` is a fixed enum, not free text:

```
full_name, organization, email, phone, country, inquiry_type, subject, message,
attachment, related_platform, related_branch, request_type, deadline,
media_organization
```

`form_variant = 'redirect'` requires `redirect_href` to start with `/`. A category
with `required_function_key` is restricted: the signed-in staff member needs that
function grant before the form or its attachments will accept a submission.

---

## 6. Media & Insights — `content_items`

| Column | Type | Notes |
| --- | --- | --- |
| `content_type` | enum | `news`, `press_release`, `insight`, `blog`, `media_coverage`, `event`, `platform_update`, `pipeline_update`, `press_resource`, `media_asset` |
| `title` | text | Required. |
| `slug` | text | `^[a-z0-9]+(-[a-z0-9]+)*$`, unique per `content_type`. |
| `excerpt` | text, nullable | List and card summary. |
| `body` | jsonb array, nullable | Ordered block list, see below. Must be an array. |
| `thumbnail_id`, `hero_image_id`, `og_image_id` | uuid, nullable | Reference `media_assets.id` — **ids, not URLs**. |
| `category_id` | uuid, nullable | |
| `tags` | text[] | Comma-separated in the editor, max 30 entries. |
| `featured` | boolean | |
| `seo_title`, `seo_description` | text, nullable | |
| `canonical_url` | text, nullable | Must start with `https://`. |
| `scheduled_for` | timestamptz, nullable | Super Admin only. |
| `published_at` | timestamptz | Required when `status = 'published'`. |
| `is_demo` | boolean | Demo rows are never rendered publicly. |
| `status` | `content_status` | |

### 6.1 `body` block contract

`body` is an **array of objects**. The renderer reads three shapes:

```json
[
  { "type": "paragraph", "text": "Opening paragraph." },
  { "type": "heading", "text": "What changed" },
  { "type": "list", "items": ["First point", "Second point"] },
  { "type": "paragraph", "text": "Closing paragraph." }
]
```

| Block | Keys | Rendering |
| --- | --- | --- |
| paragraph | `text` (string) | `<p>`. A block with no `type` and a `text` value renders as a paragraph. |
| heading | `text` (string) | `<h2>` |
| list | `items` (string[]) | `<ul>`; non-string entries are dropped |

Blocks without usable text render nothing. `body` itself must be an array — a JSON
object is rejected by the column check.

`media_assets` rows hold `bucket` (default `public-media`), `path`, `file_name`,
`mime_type`, `size_bytes`, `alt_text`, `width`, `height`, `is_public` and `status`.
The media editor selects assets; content rows store only the asset id.

---

## 7. Publishing, drafts and revisions

### 7.1 Status flow

```
draft ──► in_review ──► approved ──► published ──► archived
```

* Content Admin may write `draft` and `in_review` only.
* Super Admin publishes (`published`), approves (`approved`) and archives.
* Media publishing additionally requires the approval matrix; Benchmark results
  require the Researcher → Scientific → Technical → Super Admin chain.
* Programme publishing requires a `system_admin` sign-off.

### 7.2 What makes a row public

A row on the public site must satisfy **all** of:

1. `status = 'published'`
2. `is_visible = true`
3. `archived_at is null`
4. About only: `audience = 'public'`
5. About only: `publish_at <= now()` when set and `unpublish_at > now()` when set
6. The owning page is itself published, visible and not archived
7. `is_demo = false` (media)

Anything else renders an honest empty state — never placeholder copy.

### 7.3 Validation before publishing

`about_publish_validation()` blocks `approved`/`published` writes when:

| Table | Condition |
| --- | --- |
| `about_sections` | `title` and `content` are both empty |
| `about_people` | `consent_confirmed` is not true |
| `about_presence` | `officially_confirmed` is not true |
| `about_impact_metrics` | `source_note` is empty |
| `about_milestones` | `event_date` is null while `kind = 'milestone'` |

### 7.4 Versioning and revisions

* Every update to `about_sections` increments `version`.
* `snapshot_revision()` writes a row to `content_revisions` on insert and update, so
  the CPMS Revisions page can restore a snapshot.
* Restoring a snapshot writes a new version; history is never rewritten.

### 7.5 Publication timestamps

| Column | Meaning |
| --- | --- |
| `published_at` | When the row became public. Required for published media rows. |
| `publish_at` | Start of a scheduled window (About). |
| `unpublish_at` | End of the window (About). |
| `scheduled_for` | Requested publication time for media (Super Admin). |

`publish_scheduled_about_sections()` (pg_cron) promotes `approved` rows whose
`publish_at` has arrived. RLS also applies the window itself, so a missed cron run
can never expose content early or after `unpublish_at`.

### 7.6 Cache invalidation after a change

| Module | Tags | Path prefix |
| --- | --- | --- |
| About | `about`, `nav` | `/about`, `/` |
| Home | `home`, `nav`, `footer` | `/` |
| Media | `media`, `media:<type>`, `media:platform:<slug>` | `/media-insights`, owning platform/pipeline pages |
| Research | `research`, `nav` | `/research` |
| Branches | `branches`, `nav` | `/branches`, branch sub-sites |

Server actions clear the admin router cache immediately and ask the public site to
drop its cached entries through `/api/revalidate` once the response has been sent.

---

## 8. HTTP payloads (layer C)

### 8.1 `POST /api/revalidate`

Header `x-revalidate-secret: <REVALIDATE_SECRET>` (or `?secret=`). Without a
matching secret the route answers `401`; with no secret configured it answers `503`.

```json
{ "tags": ["about", "nav"], "paths": ["/about", "/"] }
```

| Field | Type | Rule |
| --- | --- | --- |
| `tags` | string[] | ≤ 25 entries, each 1–100 characters. |
| `paths` | string[] | ≤ 25 entries, each starting with `/`, ≤ 200 characters. |

Response: `{ "revalidated": true, "tags": [...], "paths": [...], "now": 1735689600000 }`.

### 8.2 `POST /api/track-view`

Analytics only. Stores `(platform_id, day, views)` or a content view counter; no IP
or user id is retained — the rate-limit bucket is a salted daily hash.

```json
{ "slug": "ai-scientific-technologies" }
```

or

```json
{ "contentId": "0f2c1d4e-8f7a-4b25-9c3e-5d6f7a8b9c0d" }
```

`slug` must match `^[a-z0-9]+(-[a-z0-9]+)*$` and be ≤ 80 characters; `contentId`
must be a UUID. Invalid payloads get `204` with no body. Limit: 60 calls per hour
per bucket.

### 8.3 `POST /api/contact/submit` (multipart form, not JSON)

Required multipart fields: `category_slug`, `email`, `message`, `consent`
(`on`/`true`). Optional: `name`, `organization`, `phone`, `country`, `subject`,
`related_platform_id`, `related_branch_id`, `consent_notice_version`, `attachment`
(PDF, DOCX, PNG or JPEG), `cf-turnstile-response`, plus the honeypot `website` which
must stay empty.

Any key that is not in that set **or** in the category's enabled
`contact_form_fields` is rejected with `Unknown field: <name>`.

---

## 9. Preparing content that the CMS accepts

1. **Choose the module.** Company narrative → About. Home copy → Home. Branch pages
   → Branches → *branch* → Content. News/blog → Media & Insights.
2. **Pick the section type before writing JSON.** The type decides which keys are
   checked; a `mission` object with `heading` saves fine but only `body` and
   `statement` render.
3. **Draft in a plain-text editor.** Write paragraphs as one string with `\n\n`
   between them. Escape `"` inside text as `\"`.
4. **Open CPMS → About → the section → `Content JSON`.** Paste an object
   (`{ … }`), never an array.
5. **Follow the field guide beside the editor.** It is generated from
   `ABOUT_FIELD_GUIDE` in the same module as the validator, so it cannot drift.
6. **Save as `draft` first.** The validator runs on save and reports the exact path
   of a problem, for example `content.images[0].alt must describe the image in at
   least 3 characters`.
7. **Publish.** Publishing runs the publish validation as well as the content
   validation.

---

## 10. Validation errors and how to avoid them

| Message | Cause | Fix |
| --- | --- | --- |
| `Content must be a JSON object` | The textarea held an array, a string or invalid JSON. | Wrap in `{ … }`; remove the trailing comma. |
| `content.primary_cta.label is required when primary_cta is set` | A CTA object exists without both keys. | Provide `label` **and** `href`, or remove the object. |
| `content.primary_cta.href must be an internal path starting with / or an https:// address` | `http://`, `#section`, `mailto:`, `tel:` or a missing leading `/`. | Use `/contact` or `https://…`. |
| `content.items[0].href must be an internal path starting with /` | `what_we_build` items only allow internal links. | Link to a site route. |
| `content.image.alt must describe the image in at least 3 characters` | Missing or too-short `alt`. | Write a real description. |
| `… .src host must be the project media host (…) or a *.supabase.co host` | Image on a third-party host. | Upload to `public-media` or reference a `/images/…` path. |
| `content.layout must be "left" or "right"` | Typo or different casing. | Use exactly `left` or `right`. |
| `content.visual_steps must have 8 items or fewer` | Too many steps. | Reduce to 8. |
| `content.statistics.items[0].value must be text` | Number written as `3` instead of `"3"`. | Quote the value. |
| `Embed host is not allow-listed` | `custom_embed` on a host missing from `about_settings.embed_hosts`. | Ask a Super Admin to add the host, or remove the embed. |
| `An About section needs a title or content before publishing` | Publishing an empty section. | Add a `title` or real content. |
| `check constraint … body … jsonb_typeof` | `content_items.body` was an object. | Use an array of blocks. |

### Property names that do not exist

The renderers read only the keys listed in this document. In particular:

* there is no `text` key at section level (use `body`);
* there is no `image`/`image_url` mix-up: the **Home hero** uses `image_url` and
  `image_alt`, while About sections use `image: { src, alt }`;
* there is no `children`, `blocks` or `html` key anywhere;
* there is no nested `content` key inside a section's `content` — nesting
  `{"content": …}` just stores an unused property.

---

## 11. Copyable end-to-end pack

A ready-to-use set for the company pages, in editor order:

1. `/about` → `hero` (§2.4 Hero)
2. `/about` → `company_intro` (§2.4 Company overview)
3. `/about/mission` → `mission` and `vision` (§2.4)
4. `/about` → `what_we_build`, `statistics`, `cta` (§2.4)
5. `/` → `hero` (§3) and each teaser's `headline` / `subheadline`
6. `/contact` → `page_sections.data` (§5)

`docs/about-content/*.json` holds the reviewed draft pack that the seed
(`0821_about_content_seed.sql`) fills into empty fields only. Use it as the wording
reference and this document as the shape reference.

---

## 12. Verification

* Validator: `packages/db/src/about-content.ts` — pure, no database, unit-tested in
  `apps/web/tests/unit/about-content.test.ts`.
* Editor examples: `ABOUT_CONTENT_EXAMPLES` (same file) are guaranteed to pass; the
  unit test enforces it.
* This document: every `json about:*` block is parsed and validated by
  `apps/web/tests/unit/cms-doc.test.ts`.
* Database rules: `supabase/tests/0804_about_test.sql`, `0819_home_test.sql`,
  `0700_media_insights_test.sql`, `0809_contact_test.sql`.

If the schema changes, update `validateAboutContent()`, `ABOUT_FIELD_GUIDE`, the
examples in this file and the tests in the same change.
