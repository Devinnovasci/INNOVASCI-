-- PAGE 09 — Investor Relations. Structural content only; no financial facts,
-- announcements, funding rounds, documents, contacts or data-room files are seeded.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'ir_group'
  ) then
    create type public.ir_group as enum
      ('overview','investment_thesis','company_investment','governance','esg_impact','funding_capital','resources','market_research');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'doc_status'
  ) then
    create type public.doc_status as enum ('draft','published','archived');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'ir_report_type'
  ) then
    create type public.ir_report_type as enum
      ('investor_presentation','corporate_presentation','annual_report','financial_report','scientific_impact_report','technology_report','sustainability_report','webcast','conference_presentation');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'ir_corp_doc_type'
  ) then
    create type public.ir_corp_doc_type as enum
      ('corporate_profile','investment_memorandum','shareholder_documents','funding_documents','corporate_policies','regulatory_documents');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'ir_announce_cat'
  ) then
    create type public.ir_announce_cat as enum
      ('funding','investment','partnerships','strategic_transactions','technology_milestone','scientific_milestone','corporate_update','investor_notice');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'funding_status'
  ) then
    create type public.funding_status as enum ('planned','open','in_progress','closed','archived');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'dr_category'
  ) then
    create type public.dr_category as enum ('financial','legal','corporate','cap_table','ip','technology','business_plans','due_diligence');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'dr_request_status'
  ) then
    create type public.dr_request_status as enum ('requested','authenticated','approved','denied','revoked');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'ir_inquiry_type'
  ) then
    create type public.ir_inquiry_type as enum
      ('investor_inquiry','funding_inquiry','strategic_investment','partnership','investor_events','email_alerts');
  end if;
end;
$$;

create table if not exists public.investor_content (
  id uuid primary key default gen_random_uuid(),
  group_key public.ir_group not null,
  section_key text not null unique,
  title text not null,
  body jsonb,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  seo_title text,
  seo_description text,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
create index if not exists investor_content_group_idx on public.investor_content(group_key, display_order) where status = 'published';

create table if not exists public.investor_content_platform_links (
  content_id uuid references public.investor_content(id) on delete cascade,
  platform_id uuid references public.platforms(id) on delete restrict,
  position int not null default 0,
  primary key (content_id, platform_id)
);

create table if not exists public.future_gated_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique check (section_key in ('listing_documents','analyst_coverage','stock_exchange_announcements')),
  enabled boolean not null default false,
  justification text,
  milestone_evidence text,
  enabled_by uuid references public.profiles(id),
  enabled_at timestamptz,
  check (enabled = false or (char_length(coalesce(justification,'')) >= 40 and enabled_by is not null and enabled_at is not null))
);

create table if not exists public.funding_rounds (
  id uuid primary key default gen_random_uuid(),
  round_name text not null,
  round_type text,
  target_amount numeric(18,2),
  amount_raised numeric(18,2),
  currency char(3),
  round_date date,
  lead_investor text,
  participating_investors text[] not null default '{}',
  status public.funding_status not null default 'planned',
  use_of_funds jsonb,
  public_visibility boolean not null default false,
  content_status public.content_status not null default 'draft',
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.report_presentations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  type public.ir_report_type not null,
  document_status public.doc_status not null default 'draft',
  status public.content_status not null default 'draft',
  storage_path text,
  external_url text,
  published_at timestamptz,
  scan_status text not null default 'pending',
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (document_status <> 'published' or (scan_status = 'clean' and (storage_path is not null or external_url is not null)))
);

create table if not exists public.corporate_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  doc_type public.ir_corp_doc_type not null,
  document_status public.doc_status not null default 'draft',
  status public.content_status not null default 'draft',
  storage_path text,
  external_url text,
  published_at timestamptz,
  scan_status text not null default 'pending',
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (document_status <> 'published' or (scan_status = 'clean' and (storage_path is not null or external_url is not null)))
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category public.ir_announce_cat not null,
  summary text,
  full_content jsonb,
  publication_date timestamptz,
  scheduled_at timestamptz,
  author_id uuid references public.profiles(id),
  related_branch_id uuid references public.branches(id),
  related_platform_id uuid references public.platforms(id),
  featured boolean not null default false,
  status public.content_status not null default 'draft',
  seo_title text,
  seo_description text,
  og_image uuid references public.media_assets(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists announcements_date_idx on public.announcements(publication_date desc) where status = 'published';

create table if not exists public.announcement_attachments (
  announcement_id uuid references public.announcements(id) on delete cascade,
  document_id uuid references public.report_presentations(id) on delete restrict,
  primary key (announcement_id, document_id)
);

create table if not exists public.funding_round_documents (
  round_id uuid references public.funding_rounds(id) on delete cascade,
  document_id uuid references public.corporate_documents(id) on delete restrict,
  primary key (round_id, document_id)
);

create table if not exists public.data_room_documents (
  id uuid primary key default gen_random_uuid(),
  category public.dr_category not null,
  title text not null,
  storage_path text not null,
  confidentiality_tier smallint not null check (confidentiality_tier between 1 and 3),
  document_status public.doc_status not null default 'draft',
  version int not null default 1,
  sha256 text,
  scan_status text not null default 'pending',
  uploaded_by uuid references public.profiles(id),
  uploaded_at timestamptz not null default now()
);
create index if not exists data_room_documents_category_idx on public.data_room_documents(category, confidentiality_tier);

create table if not exists public.data_room_access_requests (
  id uuid primary key default gen_random_uuid(),
  requester_name text not null,
  requester_organization text not null,
  requester_email text not null,
  purpose text,
  requested_at timestamptz not null default now(),
  status public.dr_request_status not null default 'requested',
  auth_user_id uuid references auth.users(id),
  authenticated_at timestamptz,
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  approved_tier smallint check (approved_tier between 1 and 3),
  expires_at timestamptz,
  nda_required boolean not null default true,
  nda_signed boolean not null default false,
  nda_signed_at timestamptz,
  decision_note text,
  revoked_by uuid references public.profiles(id),
  revoked_at timestamptz,
  check (status <> 'approved' or (approved_by is not null and approved_tier is not null and expires_at is not null))
);
create index if not exists dr_requests_email_idx on public.data_room_access_requests(requester_email);
create index if not exists dr_requests_user_idx on public.data_room_access_requests(auth_user_id);

create table if not exists public.data_room_access_log (
  id bigint generated always as identity primary key,
  request_id uuid references public.data_room_access_requests(id),
  actor_user_id uuid,
  document_id uuid references public.data_room_documents(id),
  action text not null check (action in ('list','view','download','denied','request','authenticate','approve','deny','revoke','nda')),
  ip_hash text,
  at timestamptz not null default now()
);
create index if not exists dr_access_log_request_idx on public.data_room_access_log(request_id, at desc);

create table if not exists public.investor_contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  organization text,
  inquiry_type public.ir_inquiry_type not null,
  message text,
  status text not null default 'new' check (status in ('new','in_progress','closed','spam')),
  consent_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.email_alert_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  categories public.ir_announce_cat[] not null default '{}',
  confirmed_at timestamptz,
  token_hash text not null,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Workflow, publication and confidentiality guards
-- ---------------------------------------------------------------------------

create or replace function public.ir_document_consistency()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.document_status = 'published' and new.status <> 'published' then
    raise exception 'A published document must also have published workflow status' using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function public.gate_funding_round()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.is_privileged() then
    return new;
  end if;
  if (new.content_status = 'published' or new.public_visibility)
     and (tg_op = 'INSERT' or old.content_status is distinct from 'published' or old.public_visibility is distinct from true) then
    if not public.is_super_admin() then
      raise exception 'Only a Super Admin can publish or disclose a funding round' using errcode = '42501';
    end if;
    perform public.assert_publish_approved('funding_round', new.id);
  end if;
  if tg_op = 'UPDATE' and not public.is_super_admin() and (
       new.target_amount is distinct from old.target_amount
    or new.amount_raised is distinct from old.amount_raised
    or new.currency is distinct from old.currency
    or new.lead_investor is distinct from old.lead_investor
    or new.participating_investors is distinct from old.participating_investors
  ) then
    raise exception 'Funding amounts, currency and investors are Super Admin only' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.guard_gated_sections()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.is_privileged() then
    return new;
  end if;
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin can change future-gated sections' using errcode = '42501';
  end if;
  if new.enabled and char_length(coalesce(new.justification,'')) < 40 then
    raise exception 'Enabling a gated section requires a justification of at least 40 characters' using errcode = '23514';
  end if;
  if new.enabled and new.enabled_at is null then
    new.enabled_at := now();
  end if;
  return new;
end;
$$;

create or replace function public.dr_active_tier()
returns smallint language sql stable security definer set search_path = '' as $$
  select coalesce((
    select r.approved_tier
    from public.data_room_access_requests r
    where r.auth_user_id = auth.uid()
      and r.status = 'approved'
      and r.revoked_at is null
      and r.expires_at > now()
      and (r.nda_required = false or r.nda_signed)
    order by r.approved_at desc nulls last
    limit 1
  ), 0::smallint);
$$;

drop trigger if exists investor_content_updated_at on public.investor_content;
create trigger investor_content_updated_at before update on public.investor_content
  for each row execute function public.set_updated_at();
drop trigger if exists investor_content_audit on public.investor_content;
create trigger investor_content_audit after insert or update or delete on public.investor_content
  for each row execute function public.audit_row();
drop trigger if exists investor_content_publish on public.investor_content;
create trigger investor_content_publish before insert or update on public.investor_content
  for each row execute function public.gate_publish('investor_content');

drop trigger if exists funding_rounds_updated_at on public.funding_rounds;
create trigger funding_rounds_updated_at before update on public.funding_rounds
  for each row execute function public.set_updated_at();
drop trigger if exists funding_rounds_audit on public.funding_rounds;
create trigger funding_rounds_audit after insert or update or delete on public.funding_rounds
  for each row execute function public.audit_row();
drop trigger if exists funding_rounds_publish on public.funding_rounds;
create trigger funding_rounds_publish before insert or update on public.funding_rounds
  for each row execute function public.gate_funding_round();

drop trigger if exists report_presentations_updated_at on public.report_presentations;
create trigger report_presentations_updated_at before update on public.report_presentations
  for each row execute function public.set_updated_at();
drop trigger if exists report_presentations_audit on public.report_presentations;
create trigger report_presentations_audit after insert or update or delete on public.report_presentations
  for each row execute function public.audit_row();
drop trigger if exists report_presentations_consistency on public.report_presentations;
create trigger report_presentations_consistency before insert or update on public.report_presentations
  for each row execute function public.ir_document_consistency();
drop trigger if exists report_presentations_publish on public.report_presentations;
create trigger report_presentations_publish before insert or update on public.report_presentations
  for each row execute function public.gate_publish('report');

drop trigger if exists corporate_documents_updated_at on public.corporate_documents;
create trigger corporate_documents_updated_at before update on public.corporate_documents
  for each row execute function public.set_updated_at();
drop trigger if exists corporate_documents_audit on public.corporate_documents;
create trigger corporate_documents_audit after insert or update or delete on public.corporate_documents
  for each row execute function public.audit_row();
drop trigger if exists corporate_documents_consistency on public.corporate_documents;
create trigger corporate_documents_consistency before insert or update on public.corporate_documents
  for each row execute function public.ir_document_consistency();
drop trigger if exists corporate_documents_publish on public.corporate_documents;
create trigger corporate_documents_publish before insert or update on public.corporate_documents
  for each row execute function public.gate_publish('corporate_document');

drop trigger if exists announcements_updated_at on public.announcements;
create trigger announcements_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();
drop trigger if exists announcements_audit on public.announcements;
create trigger announcements_audit after insert or update or delete on public.announcements
  for each row execute function public.audit_row();
drop trigger if exists announcements_publish on public.announcements;
create trigger announcements_publish before insert or update on public.announcements
  for each row execute function public.gate_publish('announcement');

drop trigger if exists future_gated_sections_guard on public.future_gated_sections;
create trigger future_gated_sections_guard before insert or update on public.future_gated_sections
  for each row execute function public.guard_gated_sections();
drop trigger if exists future_gated_sections_audit on public.future_gated_sections;
create trigger future_gated_sections_audit after insert or update or delete on public.future_gated_sections
  for each row execute function public.audit_row();

drop trigger if exists data_room_documents_audit on public.data_room_documents;
create trigger data_room_documents_audit after insert or update or delete on public.data_room_documents
  for each row execute function public.audit_row();
drop trigger if exists data_room_requests_audit on public.data_room_access_requests;
create trigger data_room_requests_audit after insert or update or delete on public.data_room_access_requests
  for each row execute function public.audit_row();
drop trigger if exists investor_contacts_audit on public.investor_contacts;
create trigger investor_contacts_audit after insert or update or delete on public.investor_contacts
  for each row execute function public.audit_row();

-- ---------------------------------------------------------------------------
-- Public views (explicit filters; views are the only anon surface)
-- ---------------------------------------------------------------------------

create or replace view public.v_public_investor_content as
select c.id, c.group_key, c.section_key, c.title, c.body, c.display_order, c.seo_title, c.seo_description, c.updated_at
from public.investor_content c
where c.status = 'published' and c.archived_at is null;

create or replace view public.v_public_investor_content_platform_links as
select l.content_id, l.platform_id, l.position, p.slug as platform_slug, p.name as platform_name
from public.investor_content_platform_links l
join public.investor_content c on c.id = l.content_id and c.status = 'published' and c.archived_at is null
join public.platforms p on p.id = l.platform_id
where p.status = 'published' and p.archived_at is null;

create or replace view public.v_public_announcements as
select a.id, a.slug, a.title, a.category, a.summary, a.full_content, a.publication_date,
       a.featured, a.related_branch_id, a.related_platform_id,
       b.name as branch_name, b.slug as branch_slug, b.destination_type as branch_destination_type, b.external_url as branch_external_url,
       p.name as platform_name, p.slug as platform_slug,
       a.seo_title, a.seo_description, a.updated_at
from public.announcements a
left join public.branches b on b.id = a.related_branch_id and b.status = 'published' and b.archived_at is null
left join public.platforms p on p.id = a.related_platform_id and p.status = 'published' and p.archived_at is null
where a.status = 'published' and coalesce(a.publication_date, now()) <= now();

create or replace view public.v_public_report_presentations as
select id, title, slug, type, document_status, status, storage_path, external_url, published_at, updated_at
from public.report_presentations
where status = 'published' and document_status = 'published';

create or replace view public.v_public_corporate_documents as
select id, title, slug, doc_type, document_status, status, storage_path, external_url, published_at, updated_at
from public.corporate_documents
where status = 'published' and document_status = 'published';

create or replace view public.v_public_funding_rounds as
select id, round_name, round_type, target_amount, amount_raised, currency, round_date,
       lead_investor, participating_investors, status, use_of_funds, public_visibility, updated_at
from public.funding_rounds
where content_status = 'published' and public_visibility = true and status <> 'planned';

create or replace view public.enabled_gated_sections as
select section_key, justification, milestone_evidence, enabled_at
from public.future_gated_sections
where enabled = true;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.investor_content enable row level security;
alter table public.investor_content_platform_links enable row level security;
alter table public.future_gated_sections enable row level security;
alter table public.funding_rounds enable row level security;
alter table public.report_presentations enable row level security;
alter table public.corporate_documents enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_attachments enable row level security;
alter table public.funding_round_documents enable row level security;
alter table public.data_room_documents enable row level security;
alter table public.data_room_access_requests enable row level security;
alter table public.data_room_access_log enable row level security;
alter table public.investor_contacts enable row level security;
alter table public.email_alert_subscriptions enable row level security;

drop policy if exists investor_content_admin_read on public.investor_content;
create policy investor_content_admin_read on public.investor_content for select to authenticated using (public.is_admin());
drop policy if exists investor_content_content_write on public.investor_content;
create policy investor_content_content_write on public.investor_content for insert to authenticated
  with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists investor_content_content_update on public.investor_content;
create policy investor_content_content_update on public.investor_content for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or public.has_role('content_admin'));

drop policy if exists ir_links_admin_read on public.investor_content_platform_links;
create policy ir_links_admin_read on public.investor_content_platform_links for select to authenticated using (public.is_admin());
drop policy if exists ir_links_write on public.investor_content_platform_links;
create policy ir_links_write on public.investor_content_platform_links for all to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or public.has_role('content_admin'));

drop policy if exists gated_admin_read on public.future_gated_sections;
create policy gated_admin_read on public.future_gated_sections for select to authenticated using (public.is_admin());
drop policy if exists gated_super_write on public.future_gated_sections;
create policy gated_super_write on public.future_gated_sections for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists funding_admin_read on public.funding_rounds;
create policy funding_admin_read on public.funding_rounds for select to authenticated using (public.is_admin());
drop policy if exists funding_super_write on public.funding_rounds;
create policy funding_super_write on public.funding_rounds for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists reports_admin_read on public.report_presentations;
create policy reports_admin_read on public.report_presentations for select to authenticated using (public.is_admin());
drop policy if exists reports_content_write on public.report_presentations;
create policy reports_content_write on public.report_presentations for insert to authenticated
  with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists reports_content_update on public.report_presentations;
create policy reports_content_update on public.report_presentations for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or public.has_role('content_admin'));

drop policy if exists corp_docs_admin_read on public.corporate_documents;
create policy corp_docs_admin_read on public.corporate_documents for select to authenticated using (public.is_admin());
drop policy if exists corp_docs_content_write on public.corporate_documents;
create policy corp_docs_content_write on public.corporate_documents for insert to authenticated
  with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists corp_docs_content_update on public.corporate_documents;
create policy corp_docs_content_update on public.corporate_documents for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or public.has_role('content_admin'));

drop policy if exists announcements_admin_read on public.announcements;
create policy announcements_admin_read on public.announcements for select to authenticated using (public.is_admin());
drop policy if exists announcements_content_write on public.announcements;
create policy announcements_content_write on public.announcements for insert to authenticated
  with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists announcements_content_update on public.announcements;
create policy announcements_content_update on public.announcements for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or public.has_role('content_admin'));

drop policy if exists announcement_attachments_admin on public.announcement_attachments;
create policy announcement_attachments_admin on public.announcement_attachments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists funding_round_documents_admin on public.funding_round_documents;
create policy funding_round_documents_admin on public.funding_round_documents for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists data_room_docs_own on public.data_room_documents;
create policy data_room_docs_own on public.data_room_documents for select to authenticated
  using (document_status = 'published' and confidentiality_tier <= public.dr_active_tier());
drop policy if exists data_room_docs_admin on public.data_room_documents;
create policy data_room_docs_admin on public.data_room_documents for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists data_room_requests_own on public.data_room_access_requests;
create policy data_room_requests_own on public.data_room_access_requests for select to authenticated
  using (auth_user_id = auth.uid());
drop policy if exists data_room_requests_super on public.data_room_access_requests;
create policy data_room_requests_super on public.data_room_access_requests for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists data_room_log_admin on public.data_room_access_log;
create policy data_room_log_admin on public.data_room_access_log for select to authenticated using (public.is_super_admin() or public.has_role('system_admin'));

drop policy if exists investor_contacts_read on public.investor_contacts;
create policy investor_contacts_read on public.investor_contacts for select to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists investor_contacts_super_write on public.investor_contacts;
create policy investor_contacts_super_write on public.investor_contacts for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists email_alerts_super on public.email_alert_subscriptions;
create policy email_alerts_super on public.email_alert_subscriptions for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

grant select on public.v_public_investor_content, public.v_public_investor_content_platform_links,
  public.v_public_announcements, public.v_public_report_presentations,
  public.v_public_corporate_documents, public.v_public_funding_rounds,
  public.enabled_gated_sections to anon, authenticated;

grant select, insert, update on public.investor_content, public.investor_content_platform_links,
  public.report_presentations, public.corporate_documents, public.announcements,
  public.announcement_attachments, public.funding_round_documents to authenticated;
grant select, insert, update on public.funding_rounds, public.future_gated_sections to authenticated;
grant select, insert, update on public.data_room_documents, public.data_room_access_requests,
  public.investor_contacts, public.email_alert_subscriptions to authenticated;
grant select on public.data_room_access_log to authenticated;
grant execute on function public.dr_active_tier() to authenticated;

revoke update, delete on public.data_room_access_log from public, anon, authenticated;
revoke select on public.contact_routes from anon;

-- Storage: private data-room bucket; no anon/authenticated object policies.
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('data-room', 'data-room', false, 26214400,
    array['application/pdf','image/png','image/jpeg','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
  on conflict (id) do nothing;
  execute 'drop policy if exists data_room_read on storage.objects';
end;
$$;

-- ---------------------------------------------------------------------------
-- Structural seeds
-- ---------------------------------------------------------------------------

insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('investors', '/investors', 'Investor Relations', 'published', true, now())
on conflict (slug) do nothing;

insert into public.page_sections (page_id, type, position, data, status)
select p.id, v.type, v.position, v.data, 'published'
from public.pages p
cross join (values
  ('ir_hero', 1, jsonb_build_object(
    'eyebrow', 'INVESTOR RELATIONS',
    'heading', 'INVESTOR RELATIONS',
    'body', 'Building the infrastructure for AI-powered scientific discovery, technology development, and intelligent commercialization.',
    'primary_cta_label', 'Explore Investment Opportunity',
    'primary_cta_href', '/investors/investment-thesis',
    'secondary_cta_label', 'Contact Investor Relations',
    'secondary_cta_href', '/investors/contact'
  )),
  ('ir_flow', 2, jsonb_build_object(
    'heading', 'FROM SCIENCE TO COMMERCIALIZATION',
    'steps', jsonb_build_array('AI + SCIENCE', 'COMPUTATION', 'AUTOMATION', 'SCIENTIFIC DISCOVERY', 'TECHNOLOGY CREATION', 'COMMERCIALIZATION')
  )),
  ('ir_thesis', 3, jsonb_build_object('heading', 'INVESTMENT THESIS', 'group_key', 'investment_thesis')),
  ('ir_company', 4, jsonb_build_object('heading', 'COMPANY & INVESTMENT', 'group_key', 'company_investment')),
  ('ir_governance', 5, jsonb_build_object('heading', 'CORPORATE GOVERNANCE', 'group_key', 'governance')),
  ('ir_announcements', 6, jsonb_build_object('heading', 'INVESTOR ANNOUNCEMENTS')),
  ('ir_reports', 7, jsonb_build_object('heading', 'REPORTS & PRESENTATIONS')),
  ('ir_funding', 8, jsonb_build_object('heading', 'FUNDING & CAPITAL', 'group_key', 'funding_capital')),
  ('ir_esg', 9, jsonb_build_object('heading', 'ESG & SCIENTIFIC IMPACT', 'group_key', 'esg_impact')),
  ('ir_resources', 10, jsonb_build_object('heading', 'INVESTOR RESOURCES', 'group_key', 'resources')),
  ('ir_market', 11, jsonb_build_object('heading', 'MARKET & INVESTOR RESEARCH', 'group_key', 'market_research')),
  ('ir_contact', 12, jsonb_build_object('heading', 'INVESTOR CONTACT')),
  ('ir_data_room', 13, jsonb_build_object('heading', 'SECURE INVESTOR DATA ROOM'))
) as v(type, position, data)
where p.slug = 'investors'
  and not exists (select 1 from public.page_sections s where s.page_id = p.id and s.type = v.type and s.archived_at is null);

insert into public.seo_meta (content_type, content_id, title, description, canonical_path)
select 'pages', p.id, 'Investor Relations',
  'InnovaSci AI Labs investor relations: investment thesis, governance, announcements, reports, funding and secure data room.',
  '/investors'
from public.pages p where p.slug = 'investors'
on conflict (content_type, content_id) do nothing;

insert into public.future_gated_sections (section_key, enabled)
values ('listing_documents', false), ('analyst_coverage', false), ('stock_exchange_announcements', false)
on conflict (section_key) do nothing;

insert into public.investor_content (group_key, section_key, title, display_order, status)
select v.group_key::public.ir_group, v.section_key, v.title, v.ord, 'draft'
from (values
  ('investment_thesis','thesis_problem','The Problem',1),
  ('investment_thesis','thesis_market_opportunity','Market Opportunity',2),
  ('investment_thesis','thesis_technology_advantage','Technology & Scientific Advantage',3),
  ('investment_thesis','thesis_platform_ecosystem','Platform Ecosystem',4),
  ('investment_thesis','thesis_business_model','Business Model',5),
  ('investment_thesis','thesis_commercialization','Commercialization Strategy',6),
  ('investment_thesis','thesis_moat','Competitive Moat',7),
  ('investment_thesis','thesis_vision','Long-Term Vision',8),
  ('investment_thesis','thesis_why_invest','Why Invest',9),
  ('company_investment','company_overview','Company Overview',1),
  ('company_investment','company_mission_vision','Mission & Vision',2),
  ('company_investment','company_market_opportunity','Market Opportunity',3),
  ('company_investment','company_business_model','Business Model',4),
  ('company_investment','company_revenue_model','Revenue Model',5),
  ('company_investment','company_growth_strategy','Growth Strategy',6),
  ('company_investment','company_technology_moat','Technology Moat',7),
  ('company_investment','company_scientific_moat','Scientific Moat',8),
  ('company_investment','company_ip_strategy','IP Strategy',9),
  ('company_investment','company_expansion','Expansion Strategy',10),
  ('governance','gov_framework','Governance Framework',1),
  ('governance','gov_board','Board of Directors',2),
  ('governance','gov_executive','Executive Leadership',3),
  ('governance','gov_advisory','Advisory Boards',4),
  ('governance','gov_committees','Committees',5),
  ('governance','gov_structure','Organizational Structure',6),
  ('governance','gov_code_ethics','Code of Ethics',7),
  ('governance','gov_conflict','Conflict of Interest Policy',8),
  ('governance','gov_risk','Risk Management',9),
  ('governance','gov_integrity','Scientific Integrity',10),
  ('governance','gov_responsible_ai','Responsible AI & Technology Governance',11),
  ('esg_impact','esg_environmental','Environmental',1),
  ('esg_impact','esg_social','Social',2),
  ('esg_impact','esg_governance','Governance',3),
  ('esg_impact','esg_responsible_ai','Responsible AI',4),
  ('esg_impact','esg_scientific_ethics','Scientific Ethics',5),
  ('esg_impact','esg_research_integrity','Research Integrity',6),
  ('esg_impact','esg_data','Data Responsibility',7),
  ('esg_impact','esg_health_safety','Health & Safety',8),
  ('esg_impact','esg_agriculture','Sustainable Agriculture',9),
  ('esg_impact','esg_community','Community & Education Impact',10),
  ('funding_capital','fund_history','Funding History',1),
  ('funding_capital','fund_capital_strategy','Capital Strategy',2),
  ('funding_capital','fund_current_raise','Current Raise',3),
  ('funding_capital','fund_opportunities','Investment Opportunities',4),
  ('funding_capital','fund_shareholders','Shareholder Information',5),
  ('funding_capital','fund_capital_structure','Capital Structure',6),
  ('funding_capital','fund_strategic_investors','Strategic Investors',7),
  ('funding_capital','fund_use_of_funds','Use of Funds',8),
  ('resources','res_faq','FAQ',1),
  ('resources','res_fact_sheet','Company Fact Sheet',2),
  ('resources','res_deck','Investor Deck',3),
  ('resources','res_financial_highlights','Financial Highlights',4),
  ('resources','res_technology','Technology Overview',5),
  ('resources','res_scientific','Scientific Overview',6),
  ('resources','res_market','Market Overview',7),
  ('resources','res_corporate_docs','Corporate Documents',8),
  ('resources','res_due_diligence','Due Diligence Resources',9),
  ('market_research','market_independent','Independent Research',1),
  ('market_research','market_industry','Industry Reports',2),
  ('market_research','market_intelligence','Market Intelligence',3),
  ('market_research','market_investor','Investor Research',4),
  ('market_research','market_third_party','Third-Party Analysis',5)
) as v(group_key, section_key, title, ord)
on conflict (section_key) do nothing;

insert into public.contact_routes (route_key, label, display_order, status)
values ('investor_relations', 'Investor Relations', 10, 'draft')
on conflict (route_key) do nothing;
