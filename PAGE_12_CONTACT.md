# PAGE 12 — CONTACT (`/contact`) — SINGLE MASTER PROMPT

Obey `00_FOUNDATION.md` (stack, brand tokens, IA, conflict decisions, shared data layer, admin pattern, output contract). It is not repeated here. Foundation tables, helpers (`is_super_admin()`, `is_admin()`, `has_role()`), bucket `submissions`, `audit_log`, `form_submissions`, `rate_limits`, Turnstile, `scan-upload` and Resend conventions are reused. Do not ask clarifying questions. This single prompt replaces the source's 26 sub-master prompts, 7-phase plan and AWS notes (Vercel + Supabase). Style reference: `PAGE_03_PLATFORMS.md`.

## 1. Role & goal

You are the principal engineer building **Contact**: InnovaSci's central communication gateway. It is a Contact Management System (ConMS) with a routing engine, notifications, an inquiry lifecycle and internal analytics, not a static form and never a "Services" page. `contact_routes` is the foundation's single source of routing data: other pages (Home contact cards, Media contact, Collaborations notifications, Careers notifications, Investors) read their recipients from it by `route_key`. Super Admin configures categories, destinations, form fields, offices, FAQs and auto-responses without a developer. Deliver migrations, RLS, ConMS, the public page, the form engine Edge Function, SEO, tests and a README.

## 2. Route(s) & nav

- `/contact` (single page with in-page anchored sections; no trailing slash; 308 from `/contact/`). `/contact/received` shows only the reference after a submission (`noindex`, no query-string data).
- Nav label CONTACT (position 12). Route Handler: `/api/contact/attachment/[id]` (staff only, 60-second signed URL, audited).
- Sections can be enabled, disabled and reordered in the CMS; no sub-routes are required.

## 3. Locked facts & boundaries (preserve exactly)

- **No hard-coded contact info.** No email, phone, address or routing destination in source code, env-based fallbacks, seeds or components. Every destination, category, office and routing rule is a ConMS row. Destination emails are never sent to the browser.
- **Routing, not roles (foundation decision 6).** Exactly three roles: Super Admin, System Admin, Content Admin. The source contradiction (its §16 rejects specialized admin roles; its §25 lists "Contact Admin, Research Admin, Business Admin, Media Admin") is resolved: §16 wins. Destinations are `contact_departments` and `contact_routes` data, never accounts or roles. Pipeline: `INQUIRY → CATEGORY → ROUTE → DESTINATION TEAM / EMAIL`.
- **Cross-link, never duplicate.** Technology & Platforms is routing metadata only (no platform descriptions; `related_platform_id` → `platforms`; the picker lists published platforms plus "Other", so Materia42™, LabSynape, Virtual Labs and ISCF appear only if they have platform rows). Partnerships is a CTA to `/collaborations/partner-with-us` (no second intake). Careers is a single CTA to `/careers`. Media & Press links to the Media & Insights press kit.
- **IAI&ST scope (foundation decision 1, overrides the source's "Technology/API → IAI&ST").** Technology/API/model inquiries route to the **ModelGateway** destination; inquiries about advanced-materials products (Solar PV, Batteries, Sensor Devices) route to the IAI&ST destination. Both are data: `contact_route_overrides` keyed by platform/branch, assigned by Super Admin. Never describe IAI&ST as an AI-model/API seller.
- **Branch names in routes** come from `branches.name` (Pharmaceuticals, ISA&FS "Smart Agriculture & Food Safety", IAI&ST, IIR&D); never retyped.
- **Concise forms.** Each category asks only the fields it needs. Fields come from `contact_form_fields`; the Edge Function rejects any field not configured for the category (no hidden over-collection).
- **Spam and security on every public submission:** Turnstile, honeypot, rate limit, input validation and sanitization, attachment type/size limits, malware scanning before any file is stored or forwarded. No attachment is stored unless `clean`.
- **Restricted-category rule (cross-page).** A category can set `required_function_key` (for example a pharmaceutical safety or adverse-event report routed to Drug Safety). Such inquiries are readable and assignable only by profiles holding that Pharmaceuticals functional grant, not by Super Admin by default (consistent with the Pharmaceuticals restricted safety rule). The public form for that category shows CMS-managed safety wording; this prompt writes no clinical text.
- **No fabrication.** No invented offices, phone numbers, hours, response-time promises or analytics. Empty offices list renders "Location details will be published soon." Analytics shows only real computed values; "No data yet" when empty.
- Analytics is internal, never a public page. Inquiry data is personal data: restricted, audited, retained for a limited period.

## 4. Page sections (`/contact`), locked order

| # | Section | Data source |
|---|---|---|
| 01 | HERO ("Contact InnovaSci / Connect with InnovaSci AI Labs", CTAs Send an Inquiry → `#form`, Explore Partnerships → `/collaborations`) | `pages`/`page_sections` (`hero`) |
| 02 | CONTACT OPTIONS (cards: General, Research & Scientific Collaboration, Technology & Platforms, Business & Commercialization, Partnerships, Media & Press, Careers) | `contact_categories` where `active` and `show_as_card`, ordered |
| 03 | GENERAL INQUIRY form | `contact_categories` (form_variant `general`) + `contact_form_fields` |
| 04 | RESEARCH & SCIENTIFIC COLLABORATION (scientific collaboration, joint research, academic collaboration, data and laboratory collaboration; CTA "Discuss Research Collaboration") | `page_sections` + category `research_collaboration` form |
| 05 | TECHNOLOGY & PLATFORMS (routing only; platform picker) | category `technology_platform` + `platforms` (published) |
| 06 | BUSINESS & COMMERCIALIZATION (licensing, API access, enterprise solutions, scientific software, commercial partnerships, product commercialization, investment/business development) | `page_sections` list + category `business_commercialization` form |
| 07 | PARTNERSHIPS (partner types; CTA "Propose a Partnership →") | `page_sections`; link `/collaborations/partner-with-us` |
| 08 | MEDIA & PRESS (form: name, media organization, email, request type, deadline, message, attachment; press-kit link) | category `media_press` + `contact_form_fields` |
| 09 | CAREERS (single CTA "View Careers →") | `page_sections`; link `/careers` |
| 10 | OUR LOCATIONS (address, email, phone, hours, map link) | `office_locations` (rows only) |
| 11 | FAQ | `contact_faqs` |
| 12 | FINAL CTA | `page_sections` |

The general form fields (all from `contact_form_fields`, each configurable): Full Name*, Organization, Email*, Phone, Country, Inquiry Type* (category), Subject*, Message*, Attachment (PDF/DOCX/PNG/JPG, ≤10 MB, max 3), consent* (privacy notice version stored), Turnstile, honeypot. Success state shows the reference `INQ-<year>-<6 digits>`.

## 5. Supabase schema (migration `*_contact.sql`)

Run after the Pharmaceuticals migration (needs `has_fn()`) and Platforms/Branches migrations.

```sql
do $$ begin create type public.content_status as enum ('draft','in_review','approved','published','archived'); exception when duplicate_object then null; end $$;
create type public.inquiry_status as enum ('new','assigned','in_progress','waiting_for_response','resolved','closed','spam');
create type public.inquiry_priority as enum ('low','normal','high','urgent');
create type public.form_variant as enum ('general','research','technology','business','media','redirect');
create type public.inquiry_event_kind as enum ('status_change','assignment','response','note','attachment_access');
create type public.scan_status as enum ('pending','clean','infected','failed');   -- create if not exists in your migration order

create table public.contact_departments (
  id uuid primary key default gen_random_uuid(), name text not null unique, description text,
  status public.content_status not null default 'draft');
create table public.contact_routes (                        -- foundation table: the routing engine's data
  id uuid primary key default gen_random_uuid(), route_key text not null unique check (route_key ~ '^[a-z0-9_]+$'),
  label text not null, label_public boolean not null default true,
  department_id uuid references public.contact_departments(id) on delete set null,
  destination_email text check (destination_email is null or destination_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  cc_emails text[] not null default '{}', default_priority public.inquiry_priority not null default 'normal',
  is_default boolean not null default false, is_active boolean not null default true,
  display_order int not null default 0, status public.content_status not null default 'draft');
create unique index contact_routes_one_default on public.contact_routes((true)) where is_default;
create table public.contact_route_overrides (               -- e.g. technology category + ModelGateway platform -> a different route
  id uuid primary key default gen_random_uuid(), category_id uuid not null,   -- FK added below
  platform_id uuid references public.platforms(id) on delete cascade, branch_id uuid references public.branches(id) on delete cascade,
  route_id uuid not null references public.contact_routes(id) on delete restrict,
  check ((platform_id is null) <> (branch_id is null)), unique (category_id, platform_id, branch_id));
create table public.auto_response_templates (
  id uuid primary key default gen_random_uuid(), name text not null, subject text not null,
  body text not null, enabled boolean not null default true, status public.content_status not null default 'draft');
create table public.contact_categories (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, description text,
  form_variant public.form_variant not null default 'general', redirect_href text check (redirect_href is null or redirect_href ~ '^/'),
  route_id uuid references public.contact_routes(id) on delete set null,          -- null until Super Admin assigns a destination
  department_id uuid references public.contact_departments(id) on delete set null,
  priority public.inquiry_priority not null default 'normal',
  auto_response_template_id uuid references public.auto_response_templates(id) on delete set null,
  required_function_key text,                                                       -- restricted categories (needs has_fn())
  show_as_card boolean not null default true, active boolean not null default true, display_order int not null default 0,
  status public.content_status not null default 'draft',
  check (form_variant <> 'redirect' or redirect_href is not null));
alter table public.contact_route_overrides add constraint cro_cat_fk foreign key (category_id) references public.contact_categories(id) on delete cascade;
create table public.contact_form_fields (
  id uuid primary key default gen_random_uuid(), category_id uuid not null references public.contact_categories(id) on delete cascade,
  field_key text not null check (field_key in ('full_name','organization','email','phone','country','inquiry_type','subject','message','attachment','related_platform','related_branch','request_type','deadline','media_organization')),
  label text not null, required boolean not null default false, enabled boolean not null default true, position int not null default 0,
  unique (category_id, field_key));
create table public.office_locations (
  id uuid primary key default gen_random_uuid(), name text not null, address text, email text, phone text, business_hours text,
  map_url text check (map_url is null or map_url ~ '^https://'), display_order int not null default 0,
  status public.content_status not null default 'draft');
create table public.contact_faqs (
  id uuid primary key default gen_random_uuid(), question text not null, answer text not null, category_id uuid references public.contact_categories(id) on delete set null,
  display_order int not null default 0, status public.content_status not null default 'draft');

create sequence public.inquiry_ref_seq;
create table public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('INQ-'||extract(year from now())::int||'-'||lpad(nextval('public.inquiry_ref_seq')::text,6,'0')),
  category_id uuid not null references public.contact_categories(id), route_id uuid references public.contact_routes(id),   -- route snapshot at submit time
  name text not null, organization text, email text not null, phone text, country text, subject text not null, message text not null check (length(message) <= 5000),
  extra jsonb not null default '{}',                           -- only configured optional fields (request_type, deadline, media_organization)
  related_platform_id uuid references public.platforms(id) on delete set null, related_branch_id uuid references public.branches(id) on delete set null,
  status public.inquiry_status not null default 'new', priority public.inquiry_priority not null default 'normal',
  assigned_to uuid references public.profiles(id), ip_hash text, consent_notice_version text not null,
  first_responded_at timestamptz, resolved_at timestamptz, retention_until date,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), updated_by uuid references public.profiles(id),
  anonymized_at timestamptz);
create index contact_inquiries_q on public.contact_inquiries(status, category_id, created_at desc);
create table public.contact_attachments (
  id uuid primary key default gen_random_uuid(), inquiry_id uuid not null references public.contact_inquiries(id) on delete cascade,
  storage_path text not null, mime text not null check (mime in ('application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/png','image/jpeg')),
  size_bytes int not null check (size_bytes <= 10485760), scan_status public.scan_status not null default 'pending', created_at timestamptz not null default now());
create table public.contact_inquiry_events (                 -- append-only: notes, assignments, status changes, responses, attachment opens
  id bigint generated always as identity primary key, inquiry_id uuid not null references public.contact_inquiries(id) on delete cascade,
  kind public.inquiry_event_kind not null, body text, from_value text, to_value text,
  actor uuid references public.profiles(id), at timestamptz not null default now(), internal boolean not null default true);
```

Further SQL to write in full:
- Standard `touch_updated_at` and `audit_row` triggers; `revoke update, delete on public.contact_inquiry_events from public, anon, authenticated`.
- `public.resolve_route(p_category uuid, p_platform uuid, p_branch uuid) returns uuid` (SECURITY DEFINER, stable): returns the override route matching platform, else branch, else `contact_categories.route_id`, else the `is_default` route, else null. A null route is allowed: the inquiry is stored unassigned and appears in the admin dashboard (no email is invented).
- `public.set_inquiry_status(p_id uuid, p_to public.inquiry_status, p_note text)` and `public.assign_inquiry(p_id uuid, p_to uuid)` (SECURITY DEFINER, write `contact_inquiry_events` + `audit_log`; assignment target must satisfy the category's `required_function_key` via `has_fn()` when set). Direct UPDATE of `status`/`assigned_to` is blocked by trigger. A trigger sets `first_responded_at` on the first `response` event and `resolved_at` on `resolved`.
- Triggers: `contact_routes.destination_email` and `cc_emails` readable only by staff (column privileges revoked from `anon`; anon uses view `public.v_contact_route_labels(route_key,label)` where `label_public and status='published'`, consumed by the Home contact cards). Category with `form_variant='redirect'` cannot accept submissions (Edge Function rejects).
- Retention (pg_cron, confirm with counsel): `spam` inquiries purged after 30 days; others anonymized 24 months after `closed`/`resolved` (PII nulled, attachments deleted by Edge Function); `retention_until` set at close.
- Seed (structural taxonomy only, `draft`, `route_id` null): categories General Inquiry, Research Collaboration (`research`), Technology / Platform API (`technology`), Advanced Materials (`business`), Business Development, Commercialization, Partnership (`redirect` → `/collaborations/partner-with-us`), Media & Press (`media`), Careers (`redirect` → `/careers`), Pharmaceutical, Agriculture, Other; their `contact_form_fields`; empty departments. Routes are created by Super Admin (`route_key` values used by other pages: `media`, `partnerships`, `recruitment`, `investors`, `general`). No emails, phones, offices or hours are seeded.

## 6. RLS

- `anon`: SELECT published, active rows of `contact_categories` (not `route_id`/`required_function_key` columns: use view `v_contact_categories`), `contact_form_fields`, `auto_response_templates` NO, `office_locations`, `contact_faqs`, plus `v_contact_route_labels`. NO access to `contact_routes` (emails), `contact_inquiries`, attachments, events. All inserts happen in the `contact-submit` Edge Function (service role); there is no direct anon insert policy.
- `contact_inquiries`, `contact_attachments`, `contact_inquiry_events`: SELECT/UPDATE for `is_super_admin()` or `has_role('content_admin')`, subject to the restricted-category rule: when `contact_categories.required_function_key` is set, the policy additionally requires `has_fn(required_function_key)` (Super Admin is not a bypass). **System Admin has no policy on inquiry content**; it sees operational counts via a view and the audit log.
- Config tables (`contact_departments`, `contact_routes`, `contact_route_overrides`, `contact_categories`, `contact_form_fields`, `auto_response_templates`, `office_locations`, `contact_faqs`, page sections): Content Admin creates/edits drafts and manages categories, destinations, contact information, offices, FAQ, auto-response content and page SEO (matching the source); Super Admin approves and publishes; System Admin manages technical configuration (form field allowlist limits, rate limits, scan/storage settings) through `system_settings`, not content. Publishing changes to `contact_routes.destination_email` requires `publish_approvals` second sign-off (approver ≠ last editor) to prevent silent mail redirection.
- Storage `submissions`: no anon/authenticated policies; staff access only via the signed-URL Route Handler (audited).
- pgTAP: anon cannot read routes/inquiries; System Admin cannot read inquiries; Content Admin cannot read a restricted-category inquiry without `has_fn`; Super Admin without the grant cannot either; direct status update raises; attachment with `scan_status<>'clean'` cannot be signed.

## 7. Publish gates

Standard workflow for page sections, categories, FAQs, offices and templates. Gated by `publish_approvals` (`required_signoff_role='super_admin'`, second user): any change to a published `contact_routes` destination email or `cc_emails`, and enabling a category with `required_function_key`. A restricted-category public form is not enabled until a function-sign-off row from the Pharmaceuticals workflow exists for its safety wording (reuse `assert_fn_signoff` from the Pharmaceuticals migration).

## 8. Admin module (ConMS, `apps/admin/conms`)

Screens: Inbox (filter by status, category, priority, assignee, route; restricted categories hidden without grant) · Inquiry detail (message, attachments via signed URL, internal notes, assignment, status, reply via Resend with response event) · Categories (route picker, auto-response, form fields, cards) · Routes and Departments · Route Overrides (platform/branch) · Form Configuration (System Admin limits) · Auto-Response Templates (enable/disable per category) · Office Locations · FAQ · Page Content (Section Builder with enable/order) and SEO · Spam and Security settings (System Admin) · Analytics · Audit viewer. MFA required. Analytics (internal only; real data, never estimates): total/new inquiries, response rate (`first_responded_at not null`), average first-response time, resolution rate, counts by category, country, month and department; each tile shows "No data yet" when empty. Realtime only for the inbox badge.

## 9. Form engine (Edge Function `contact-submit`)

Flow: validate Turnstile and honeypot → rate limit via `rate_limits` (5/hour and 20/day per IP hash; email-hash secondary limit) → zod schema built from the category's enabled `contact_form_fields` (unknown fields rejected; strip HTML; length limits) → attachments streamed through `scan-upload`, only `clean` files stored in `submissions` → `resolve_route()` → insert inquiry (snapshot `route_id`, `priority`), attachments, `form_submissions` row (`form_key='contact'`, outcome) → Resend: confirmation to the sender from the category's enabled auto-response (contains the reference; text comes from the template, e.g. thank-you plus reference) and a team notification to the route's destination (subject, category, priority, department, admin deep link; no message body, no attachment in the email) → response `{reference}`. If no route or no destination email exists, no mail is sent and the inquiry surfaces unassigned in the Inbox. Failure of the scan service fails closed (submission accepted without attachment only if the sender confirms). Components: `ContactHero`, `ContactCards`, `InquiryForm` (labelled fields, inline errors announced, works without JS as a POST to the function via Route Handler), `PlatformPicker`, `OfficeList`, `FaqList` (details/summary), `CrossLinkCta`. No third-party chat widgets or tracking.

## 10. SEO

`seo_meta` for `/contact`: title, description, OG image, canonical. JSON-LD: `Organization` with `contactPoint` entries generated only from published `office_locations`/`contact_routes` rows flagged public (email and phone only if the row is public; otherwise omitted), `ContactPage`, `FAQPage` from published FAQs, `BreadcrumbList`. `/contact/received` `noindex`. No emails in static HTML for restricted routes; public emails, if any, are rendered server-side from rows.

## 11. Acceptance checklist

- [ ] `/contact` renders the locked order of §4 from ConMS rows; sections can be toggled and reordered with no deploy.
- [ ] A repository search finds no email address, phone number, office address or routing destination in code, seeds or env fallbacks.
- [ ] Exactly three roles exist; routing works purely through `contact_routes`, `contact_route_overrides` and `contact_categories` (a Research inquiry reaches the IIR&D route, a Pharmaceutical inquiry the Pharmaceuticals route, an Agriculture inquiry the ISA&FS route, a model/API inquiry the ModelGateway route, an advanced-materials inquiry the IAI&ST route, all by data).
- [ ] Technology & Platforms, Partnerships and Careers duplicate no content; Partnerships and Careers are CTAs only.
- [ ] Each category's form asks only configured fields; unknown fields are rejected server-side.
- [ ] Turnstile, honeypot, rate limit, sanitization and malware scanning are enforced; no unscanned file is ever stored or forwarded.
- [ ] Reference returned and confirmation email sent from the enabled template; team notification contains no message body.
- [ ] Lifecycle New → Assigned → In Progress → Waiting for Response → Resolved/Closed/Spam works with assignment and notes; every change audited.
- [ ] System Admin cannot read inquiry content; restricted-category inquiries are unreadable without the function grant, even for Super Admin.
- [ ] Changing a published destination email needs a second sign-off.
- [ ] Analytics is internal and computed from real rows; empty states say "No data yet".
- [ ] Retention jobs run; spam purged, others anonymized on schedule.
- [ ] Home contact cards and other pages obtain labels from `v_contact_route_labels`, recipients from `contact_routes` server-side.
- [ ] axe clean; Lighthouse perf ≥ 90, a11y ≥ 95; JSON-LD valid.

## 12. Anti-patterns

Hard-coded emails or addresses; a "Research Admin", "Business Admin" or "Media Admin" role; per-category admin accounts; sending API/model inquiries to IAI&ST; duplicating Platforms, Careers, Collaborations or Media content; collecting fields a category does not need; direct anon inserts; storing unscanned attachments; putting message bodies in notification emails; letting System Admin read inquiries; letting Super Admin read restricted safety-category inquiries without the grant; showing invented offices, hours, response-time promises or analytics; public analytics; trailing-slash duplicates; chat widgets and third-party trackers.
