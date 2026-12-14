-- PAGE 07 — MEDIA & INSIGHTS.
-- One Master Content Model for News, Insights, Blog, Media Coverage, Events,
-- Press Resources and Brand Assets. Publications are read through the RMS
-- publications table; this migration only adds a presentation overlay.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'content_type'
  ) then
    create type public.content_type as enum
      ('news','press_release','insight','blog','media_coverage','event',
       'platform_update','pipeline_update','press_resource','media_asset');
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
      and t.typname = 'coverage_type'
  ) then
    create type public.coverage_type as enum
      ('news','interview','podcast','television','magazine','scientific_media',
       'technology_media','business_media');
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
      and t.typname = 'event_status'
  ) then
    create type public.event_status as enum ('upcoming','live','past');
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
      and t.typname = 'relation_target'
  ) then
    create type public.relation_target as enum
      ('platform','branch','department','research_program','research_project',
       'pipeline','technology','product');
  end if;
end;
$$;

-- Approval scopes are permissions, not app roles. publish_approvals can now
-- carry either the legacy role sign-off or a PAGE_07 scope sign-off.
alter table public.publish_approvals
  add column if not exists required_scope text;
alter table public.publish_approvals
  alter column required_signoff_role drop not null;
alter table public.publish_approvals
  drop constraint if exists publish_approvals_required_signoff_check;
alter table public.publish_approvals
  add constraint publish_approvals_required_signoff_check
  check (required_scope is not null or required_signoff_role is not null);

create table if not exists public.content_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  content_type public.content_type,
  show_in_menu boolean not null default false,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create unique index if not exists content_categories_order_uq
  on public.content_categories(display_order) where archived_at is null and show_in_menu;

create table if not exists public.authors (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  role_title text,
  bio text,
  researcher_id uuid references public.researchers(id) on delete set null,
  photo_id uuid references public.media_assets(id) on delete set null,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  content_type public.content_type not null,
  title text not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt text,
  body jsonb check (body is null or jsonb_typeof(body) = 'array'),
  thumbnail_id uuid references public.media_assets(id) on delete set null,
  hero_image_id uuid references public.media_assets(id) on delete set null,
  category_id uuid references public.content_categories(id) on delete set null,
  tags text[] not null default '{}',
  featured boolean not null default false,
  published_at timestamptz,
  scheduled_for timestamptz,
  seo_title text,
  seo_description text,
  og_image_id uuid references public.media_assets(id) on delete set null,
  canonical_url text check (canonical_url is null or canonical_url ~ '^https://'),
  is_demo boolean not null default false,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (content_type, slug),
  check (status <> 'published' or published_at is not null)
);
create index if not exists content_items_list_idx
  on public.content_items(content_type, published_at desc) where status = 'published';
create index if not exists content_items_search_idx on public.content_items using gin
  (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(excerpt,'')));
create index if not exists content_items_tags_idx on public.content_items using gin(tags);

create table if not exists public.content_item_authors (
  content_item_id uuid not null references public.content_items(id) on delete cascade,
  author_id uuid not null references public.authors(id) on delete restrict,
  position int not null default 0,
  primary key (content_item_id, author_id)
);

create table if not exists public.content_relations (
  id uuid primary key default gen_random_uuid(),
  content_item_id uuid not null references public.content_items(id) on delete cascade,
  target_type public.relation_target not null,
  target_id uuid not null,
  unique (content_item_id, target_type, target_id)
);
create index if not exists content_relations_target_idx
  on public.content_relations(target_type, target_id);

create table if not exists public.media_coverage_items (
  content_item_id uuid primary key references public.content_items(id) on delete cascade,
  source text not null,
  publication_name text not null,
  coverage_type public.coverage_type not null,
  external_url text not null check (external_url ~ '^https://'),
  related_topic text,
  summary text
);

create table if not exists public.event_items (
  content_item_id uuid primary key references public.content_items(id) on delete cascade,
  event_type text not null,
  organizer text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  timezone text,
  location text,
  speakers jsonb not null default '[]'::jsonb check (jsonb_typeof(speakers) = 'array'),
  registration_url text check (registration_url is null or registration_url ~ '^https://'),
  recording_url text check (recording_url is null or recording_url ~ '^https://'),
  slides_resources_url text check (slides_resources_url is null or slides_resources_url ~ '^https://'),
  event_status public.event_status not null default 'upcoming'
);

create table if not exists public.press_resource_files (
  content_item_id uuid primary key references public.content_items(id) on delete cascade,
  kit text not null check (kit in ('press','design')),
  file_id uuid not null references public.media_assets(id) on delete restrict,
  group_label text,
  display_order int not null default 0
);

create table if not exists public.publication_media_presentation (
  id uuid primary key default gen_random_uuid(),
  publication_id uuid not null unique references public.publications(id) on delete cascade,
  featured boolean not null default false,
  media_facing_summary text,
  related_media_asset_ids uuid[] not null default '{}',
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.approval_scopes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  scope text not null check (scope in (
    'editorial','executive_communications','scientific',
    'metadata_verification','external_source_verification','event','brand'
  )),
  granted_by uuid references public.profiles(id),
  granted_at timestamptz not null default now(),
  primary key (user_id, scope)
);

create table if not exists public.approval_matrix (
  content_type public.content_type not null,
  required_scope text not null check (required_scope in (
    'editorial','executive_communications','scientific',
    'metadata_verification','external_source_verification','event','brand'
  )),
  primary key (content_type, required_scope)
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  consent_text_version text not null,
  created_at timestamptz not null default now()
);
create index if not exists newsletter_subscribers_pending_idx
  on public.newsletter_subscribers(created_at) where confirmed_at is null and unsubscribed_at is null;

create table if not exists public.content_views (
  content_item_id uuid not null references public.content_items(id) on delete cascade,
  day date not null default current_date,
  views int not null default 0 check (views >= 0),
  primary key (content_item_id, day)
);

-- ---------------------------------------------------------------------------
-- Validation helpers and guards
-- ---------------------------------------------------------------------------

create or replace function public.media_relation_target_published(
  p_target_type public.relation_target,
  p_target_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case p_target_type
    when 'platform' then exists (
      select 1 from public.platforms t
      where t.id = p_target_id and t.status = 'published'
        and t.is_visible and t.archived_at is null and not t.is_demo
    )
    when 'branch' then exists (
      select 1 from public.branches t
      where t.id = p_target_id and t.status = 'published'
        and t.is_visible and t.archived_at is null and not t.is_demo
    )
    when 'department' then exists (
      select 1 from public.departments t
      where t.id = p_target_id and t.status = 'published'
        and t.archived_at is null and not t.is_demo
    )
    when 'research_program' then exists (
      select 1 from public.research_programs t
      where t.id = p_target_id and t.status = 'published'
        and t.archived_at is null and not t.is_demo
    )
    when 'research_project' then exists (
      select 1 from public.research_projects t
      where t.id = p_target_id and t.status = 'published'
        and t.archived_at is null and not t.is_demo
    )
    when 'pipeline' then exists (
      select 1 from public.pipelines t
      where t.id = p_target_id and t.status = 'published'
        and t.is_visible and t.archived_at is null and not t.is_demo
    )
    when 'technology' then exists (
      select 1 from public.research_technologies t
      where t.id = p_target_id and t.status = 'published'
        and t.archived_at is null and not t.is_demo
    )
    else false
  end;
$$;

create or replace function public.content_relation_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.target_type = 'product' then
    raise exception 'Product relations require a canonical products table'
      using errcode = '23514';
  end if;

  if not exists (
    select 1 from (
      select id from public.platforms where new.target_type = 'platform'
      union all select id from public.branches where new.target_type = 'branch'
      union all select id from public.departments where new.target_type = 'department'
      union all select id from public.research_programs where new.target_type = 'research_program'
      union all select id from public.research_projects where new.target_type = 'research_project'
      union all select id from public.pipelines where new.target_type = 'pipeline'
      union all select id from public.research_technologies where new.target_type = 'technology'
    ) target
    where target.id = new.target_id
  ) then
    raise exception 'Content relation target does not exist'
      using errcode = '23503';
  end if;
  return new;
end;
$$;

create or replace function public.guard_approval()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  approver_role public.app_role;
begin
  if public.is_privileged() then
    return new;
  end if;

  if new.status = 'approved' then
    if new.approved_by is null then
      raise exception 'An approval needs approved_by';
    end if;
    if new.requested_by is not null and new.approved_by = new.requested_by then
      raise exception 'Second-role sign-off cannot be the requester';
    end if;

    if new.required_scope is not null then
      if not exists (
        select 1 from public.approval_scopes s
        where s.user_id = new.approved_by and s.scope = new.required_scope
      ) then
        raise exception 'Approver must hold the % scope', new.required_scope;
      end if;
    else
      select p.role into approver_role from public.profiles p where p.id = new.approved_by;
      if approver_role is distinct from new.required_signoff_role then
        raise exception 'Approver must hold the required sign-off role (%)', new.required_signoff_role;
      end if;
    end if;

    new.approved_at := coalesce(new.approved_at, now());
  else
    new.approved_by := null;
    new.approved_at := null;
  end if;

  return new;
end;
$$;

create or replace function public.content_publish_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  missing_scope text;
  approved_count int;
  required_count int;
begin
  if public.is_privileged() then
    return new;
  end if;

  if tg_op = 'UPDATE' and old.content_type is distinct from new.content_type then
    raise exception 'Content type is immutable after creation'
      using errcode = '23514';
  end if;

  if new.status <> 'published' then
    return new;
  end if;

  if new.created_by is not null and not exists (
    select 1 from public.profiles p where p.id = new.created_by
  ) then
    raise exception 'Content author must be a profile';
  end if;

  select count(*) into required_count
  from public.approval_matrix m where m.content_type = new.content_type;
  if required_count = 0 then
    raise exception 'No approval matrix is configured for %', new.content_type;
  end if;

  select m.required_scope into missing_scope
  from public.approval_matrix m
  where m.content_type = new.content_type
    and not exists (
      select 1 from public.publish_approvals a
      where a.content_type = 'content_item'
        and a.content_id = new.id
        and a.required_scope = m.required_scope
        and a.status = 'approved'
        and a.approved_by is not null
        and (new.created_by is null or a.approved_by <> new.created_by)
        and (a.requested_by is null or a.approved_by <> a.requested_by)
    )
  limit 1;
  if missing_scope is not null then
    raise exception 'Publishing % requires an approved % sign-off', new.content_type, missing_scope
      using errcode = '42501';
  end if;

  select count(distinct a.approved_by) into approved_count
  from public.publish_approvals a
  join public.approval_matrix m
    on m.content_type = new.content_type and m.required_scope = a.required_scope
  where a.content_type = 'content_item'
    and a.content_id = new.id
    and a.status = 'approved'
    and a.approved_by is not null
    and (new.created_by is null or a.approved_by <> new.created_by);
  if approved_count < required_count then
    raise exception 'Each approval scope needs a distinct approver'
      using errcode = '42501';
  end if;

  if new.content_type = 'media_coverage' and not exists (
    select 1 from public.media_coverage_items m where m.content_item_id = new.id
  ) then
    raise exception 'A published media coverage item needs its coverage row';
  end if;
  if new.content_type = 'event' and not exists (
    select 1 from public.event_items e where e.content_item_id = new.id
  ) then
    raise exception 'A published event needs its event row';
  end if;

  if exists (
    select 1 from public.content_relations r
    where r.content_item_id = new.id
      and not public.media_relation_target_published(r.target_type, r.target_id)
  ) then
    raise exception 'Every published relation must resolve to a published canonical row';
  end if;

  return new;
end;
$$;

create or replace function public.publication_presentation_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;

  if new.status = 'published' then
    if not exists (
      select 1 from public.publications p
      where p.id = new.publication_id and p.status = 'published'
        and p.archived_at is null and not p.is_demo
    ) then
      raise exception 'A published media presentation needs a published RMS publication';
    end if;
    if not exists (
      select 1 from public.publish_approvals a
      where a.content_type = 'publication_media_presentation'
        and a.content_id = new.id
        and a.required_scope = 'metadata_verification'
        and a.status = 'approved'
        and a.approved_by is not null
        and (new.created_by is null or a.approved_by <> new.created_by)
    ) then
      raise exception 'A published media presentation needs metadata verification'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.publish_scheduled_media()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.content_items
  set status = 'published',
      published_at = coalesce(published_at, scheduled_for, now())
  where status = 'approved'
    and scheduled_for is not null
    and scheduled_for <= now()
    and archived_at is null;

  update public.publication_media_presentation
  set status = 'published'
  where status = 'approved'
    and publication_id in (
      select id from public.publications where status = 'published' and archived_at is null
    );
end;
$$;

create or replace function public.flip_media_event_status()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.event_items e
  set event_status = case
    when now() < e.starts_at then 'upcoming'::public.event_status
    when e.ends_at is not null and now() > e.ends_at then 'past'::public.event_status
    else 'live'::public.event_status
  end
  where e.event_status is distinct from case
    when now() < e.starts_at then 'upcoming'::public.event_status
    when e.ends_at is not null and now() > e.ends_at then 'past'::public.event_status
    else 'live'::public.event_status
  end;
end;
$$;

create or replace function public.purge_newsletter_subscribers()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.newsletter_subscribers
  where (confirmed_at is null and unsubscribed_at is null and created_at < now() - interval '30 days')
     or (unsubscribed_at is not null and unsubscribed_at < now() - interval '2 years');
end;
$$;

-- ---------------------------------------------------------------------------
-- Search and public read models
-- ---------------------------------------------------------------------------

create or replace function public.search_media(
  p_q text default null,
  p_type text default null,
  p_domain text default null,
  p_platform uuid default null,
  p_branch uuid default null,
  p_program uuid default null,
  p_pipeline uuid default null,
  p_author uuid default null,
  p_year int default null,
  p_topic text default null
)
returns table (
  id uuid,
  kind text,
  content_type text,
  title text,
  slug text,
  excerpt text,
  published_at timestamptz,
  category_name text,
  category_slug text,
  year int,
  thumbnail_bucket text,
  thumbnail_path text,
  thumbnail_alt text,
  source text,
  publication_name text,
  external_url text,
  route text
)
language sql
stable
security invoker
set search_path = ''
as $$
with content as (
  select
    ci.id,
    'content'::text as kind,
    ci.content_type::text as content_type,
    ci.title,
    ci.slug,
    ci.excerpt,
    ci.published_at,
    cc.name as category_name,
    cc.slug as category_slug,
    extract(year from coalesce(ci.published_at, ci.created_at))::int as year,
    ma.bucket as thumbnail_bucket,
    ma.path as thumbnail_path,
    ma.alt_text as thumbnail_alt,
    mci.source,
    mci.publication_name,
    mci.external_url,
    case ci.content_type
      when 'news' then '/media-insights/news/' || ci.slug
      when 'press_release' then '/media-insights/news/' || ci.slug
      when 'insight' then '/media-insights/insights/' || ci.slug
      when 'blog' then '/media-insights/blog/' || ci.slug
      when 'media_coverage' then '/media-insights/coverage/' || ci.slug
      when 'event' then '/media-insights/events/' || ci.slug
      when 'press_resource' then '/media-insights/press'
      when 'media_asset' then '/media-insights/design-kit'
      else '/media-insights'
    end as route
  from public.content_items ci
  left join public.content_categories cc on cc.id = ci.category_id
  left join public.media_assets ma on ma.id = ci.thumbnail_id
  left join public.media_coverage_items mci on mci.content_item_id = ci.id
  where ci.status = 'published' and ci.archived_at is null and not ci.is_demo
    and ci.published_at <= now()
    and (p_type is null or p_type <> 'publication')
    and (p_type is null or ci.content_type::text = p_type)
    and (p_topic is null or cc.slug = p_topic or p_topic = any(ci.tags))
    and (p_q is null or ci.title ilike '%' || p_q || '%'
      or coalesce(ci.excerpt, '') ilike '%' || p_q || '%'
      or exists (select 1 from unnest(ci.tags) tag where tag ilike '%' || p_q || '%'))
    and (p_year is null or extract(year from coalesce(ci.published_at, ci.created_at))::int = p_year)
    and (p_author is null or exists (
      select 1 from public.content_item_authors cia
      where cia.content_item_id = ci.id and cia.author_id = p_author
    ))
    and (p_platform is null or exists (
      select 1 from public.content_relations r
      where r.content_item_id = ci.id and r.target_type = 'platform' and r.target_id = p_platform
    ))
    and (p_branch is null or exists (
      select 1 from public.content_relations r
      where r.content_item_id = ci.id and r.target_type = 'branch' and r.target_id = p_branch
    ))
    and (p_program is null or exists (
      select 1 from public.content_relations r
      where r.content_item_id = ci.id and r.target_type = 'research_program' and r.target_id = p_program
    ))
    and (p_pipeline is null or exists (
      select 1 from public.content_relations r
      where r.content_item_id = ci.id and r.target_type = 'pipeline' and r.target_id = p_pipeline
    ))
    and (p_domain is null or exists (
      select 1 from public.content_relations r
      join public.departments d on d.id = r.target_id
      where r.content_item_id = ci.id and r.target_type = 'department'
        and p_domain = any(d.scientific_domains)
    ))
),
publications as (
  select
    p.id,
    'publication'::text as kind,
    'publication'::text as content_type,
    p.title,
    p.slug,
    coalesce(pmp.media_facing_summary, p.abstract) as excerpt,
    coalesce(p.published_at, make_date(p.published_year, 1, 1)::timestamptz) as published_at,
    'Research & Publications'::text as category_name,
    'research-publications'::text as category_slug,
    p.published_year as year,
    null::text as thumbnail_bucket,
    null::text as thumbnail_path,
    null::text as thumbnail_alt,
    null::text as source,
    null::text as publication_name,
    null::text as external_url,
    '/media-insights/publications/' || p.slug as route
  from public.publications p
  left join public.publication_media_presentation pmp
    on pmp.publication_id = p.id and pmp.status = 'published'
  where p.status = 'published' and p.archived_at is null and not p.is_demo
    and (p_type is null or p_type = 'publication')
    and (p_q is null or p.title ilike '%' || p_q || '%'
      or coalesce(p.abstract, '') ilike '%' || p_q || '%'
      or coalesce(pmp.media_facing_summary, '') ilike '%' || p_q || '%')
    and (p_year is null or p.published_year = p_year)
    and (p_author is null or exists (
      select 1 from public.publication_authors pa
      where pa.publication_id = p.id and pa.researcher_id = p_author
    ))
    and (p_domain is null or exists (
      select 1 from public.departments d
      where d.id = p.department_id and p_domain = any(d.scientific_domains)
    ))
    and p_platform is null and p_branch is null and p_program is null and p_pipeline is null
    and (p_topic is null or p_topic = 'research-publications')
)
select * from content
union all
select * from publications
order by published_at desc nulls last, title;
$$;

create or replace view public.v_media_content
with (security_invoker = true)
as
select
  ci.id,
  ci.content_type,
  ci.title,
  ci.slug,
  ci.excerpt,
  ci.body,
  ci.tags,
  ci.featured,
  ci.published_at,
  ci.scheduled_for,
  ci.seo_title,
  ci.seo_description,
  ci.canonical_url,
  ci.status,
  ci.updated_at,
  cc.slug as category_slug,
  cc.name as category_name,
  ma.bucket as thumbnail_bucket,
  ma.path as thumbnail_path,
  ma.alt_text as thumbnail_alt,
  hero.bucket as hero_bucket,
  hero.path as hero_path,
  hero.alt_text as hero_alt,
  coalesce(
    (select jsonb_agg(jsonb_build_object('id', a.id, 'name', a.full_name, 'role', a.role_title)
       order by cia.position)
     from public.content_item_authors cia
     join public.authors a on a.id = cia.author_id and a.status = 'published' and a.archived_at is null
     where cia.content_item_id = ci.id),
    '[]'::jsonb
  ) as authors
from public.content_items ci
left join public.content_categories cc on cc.id = ci.category_id
left join public.media_assets ma on ma.id = ci.thumbnail_id
left join public.media_assets hero on hero.id = ci.hero_image_id
where ci.status = 'published' and ci.archived_at is null and not ci.is_demo
  and ci.published_at <= now();

create or replace view public.v_media_publications
with (security_invoker = true)
as
select
  p.id,
  p.slug,
  p.title,
  p.abstract,
  p.publication_type,
  p.published_year,
  p.doi,
  p.url,
  p.published_at,
  p.updated_at,
  p.department_id,
  d.name as department_name,
  d.slug as department_slug,
  l.name as laboratory_name,
  ra.name as research_area_name,
  pmp.id as presentation_id,
  coalesce(pmp.featured, false) as featured,
  pmp.media_facing_summary,
  pmp.related_media_asset_ids,
  coalesce(
    (select jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name) order by pa.position)
     from public.publication_authors pa
     join public.researchers r on r.id = pa.researcher_id
     where pa.publication_id = p.id and r.status = 'published' and r.consent_public),
    '[]'::jsonb
  ) as authors
from public.publications p
left join public.departments d on d.id = p.department_id
left join public.laboratories l on l.id = p.laboratory_id
left join public.research_areas ra on ra.id = p.research_area_id
left join public.publication_media_presentation pmp
  on pmp.publication_id = p.id and pmp.status = 'published'
where p.status = 'published' and p.archived_at is null and not p.is_demo;

create or replace view public.v_media_events
with (security_invoker = true)
as
select ci.id, ci.title, ci.slug, ci.excerpt, ci.tags, ci.published_at, ci.updated_at,
  e.event_type, e.organizer, e.starts_at, e.ends_at, e.timezone, e.location,
  e.speakers, e.registration_url, e.recording_url, e.slides_resources_url, e.event_status
from public.content_items ci
join public.event_items e on e.content_item_id = ci.id
where ci.content_type = 'event' and ci.status = 'published'
  and ci.archived_at is null and not ci.is_demo and ci.published_at <= now();

create or replace view public.v_media_coverage
with (security_invoker = true)
as
select ci.id, ci.title, ci.slug, ci.excerpt, ci.published_at, ci.updated_at,
  m.source, m.publication_name, m.coverage_type, m.external_url, m.related_topic, m.summary
from public.content_items ci
join public.media_coverage_items m on m.content_item_id = ci.id
where ci.content_type = 'media_coverage' and ci.status = 'published'
  and ci.archived_at is null and not ci.is_demo and ci.published_at <= now();

create or replace view public.v_media_press_resources
with (security_invoker = true)
as
select ci.id, ci.title, ci.slug, ci.excerpt, ci.featured, ci.published_at,
  f.kit, f.group_label, f.display_order,
  ma.id as file_id, ma.bucket, ma.path, ma.file_name, ma.mime_type, ma.size_bytes, ma.alt_text
from public.content_items ci
join public.press_resource_files f on f.content_item_id = ci.id
join public.media_assets ma on ma.id = f.file_id
where ci.status = 'published' and ci.archived_at is null and not ci.is_demo
  and ci.published_at <= now()
  and ma.status = 'published' and ma.archived_at is null
  and (ma.is_public or ma.bucket = 'private-documents');

create or replace view public.v_media_relations
with (security_invoker = true)
as
select r.content_item_id, r.target_type, r.target_id, p.name, p.slug,
  '/platforms/' || p.slug as route
from public.content_relations r
join public.platforms p on p.id = r.target_id
where r.target_type = 'platform'
union all
select r.content_item_id, r.target_type, r.target_id, b.name, b.slug, '/branches'
from public.content_relations r
join public.branches b on b.id = r.target_id
where r.target_type = 'branch'
union all
select r.content_item_id, r.target_type, r.target_id, d.name, d.slug, '/research/departments'
from public.content_relations r
join public.departments d on d.id = r.target_id
where r.target_type = 'department'
union all
select r.content_item_id, r.target_type, r.target_id, p.name, p.slug, '/research/programs'
from public.content_relations r
join public.research_programs p on p.id = r.target_id
where r.target_type = 'research_program'
union all
select r.content_item_id, r.target_type, r.target_id, p.name, p.slug, '/research/projects'
from public.content_relations r
join public.research_projects p on p.id = r.target_id
where r.target_type = 'research_project'
union all
select r.content_item_id, r.target_type, r.target_id, p.name, p.domain_slug,
  case when p.domain_slug is null then '/pipelines/' || pl.slug
       else '/pipelines/' || pl.slug || '/' || p.domain_slug end
from public.content_relations r
join public.pipelines p on p.id = r.target_id
left join public.platforms pl on pl.id = p.platform_id
where r.target_type = 'pipeline'
union all
select r.content_item_id, r.target_type, r.target_id, t.name, t.slug, '/research/technologies'
from public.content_relations r
join public.research_technologies t on t.id = r.target_id
where r.target_type = 'technology';

create or replace function public.audit_child_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row_id text;
  v_diff jsonb;
begin
  if tg_op = 'DELETE' then
    v_row_id := old.content_item_id::text;
    v_diff := jsonb_build_object('old', to_jsonb(old));
  elsif tg_op = 'UPDATE' then
    v_row_id := new.content_item_id::text;
    v_diff := jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new));
  else
    v_row_id := new.content_item_id::text;
    v_diff := jsonb_build_object('new', to_jsonb(new));
  end if;

  insert into public.audit_log (actor, actor_role, action, table_name, row_id, diff)
  values (auth.uid(), public.current_app_role()::text, tg_op, tg_table_name, v_row_id, v_diff);
  return null;
end;
$$;

create or replace function public.audit_approval_scope()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row_id text;
  v_diff jsonb;
begin
  if tg_op = 'DELETE' then
    v_row_id := old.user_id::text || ':' || old.scope;
    v_diff := jsonb_build_object('old', to_jsonb(old));
  elsif tg_op = 'UPDATE' then
    v_row_id := new.user_id::text || ':' || new.scope;
    v_diff := jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new));
  else
    v_row_id := new.user_id::text || ':' || new.scope;
    v_diff := jsonb_build_object('new', to_jsonb(new));
  end if;

  insert into public.audit_log (actor, actor_role, action, table_name, row_id, diff)
  values (auth.uid(), public.current_app_role()::text, tg_op, tg_table_name, v_row_id, v_diff);
  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

drop trigger if exists content_categories_updated_at on public.content_categories;
create trigger content_categories_updated_at before update on public.content_categories
  for each row execute function public.set_updated_at();
drop trigger if exists authors_updated_at on public.authors;
create trigger authors_updated_at before update on public.authors
  for each row execute function public.set_updated_at();
drop trigger if exists content_items_updated_at on public.content_items;
create trigger content_items_updated_at before update on public.content_items
  for each row execute function public.set_updated_at();
drop trigger if exists publication_media_presentation_updated_at on public.publication_media_presentation;
create trigger publication_media_presentation_updated_at before update on public.publication_media_presentation
  for each row execute function public.set_updated_at();

drop trigger if exists content_items_publish_guard on public.content_items;
create trigger content_items_publish_guard before insert or update on public.content_items
  for each row execute function public.content_publish_guard();
drop trigger if exists content_relations_guard on public.content_relations;
create trigger content_relations_guard before insert or update on public.content_relations
  for each row execute function public.content_relation_guard();
drop trigger if exists publication_media_presentation_guard on public.publication_media_presentation;
create trigger publication_media_presentation_guard
  before insert or update on public.publication_media_presentation
  for each row execute function public.publication_presentation_guard();

drop trigger if exists content_categories_audit on public.content_categories;
create trigger content_categories_audit after insert or update or delete on public.content_categories
  for each row execute function public.audit_row();
drop trigger if exists authors_audit on public.authors;
create trigger authors_audit after insert or update or delete on public.authors
  for each row execute function public.audit_row();
drop trigger if exists content_items_audit on public.content_items;
create trigger content_items_audit after insert or update or delete on public.content_items
  for each row execute function public.audit_row();
drop trigger if exists media_coverage_items_audit on public.media_coverage_items;
create trigger media_coverage_items_audit after insert or update or delete on public.media_coverage_items
  for each row execute function public.audit_child_row();
drop trigger if exists event_items_audit on public.event_items;
create trigger event_items_audit after insert or update or delete on public.event_items
  for each row execute function public.audit_child_row();
drop trigger if exists press_resource_files_audit on public.press_resource_files;
create trigger press_resource_files_audit after insert or update or delete on public.press_resource_files
  for each row execute function public.audit_child_row();
drop trigger if exists publication_media_presentation_audit on public.publication_media_presentation;
create trigger publication_media_presentation_audit
  after insert or update or delete on public.publication_media_presentation
  for each row execute function public.audit_row();
drop trigger if exists approval_scopes_audit on public.approval_scopes;
create trigger approval_scopes_audit after insert or update or delete on public.approval_scopes
  for each row execute function public.audit_approval_scope();

drop trigger if exists content_items_revision on public.content_items;
create trigger content_items_revision after insert or update on public.content_items
  for each row execute function public.snapshot_revision();
drop trigger if exists publication_media_presentation_revision on public.publication_media_presentation;
create trigger publication_media_presentation_revision
  after insert or update on public.publication_media_presentation
  for each row execute function public.snapshot_revision();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.content_categories enable row level security;
alter table public.authors enable row level security;
alter table public.content_items enable row level security;
alter table public.content_item_authors enable row level security;
alter table public.content_relations enable row level security;
alter table public.media_coverage_items enable row level security;
alter table public.event_items enable row level security;
alter table public.press_resource_files enable row level security;
alter table public.publication_media_presentation enable row level security;
alter table public.approval_scopes enable row level security;
alter table public.approval_matrix enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.content_views enable row level security;

drop policy if exists content_categories_public on public.content_categories;
create policy content_categories_public on public.content_categories
  for select to anon, authenticated
  using (status = 'published' and archived_at is null);
drop policy if exists content_categories_admin_read on public.content_categories;
create policy content_categories_admin_read on public.content_categories
  for select to authenticated using (public.is_admin());
drop policy if exists content_categories_super_write on public.content_categories;
create policy content_categories_super_write on public.content_categories
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists authors_public on public.authors;
create policy authors_public on public.authors
  for select to anon, authenticated
  using (status = 'published' and archived_at is null);
drop policy if exists authors_admin_read on public.authors;
create policy authors_admin_read on public.authors
  for select to authenticated using (public.is_admin());
drop policy if exists authors_insert on public.authors;
create policy authors_insert on public.authors
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists authors_update on public.authors;
create policy authors_update on public.authors
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));

drop policy if exists ci_public on public.content_items;
create policy ci_public on public.content_items
  for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo and published_at <= now());
drop policy if exists ci_admin_read on public.content_items;
create policy ci_admin_read on public.content_items
  for select to authenticated using (public.is_admin());
drop policy if exists ci_insert on public.content_items;
create policy ci_insert on public.content_items
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists ci_update on public.content_items;
create policy ci_update on public.content_items
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));

drop policy if exists content_item_authors_public on public.content_item_authors;
create policy content_item_authors_public on public.content_item_authors
  for select to anon, authenticated
  using (exists (select 1 from public.content_items ci where ci.id = content_item_id
    and ci.status = 'published' and ci.archived_at is null and not ci.is_demo and ci.published_at <= now()));
drop policy if exists content_item_authors_admin_read on public.content_item_authors;
create policy content_item_authors_admin_read on public.content_item_authors
  for select to authenticated using (public.is_admin());
drop policy if exists content_item_authors_write on public.content_item_authors;
create policy content_item_authors_write on public.content_item_authors
  for all to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and exists (
    select 1 from public.content_items ci where ci.id = content_item_id and ci.status in ('draft','in_review'))))
  with check (public.is_super_admin() or (public.has_role('content_admin') and exists (
    select 1 from public.content_items ci where ci.id = content_item_id and ci.status in ('draft','in_review'))));

drop policy if exists content_relations_public on public.content_relations;
create policy content_relations_public on public.content_relations
  for select to anon, authenticated
  using (exists (select 1 from public.content_items ci where ci.id = content_item_id
    and ci.status = 'published' and ci.archived_at is null and not ci.is_demo and ci.published_at <= now()));
drop policy if exists content_relations_admin_read on public.content_relations;
create policy content_relations_admin_read on public.content_relations
  for select to authenticated using (public.is_admin());
drop policy if exists content_relations_write on public.content_relations;
create policy content_relations_write on public.content_relations
  for all to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and exists (
    select 1 from public.content_items ci where ci.id = content_item_id and ci.status in ('draft','in_review'))))
  with check (public.is_super_admin() or (public.has_role('content_admin') and exists (
    select 1 from public.content_items ci where ci.id = content_item_id and ci.status in ('draft','in_review'))));

drop policy if exists media_coverage_public on public.media_coverage_items;
create policy media_coverage_public on public.media_coverage_items
  for select to anon, authenticated
  using (exists (select 1 from public.content_items ci where ci.id = content_item_id
    and ci.status = 'published' and ci.archived_at is null and not ci.is_demo and ci.published_at <= now()));
drop policy if exists media_coverage_admin_read on public.media_coverage_items;
create policy media_coverage_admin_read on public.media_coverage_items
  for select to authenticated using (public.is_admin());
drop policy if exists media_coverage_write on public.media_coverage_items;
create policy media_coverage_write on public.media_coverage_items
  for all to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and exists (
    select 1 from public.content_items ci where ci.id = content_item_id and ci.status in ('draft','in_review'))))
  with check (public.is_super_admin() or (public.has_role('content_admin') and exists (
    select 1 from public.content_items ci where ci.id = content_item_id and ci.status in ('draft','in_review'))));

drop policy if exists event_items_public on public.event_items;
create policy event_items_public on public.event_items
  for select to anon, authenticated
  using (exists (select 1 from public.content_items ci where ci.id = content_item_id
    and ci.status = 'published' and ci.archived_at is null and not ci.is_demo and ci.published_at <= now()));
drop policy if exists event_items_admin_read on public.event_items;
create policy event_items_admin_read on public.event_items
  for select to authenticated using (public.is_admin());
drop policy if exists event_items_write on public.event_items;
create policy event_items_write on public.event_items
  for all to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and exists (
    select 1 from public.content_items ci where ci.id = content_item_id and ci.status in ('draft','in_review'))))
  with check (public.is_super_admin() or (public.has_role('content_admin') and exists (
    select 1 from public.content_items ci where ci.id = content_item_id and ci.status in ('draft','in_review'))));

drop policy if exists press_resource_files_public on public.press_resource_files;
create policy press_resource_files_public on public.press_resource_files
  for select to anon, authenticated
  using (exists (select 1 from public.content_items ci where ci.id = content_item_id
    and ci.status = 'published' and ci.archived_at is null and not ci.is_demo and ci.published_at <= now()));
drop policy if exists press_resource_files_admin_read on public.press_resource_files;
create policy press_resource_files_admin_read on public.press_resource_files
  for select to authenticated using (public.is_admin());
drop policy if exists press_resource_files_write on public.press_resource_files;
create policy press_resource_files_write on public.press_resource_files
  for all to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and exists (
    select 1 from public.content_items ci where ci.id = content_item_id and ci.status in ('draft','in_review'))))
  with check (public.is_super_admin() or (public.has_role('content_admin') and exists (
    select 1 from public.content_items ci where ci.id = content_item_id and ci.status in ('draft','in_review'))));

drop policy if exists publication_media_presentation_public on public.publication_media_presentation;
create policy publication_media_presentation_public on public.publication_media_presentation
  for select to anon, authenticated
  using (status = 'published' and exists (
    select 1 from public.publications p where p.id = publication_id
      and p.status = 'published' and p.archived_at is null and not p.is_demo));
drop policy if exists publication_media_presentation_admin_read on public.publication_media_presentation;
create policy publication_media_presentation_admin_read on public.publication_media_presentation
  for select to authenticated using (public.is_admin());
drop policy if exists publication_media_presentation_insert on public.publication_media_presentation;
create policy publication_media_presentation_insert on public.publication_media_presentation
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists publication_media_presentation_update on public.publication_media_presentation;
create policy publication_media_presentation_update on public.publication_media_presentation
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));

drop policy if exists approval_scopes_read on public.approval_scopes;
create policy approval_scopes_read on public.approval_scopes
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists approval_scopes_super_write on public.approval_scopes;
create policy approval_scopes_super_write on public.approval_scopes
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists approval_matrix_admin_read on public.approval_matrix;
create policy approval_matrix_admin_read on public.approval_matrix
  for select to authenticated using (public.is_admin());
drop policy if exists approval_matrix_super_write on public.approval_matrix;
create policy approval_matrix_super_write on public.approval_matrix
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists publish_approvals_read on public.publish_approvals;
create policy publish_approvals_read on public.publish_approvals
  for select to authenticated using (requested_by = auth.uid() or public.is_admin());

drop policy if exists newsletter_super_read on public.newsletter_subscribers;
create policy newsletter_super_read on public.newsletter_subscribers
  for select to authenticated using (public.is_super_admin());
drop policy if exists content_views_admin_read on public.content_views;
create policy content_views_admin_read on public.content_views
  for select to authenticated using (public.is_admin());

create or replace function public.increment_content_view(p_content_item_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.content_items ci
    where ci.id = p_content_item_id and ci.status = 'published'
      and ci.archived_at is null and not ci.is_demo
  ) then
    return;
  end if;
  insert into public.content_views (content_item_id, day, views)
  values (p_content_item_id, current_date, 1)
  on conflict (content_item_id, day)
  do update set views = public.content_views.views + 1;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.content_categories, public.authors, public.content_items,
  public.content_item_authors, public.content_relations, public.media_coverage_items,
  public.event_items, public.press_resource_files, public.publication_media_presentation,
  public.approval_scopes, public.approval_matrix, public.newsletter_subscribers,
  public.content_views from anon, authenticated;

grant select on public.content_categories, public.authors, public.content_items,
  public.content_item_authors, public.content_relations, public.media_coverage_items,
  public.event_items, public.press_resource_files, public.publication_media_presentation
  to anon, authenticated;
grant select, insert, update on public.content_categories, public.authors,
  public.content_items, public.content_item_authors, public.content_relations,
  public.media_coverage_items, public.event_items, public.press_resource_files,
  public.publication_media_presentation to authenticated;
grant delete on public.content_item_authors, public.content_relations,
  public.media_coverage_items, public.event_items, public.press_resource_files
  to authenticated;
grant select, insert, update, delete on public.approval_scopes, public.approval_matrix
  to authenticated;
grant select on public.newsletter_subscribers, public.content_views to authenticated;
grant all on public.content_categories, public.authors, public.content_items,
  public.content_item_authors, public.content_relations, public.media_coverage_items,
  public.event_items, public.press_resource_files, public.publication_media_presentation,
  public.approval_scopes, public.approval_matrix, public.newsletter_subscribers,
  public.content_views to service_role;

grant select on public.v_media_content, public.v_media_publications, public.v_media_events,
  public.v_media_coverage, public.v_media_press_resources, public.v_media_relations
  to anon, authenticated;
grant execute on function public.search_media(text,text,text,uuid,uuid,uuid,uuid,uuid,int,text)
  to anon, authenticated;
grant execute on function public.media_relation_target_published(public.relation_target, uuid)
  to authenticated;
grant execute on function public.increment_content_view(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Scheduled jobs
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    execute 'create extension if not exists pg_cron with schema extensions';
    execute $cron$
      select cron.schedule('publish_scheduled_media', '*/5 * * * *', 'select public.publish_scheduled_media()')
    $cron$;
    execute $cron$
      select cron.schedule('flip_media_event_status', '*/10 * * * *', 'select public.flip_media_event_status()')
    $cron$;
    execute $cron$
      select cron.schedule('purge_newsletter_subscribers', '30 3 * * *', 'select public.purge_newsletter_subscribers()')
    $cron$;
  end if;
exception when others then
  raise notice 'pg_cron media schedules skipped: %', sqlerrm;
end;
$$;
