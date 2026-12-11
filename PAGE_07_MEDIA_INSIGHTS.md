# PAGE 07 — MEDIA & INSIGHTS (`/media-insights`) — SINGLE MASTER PROMPT

Read `00_FOUNDATION.md` first. It is binding for the stack, brand tokens, navigation, conflict decisions, roles, workflow states and shared core tables. This prompt does not repeat them. Do not ask clarifying questions. This single prompt replaces the source's 25 sub-master prompts, its seven-phase plan and its Vercel + AWS notes (translated to Vercel + Supabase).

## 1. Role & goal

You are the principal full-stack engineer for InnovaSci AI Labs. Build **Media & Insights**: InnovaSci's public knowledge, scientific communication, corporate communication, research-output, event and media-resource layer, governed by the private **Media & Insights Management System (MMS)** in `apps/admin`. It is never merely "news" (the label is locked: "Media & Insights", never "Media & News"). One Master Content Model underlies News, Insights, Blog, Media Coverage, Events and Press/Brand resources; Publications are a read-through view over the RMS Publication table. Every type has its own approval gate. Deliver migrations, RLS, MMS, public pages, search, SEO, tests and a README.

## 2. Route(s) & nav

Foundation §3 locks the base route `/media-insights` and the label MEDIA & INSIGHTS. The source's `/media/...` paths are re-based under it, lowercase, no trailing slash:
- `/media-insights` (landing)
- `/media-insights/news`, `/media-insights/news/[slug]`
- `/media-insights/insights`, `/media-insights/insights/[slug]`
- `/media-insights/blog`, `/media-insights/blog/[slug]`
- `/media-insights/publications`, `/media-insights/publications/[slug]` (slug = RMS publication slug)
- `/media-insights/coverage`, `/media-insights/coverage/[slug]`
- `/media-insights/events`, `/media-insights/events/[slug]`
- `/media-insights/press` (Press & Media Kit), `/media-insights/design-kit` (Brand & Design Kit)

Mega menu (rendered from `content_categories`, never hard-coded): NEWS & ANNOUNCEMENTS (company and platform news) · RESEARCH & PUBLICATIONS (scientific papers, reports, research outputs) · SCIENCE & TECHNOLOGY INSIGHTS (scientific and technical articles) · MEDIA COVERAGE (external coverage and mentions) · EVENTS (conferences, webinars, talks, exhibitions) · PRESS & MEDIA KIT (resources for journalists and media) · BRAND & DESIGN KIT (approved InnovaSci visual assets) · VIEW ALL MEDIA & INSIGHTS →. Intro line: "Stay informed about InnovaSci's scientific research, technologies, discoveries, and organizational milestones." Blog is reachable from the landing and the category list as configured by MMS.

## 3. Locked facts / boundaries

- **No duplicate Publications system.** `/media-insights/publications` reads the RMS `publications` table (single source of truth, same rows shown at `/research/publications` and `/research/iird/publications`). The ONLY thing added here is `publication_media_presentation` (featured, media-facing summary, related media assets) keyed by `publication_id`. No title/authors/DOI/journal columns are created. Editing a publication in RMS is reflected here after revalidation.
- **No duplicate Platform/Pipeline/Branch/Research/Technology/Product content.** Articles relate to canonical entities through foreign-key relation rows (`platforms`, `pipelines`, `branches`, RMS departments/programs/projects, technologies, products), never copied descriptions. Every platform gets an implicit filtered view of content whose relations include it (`/platforms/<slug>` links to the filtered list).
- **Blog vs Insights are separate content types.** Blog = personal/perspective voice (Founder/Leadership Perspectives, Researcher Perspectives, Engineering, Product, Company Culture, Education, Industry Perspectives). Insights = technical/scientific explainers (scientific explanations, technical deep dives, research insights, scientific workflows, technology analysis). Every record has exactly one `content_type`. Never merge them or publish "either".
- **Media Coverage ≠ News.** News & Announcements is InnovaSci-authored, owned communication. Media Coverage is EXTERNAL organizations writing about InnovaSci, a distinct type with `source`, `publication_name`, `external_url`. Always labeled "External coverage" and never presented as InnovaSci's own voice; archived separately.
- **Press & Media Kit ≠ Brand & Design Kit.** Press kit = company-information resources (About InnovaSci, Company Fact Sheet, Leadership Profiles, Executive Bios, Company/Platform/Research/Pipeline Overview, Official Logos, Approved Images, Scientific Images, Laboratory Images, Platform Screenshots, Press Contact, Download All), cross-linked to canonical pages rather than duplicated. Design kit = design-system resources: Logo System (Primary, Monochrome, Symbol, Horizontal, Vertical), Brand Guidelines (Brand Colors from the foundation palette, Typography, Spacing, Logo Usage, Iconography, Photography Style, Scientific Visualization Style, UI/UX Guidelines), Design Resources (Presentation Templates, Scientific Figures, Icons, Diagrams, Social Media Templates, Press Templates, Research Poster Templates, Conference Templates).
- **Content-type approvals are mandatory and separate** (matrix in section 5, enforced in DB): News → Editorial; Press Release → Executive/Communications; Scientific Insight → Scientific review; Publication (media view) → Metadata verification against the RMS record; Media Coverage → External-source verification; Event → Event approval; Pipeline Update → Scientific AND executive approval; Brand Asset → Brand approval. A Scientific review scope never implies Executive/Communications authority, and vice versa.
- Platform & Pipeline Updates are content records whose relations point to platforms/pipelines; the section aggregates them and never duplicates Platform or Pipeline page content. Platform and pipeline names shown are read from their tables. Per foundation decision 2, never use MateriaX or Materon.OS.
- Foundation decisions: the research department name is "AI & Scientific Technology" (singular) where an article relation displays it. Relation labels come from the canonical table.
- Example titles in the source ("How AI is transforming computational drug discovery", etc.) are illustrative only and must never ship as content.

## 4. Sections (`/media-insights`), in locked order

| # | Section | Data source |
|---|---|---|
| 01 | HERO ("MEDIA & INSIGHTS"; statement; CTAs "Explore Insights" → `/media-insights/insights`, "Media Resources" → `/media-insights/press`; sample copy only, CMS-managed) | `pages`/`page_sections` (`hero`) |
| 02 | FEATURED STORY (any record with `featured=true`, any type, newest featured first; image, title, summary, category, date, "Read Story →") | `content_items` / `publication_media_presentation` |
| 03 | LATEST NEWS (filters All, Company, Research, Technology, Platforms, Partnerships, Milestones, from category data) | `content_items` (`news`, `press_release`) |
| 04 | SCIENCE & TECHNOLOGY INSIGHTS (topic categories such as AI & Machine Learning, Computational Science, Drug Discovery, Computational Biology, Cheminformatics, Agricultural AI, Plant Science, Food Safety, Autonomous Laboratories, Scientific Computing, Digital Twins, Scientific Data are category rows) | `content_items` (`insight`) |
| 05 | RESEARCH & PUBLICATIONS (types: Peer-Reviewed Paper, Preprint, Conference Paper, Conference Poster, Technical Report, White Paper, Research Note, Dataset Publication, Patent/IP Publication, all from RMS) | RMS `publications` + presentation |
| 06 | PLATFORM & PIPELINE UPDATES (Platform Updates by platform, Pipeline Updates by pipeline, from relations) | `content_items` (`platform_update`, `pipeline_update`) + relations |
| 07 | EVENTS (Upcoming, Live, Past, Event Recordings) | `event_items` |
| 08 | MEDIA COVERAGE (Source, Publication, Headline, Date, Coverage Type: News, Interview, Podcast, Television, Magazine, Scientific Media, Technology Media, Business Media) | `media_coverage_items` |
| 09 | FEATURED MEDIA RESOURCES | `content_items` (`press_resource`, `media_asset`) featured |
| 10 | NEWSLETTER | `newsletter_subscribers` (via Edge Function) |
| 11 | MEDIA CONTACT | `contact_routes` (route key `media`) |

Also on the landing, above section 02: global search and filters: Content Type, Scientific Domain, Platform, Branch, Research Program, Pipeline, Author, Year, Topic. All option lists are generated from data (MMS, RMS, platforms), never hard-coded. Example: Platform = LifeSynthara + Type = Publications + Year = 2026.

Event fields: name, type (Conference, Symposium, Webinar, Workshop, Seminar, Lecture, Exhibition, Demo Day, Research Talk, Industry Event), organizer, date, time, location, speakers, related platform, description, registration URL, recording URL, slides/resources, status (Upcoming/Live/Past).
Publication detail shows (read from RMS): title, authors, research area, affiliation, type, journal/conference, date, DOI, external URL, PDF, related platform/program/pipeline, keywords, abstract, plus the media-facing summary.

## 5. Supabase DDL (MMS-owned)

```sql
-- supabase/migrations/0700_media_insights.sql
create type public.content_type as enum
 ('news','press_release','insight','blog','media_coverage','event','platform_update','pipeline_update','press_resource','media_asset');
create type public.coverage_type as enum
 ('news','interview','podcast','television','magazine','scientific_media','technology_media','business_media');
create type public.event_status as enum ('upcoming','live','past');
create type public.relation_target as enum
 ('platform','branch','department','research_program','research_project','pipeline','technology','product');

create table public.content_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, name text not null, description text,
  content_type public.content_type,             -- null = shared across types
  show_in_menu boolean not null default false,
  display_order int not null default 0,
  status public.content_status not null default 'draft', archived_at timestamptz
);

create table public.authors (
  id uuid primary key default gen_random_uuid(),
  full_name text not null, role_title text, bio text,
  researcher_id uuid,                              -- optional link to RMS researchers (no copy of bio fields)
  photo_id uuid references public.media_assets(id),
  status public.content_status not null default 'draft'
);

create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  content_type public.content_type not null,
  title text not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt text, body jsonb,                         -- sanitized rich text blocks
  thumbnail_id uuid references public.media_assets(id), hero_image_id uuid references public.media_assets(id),
  category_id uuid references public.content_categories(id),
  tags text[] not null default '{}',
  featured boolean not null default false,
  published_at timestamptz, scheduled_for timestamptz,
  seo_title text, seo_description text, og_image_id uuid references public.media_assets(id), canonical_url text,
  is_demo boolean not null default false,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(), created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(), updated_by uuid references public.profiles(id),
  unique (content_type, slug),
  check (status <> 'published' or published_at is not null)
);
create index content_items_list_idx on public.content_items(content_type, published_at desc) where status='published';
create index content_items_search_idx on public.content_items using gin
  (to_tsvector('simple', coalesce(title,'')||' '||coalesce(excerpt,'')||' '||array_to_string(tags,' ')));

create table public.content_item_authors (
  content_item_id uuid references public.content_items(id) on delete cascade,
  author_id uuid references public.authors(id) on delete restrict,
  position int not null default 0, primary key (content_item_id, author_id)
);

create table public.content_relations (             -- FK-by-validation into canonical systems; never copied text
  id uuid primary key default gen_random_uuid(),
  content_item_id uuid not null references public.content_items(id) on delete cascade,
  target_type public.relation_target not null,
  target_id uuid not null,
  unique (content_item_id, target_type, target_id)
);
create index content_relations_target_idx on public.content_relations(target_type, target_id);

create table public.media_coverage_items (
  content_item_id uuid primary key references public.content_items(id) on delete cascade,
  source text not null, publication_name text not null,
  coverage_type public.coverage_type not null,
  external_url text not null check (external_url ~ '^https://'),
  related_topic text, summary text
);
create table public.event_items (
  content_item_id uuid primary key references public.content_items(id) on delete cascade,
  event_type text not null, organizer text,
  starts_at timestamptz not null, ends_at timestamptz, timezone text,
  location text, speakers jsonb not null default '[]',
  registration_url text check (registration_url is null or registration_url ~ '^https://'),
  recording_url text check (recording_url is null or recording_url ~ '^https://'),
  slides_resources_url text check (slides_resources_url is null or slides_resources_url ~ '^https://'),
  event_status public.event_status not null default 'upcoming'
);
create table public.press_resource_files (            -- kit assets (Storage)
  content_item_id uuid primary key references public.content_items(id) on delete cascade,
  kit text not null check (kit in ('press','design')),
  file_id uuid not null references public.media_assets(id),
  group_label text, display_order int not null default 0
);

create table public.publication_media_presentation (  -- extends RMS publications; NO duplicate bibliographic columns
  id uuid primary key default gen_random_uuid(),
  publication_id uuid not null unique references public.publications(id) on delete cascade,
  featured boolean not null default false,
  media_facing_summary text,
  related_media_asset_ids uuid[] not null default '{}',
  status public.content_status not null default 'draft',
  updated_at timestamptz not null default now()
);

-- Approval matrix (data), scopes (PBAC on top of the three app_role values), and per-item sign-offs reuse publish_approvals.
create table public.approval_scopes (                 -- a permission scope granted to a user; NOT an app_role
  user_id uuid references public.profiles(id) on delete cascade,
  scope text not null check (scope in ('editorial','executive_communications','scientific','metadata_verification',
    'external_source_verification','event','brand')),
  granted_by uuid references public.profiles(id), granted_at timestamptz not null default now(),
  primary key (user_id, scope)
);
create table public.approval_matrix (
  content_type public.content_type, required_scope text not null, primary key (content_type, required_scope)
);
-- seed (structure only): news/editorial; press_release/executive_communications; insight/scientific;
-- media_coverage/external_source_verification; event/event; pipeline_update/scientific + executive_communications;
-- media_asset/brand; press_resource/editorial; platform_update/editorial; blog/editorial.
-- publication media view uses metadata_verification via publication_media_presentation.

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique, confirmed_at timestamptz, unsubscribed_at timestamptz,
  consent_text_version text not null, created_at timestamptz not null default now()
);
create table public.content_views (
  content_item_id uuid references public.content_items(id) on delete cascade,
  day date not null default current_date, views int not null default 0,
  primary key (content_item_id, day)
);
```

- Triggers: `content_relation_guard()` validates `target_id` exists in the table implied by `target_type` (platforms, branches, departments, research programs, research projects, pipelines, technologies, products) and rejects non-published targets for public render; `content_publish_guard()` blocks status `published` unless every `approval_matrix` scope for the type has an approved `publish_approvals` row with a distinct approver, the approver is not the author, and (for `insight`/`pipeline_update`) the scientific scope row exists; rejects a `media_coverage` item without its `media_coverage_items` row; rejects an `event` without `event_items`; enforces `content_type` immutable after first save (no Blog↔Insight conversion; migrate by copy with new approvals); `publication_presentation_guard()` requires a metadata-verification approval before `published`. Generic `set_updated_at`, `audit_log` and revision snapshot triggers. pg_cron: publish at `scheduled_for`; flip `event_status` by `starts_at`/`ends_at`.
- Seed (structure only, all `draft`): the categories named in sections 2 and 4 and the approval matrix. No articles, no events, no authors.

## 6. RLS

RLS on every table.
```sql
create policy ci_public on public.content_items for select to anon, authenticated using (
  status='published' and archived_at is null and not is_demo and published_at <= now());
create policy ci_admin_read on public.content_items for select to authenticated using (public.is_admin());
create policy ci_insert on public.content_items for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status='draft'));
create policy ci_update on public.content_items for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));
-- child tables (media_coverage_items, event_items, press_resource_files, content_relations, content_item_authors):
-- public select when the parent content_item is published; writes follow the parent's write rule.
-- publication_media_presentation: public select when status='published' and the RMS publication is published.
-- approval_scopes, approval_matrix: admin read; writes Super Admin only.
-- newsletter_subscribers, content_views: no anon policy; writes only through Edge Function/service-role Route Handler.
-- private-documents bucket: embargoed press files via signed URLs only.
```
Role split: Content Admin writes drafts and submits for review (never publishes, never self-approves); System Admin handles storage health, newsletter delivery config, cache; Super Admin publishes and grants `approval_scopes`. Approving a sign-off requires holding the matching scope (checked in the `publish_approvals` update trigger); scopes are independent, so holding `scientific` grants no `executive_communications` authority. Super Admin may grant scopes but cannot approve a row it has no scope for unless it holds that scope.

## 7. Admin module (MMS, `apps/admin`)

Dashboard · Content (News, Insights, Blog, Publications read-through, Media Coverage) · Events · Press Center · Media Kit · Design Kit · Authors · Categories · Tags · Media Library · Featured Content · Relationships · SEO · Publishing (schedule) · Analytics. Editor uses the Section Builder for the body. Relationship picker searches canonical tables, stores only IDs. Workflow in the UI: Draft → Internal Review → Scientific Review (if needed) → Communications Review → Approved → Scheduled → Published, mapped onto the foundation states with `publish_approvals` rows generated from `approval_matrix`.
- **Super Admin:** all, publish, schedule, grant approval scopes, manage categories.
- **System Admin:** operational config, newsletter provider, storage and cache health. No content edits.
- **Content Admin:** draft and edit content, relations and media, submit for review.
- The publications tab lists RMS rows with an inline "media presentation" form only, and a link to the RMS editor. No bibliographic editing here.

## 8. Public components & behaviors

`<MediaMegaMenu>`, `<FeaturedStory>`, `<ContentCard>` (title, category, date, thumbnail, excerpt, "Read More →"), `<NewsArchive>` (by year/category), `<InsightGrid>`, `<BlogList>`, `<PublicationList>`/`<PublicationDetail>` (RMS-sourced), `<CoverageList>` ("External coverage" badge, opens external URL with `rel="noopener noreferrer"`), `<EventList>` tabs Upcoming/Live/Past/Recordings, `<PressKit>`, `<DesignKit>` (per-asset and "Download All" through signed URLs), `<RelatedEntities>` (platform/branch/pipeline chips linking to canonical pages), `<NewsletterForm>`, `<MediaContact>`, `<MediaSearch>` (URL params, RPC `search_media(q, type, domain, platform, branch, program, pipeline, author, year, topic)` over published rows, union with RMS publications view). Empty states: a section with no published rows is hidden for anon; if all are empty the landing shows "Media & Insights content will be published soon"; coverage/events lists show "No items yet". Events with a recording show it only after approval. Brand assets are downloadable only when approved.

## 9. Edge Functions / server logic

- `revalidate-media` (webhook on content, event, coverage, presentation tables, RMS `publications`, `platforms`, `pipelines` → tags `media`, `media:<type>`, `media:platform:<slug>`).
- `subscribe-newsletter` (Turnstile, rate limit, double opt-in email via Resend, consent text version stored) and `unsubscribe`.
- `search_media` SQL function (security invoker).
- `publish-scheduler` pg_cron job and event-status flip.
- `build-press-bundle`: assembles the "Download All" ZIP from approved press files, signed URL with short TTL.
- Route Handler `/api/track-view` (rate-limited, no personal data).

## 10. SEO + JSON-LD

Per item: SEO title, description, canonical, OG image, Twitter/X card, author, published and updated dates. Structured data by type: `NewsArticle` (news, press release), `BlogPosting` (blog), `Article` for insights (the source specifies none; use `Article`), `ScholarlyArticle` (publications, only from real RMS fields), `Event` (events; include `eventStatus`, location and `startDate` from the row), `WebPage`/`NewsArticle` mention for coverage with `isBasedOn` = external URL (never authored by InnovaSci). Landing: `CollectionPage` + `ItemList` + `BreadcrumbList`. No invented ratings or offers. Sitemap includes published items and `<lastmod>` only.

## 11. Security / compliance

MFA for admins; RLS on every table; server-side authorization on all writes. Rich text sanitized; uploads validated and virus-scanned; SVG sanitized. External URLs HTTPS with `rel="noopener noreferrer"`. Newsletter: double opt-in, consent versioning, unsubscribe in every email, no email in logs, retention policy job. Embargoed content never in public views or sitemap. Approvals audit-logged; approver cannot be the author.

## 12. No-fabrication / empty states

Never invent news, insights, blog posts, publications, coverage, events, quotes, authors, press or brand assets. Seed only taxonomy and the approval matrix. Illustrative titles in the source never ship. An unpublished or absent type yields an honest empty state, never a lookalike placeholder article. Demo rows are flagged and excluded in production.

## 13. Acceptance checklist

- [ ] `/media-insights` renders all eleven sections in locked order from MMS/RMS data only.
- [ ] Publications are rows from RMS `publications` plus presentation overlay; a migration test proves no bibliographic columns or second publications table exist; an RMS edit appears after revalidation.
- [ ] Blog and Insights are different `content_type` values, immutable after creation, and listed on separate routes.
- [ ] Media Coverage shows the "External coverage" label with source, publication and external URL, and is excluded from the News feed.
- [ ] Every relation resolves to a canonical row; no description text copied; platform pages show the filtered content list.
- [ ] pgTAP: publishing each type without its matrix approvals fails; pipeline updates need both scientific and executive scopes; a scientific-scope user cannot approve an executive sign-off; author cannot self-approve; Content Admin cannot publish.
- [ ] Search and filter options come from data and return published rows only.
- [ ] Newsletter double opt-in works; anon cannot read subscribers or drafts.
- [ ] Event JSON-LD validates; coverage JSON-LD is not authored as InnovaSci.
- [ ] Lighthouse ≥ 90 and a11y ≥ 95.

## 14. Anti-patterns (do not do)

- Do not create a second Publication table or copy bibliographic fields.
- Do not copy Platform, Pipeline, Branch, Research, Technology or Product text into articles.
- Do not merge Blog and Insights, or present Media Coverage as InnovaSci's statement or inside News.
- Do not merge the Press kit and the Design kit.
- Do not publish any type without its content-type approvals, or let one approval scope imply another.
- Do not hard-code categories, filter options, menu items or hero copy.
- Do not ship illustrative example titles, or placeholder articles.
- Do not use the service role in public render paths, and do not skip RLS.
