-- PAGE_01 — HOME. Home owns only navigation, footer, teaser configuration and
-- pointers. Scientific, organizational and publication facts stay in the
-- owning page tables and are read through their public views/RPCs.

alter table public.pages drop constraint if exists pages_route_check;
alter table public.pages drop constraint if exists pages_route_check;
alter table public.pages add constraint pages_route_check
  check (route = '/' or route ~ '^/[a-z0-9/-]*[a-z0-9]$');

create table if not exists public.nav_items (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  route text not null unique,
  position int not null,
  is_visible boolean not null default true,
  menu_source text not null default 'none'
    check (menu_source in ('none','about','platforms','pipelines','branches')),
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create index if not exists nav_items_position_idx on public.nav_items(position);

create table if not exists public.footer_groups (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  position int not null,
  is_visible boolean not null default true,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.footer_links (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.footer_groups(id) on delete cascade,
  label text not null,
  route text,
  ref_table text check (ref_table in ('platforms','branches','pipelines')),
  ref_id uuid,
  position int not null,
  is_visible boolean not null default true,
  check (route is not null or ref_id is not null)
);
create index if not exists footer_links_group_idx on public.footer_links(group_id, position);

create table if not exists public.home_teasers (
  id uuid primary key default gen_random_uuid(),
  section_type text not null unique,
  headline text,
  subheadline text,
  cta_label text,
  cta_route text,
  item_limit int not null default 3 check (item_limit between 1 and 6),
  selection_mode text not null default 'latest'
    check (selection_mode in ('latest','featured','manual')),
  status public.content_status not null default 'draft',
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.home_featured_items (
  id uuid primary key default gen_random_uuid(),
  teaser_id uuid not null references public.home_teasers(id) on delete cascade,
  content_type text not null
    check (content_type in
      ('research_project','publication','benchmark','media_item','collaboration','program')),
  content_id uuid not null,
  position int not null,
  unique (teaser_id, content_type, content_id)
);
create index if not exists home_featured_items_teaser_idx on public.home_featured_items(teaser_id, position);

create table if not exists public.home_metric_sources (
  key text primary key,
  rpc_name text not null,
  is_enabled boolean not null default true
);

create or replace function public.nav_items_lock()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may change Home navigation'
      using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then
    raise exception 'Home navigation is locked and cannot be deleted'
      using errcode = '42501';
  end if;
  if new.key is distinct from old.key
     or new.label is distinct from old.label
     or new.route is distinct from old.route
     or new.position is distinct from old.position then
    raise exception 'Home navigation keys, labels, routes and positions are locked'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.home_featured_items_check()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  published boolean := false;
begin
  case new.content_type
    when 'research_project' then
      select exists (
        select 1 from public.research_projects
        where id = new.content_id and status = 'published' and archived_at is null
      ) into published;
    when 'publication' then
      select exists (
        select 1 from public.publications
        where id = new.content_id and status = 'published' and archived_at is null
      ) into published;
    when 'benchmark' then
      select exists (
        select 1 from public.benchmarks
        where id = new.content_id and status = 'published'
          and content_status = 'published' and archived_at is null
      ) into published;
    when 'media_item' then
      select exists (
        select 1 from public.content_items
        where id = new.content_id and status = 'published' and archived_at is null
      ) into published;
    when 'collaboration' then
      select exists (
        select 1 from public.collaborations
        where id = new.content_id and status = 'published' and archived_at is null
      ) into published;
    when 'program' then
      select exists (
        select 1 from public.programs
        where id = new.content_id and status = 'published' and archived_at is null
      ) into published;
  end case;

  if not published then
    raise exception 'Home featured items must point to published content'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

alter table public.nav_items enable row level security;
alter table public.footer_groups enable row level security;
alter table public.footer_links enable row level security;
alter table public.home_teasers enable row level security;
alter table public.home_featured_items enable row level security;
alter table public.home_metric_sources enable row level security;

drop policy if exists nav_public_read on public.nav_items;
create policy nav_public_read on public.nav_items
  for select to anon, authenticated
  using (status = 'published' and is_visible);
drop policy if exists nav_admin_read on public.nav_items;
create policy nav_admin_read on public.nav_items
  for select to authenticated
  using (public.is_admin());
drop policy if exists nav_super_write on public.nav_items;
create policy nav_super_write on public.nav_items
  for update to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists footer_groups_public_read on public.footer_groups;
create policy footer_groups_public_read on public.footer_groups
  for select to anon, authenticated
  using (status = 'published' and is_visible);
drop policy if exists footer_groups_admin_read on public.footer_groups;
create policy footer_groups_admin_read on public.footer_groups
  for select to authenticated
  using (public.is_admin());
drop policy if exists footer_groups_content_write on public.footer_groups;
create policy footer_groups_content_write on public.footer_groups
  for all to authenticated
  using (
    public.is_super_admin()
    or (public.has_role('content_admin') and status in ('draft','in_review'))
  )
  with check (
    public.is_super_admin()
    or (public.has_role('content_admin') and status in ('draft','in_review'))
  );

drop policy if exists footer_links_public_read on public.footer_links;
create policy footer_links_public_read on public.footer_links
  for select to anon, authenticated
  using (
    is_visible
    and exists (
      select 1 from public.footer_groups g
      where g.id = group_id and g.status = 'published' and g.is_visible
    )
  );
drop policy if exists footer_links_admin_read on public.footer_links;
create policy footer_links_admin_read on public.footer_links
  for select to authenticated
  using (public.is_admin());
drop policy if exists footer_links_content_write on public.footer_links;
create policy footer_links_content_write on public.footer_links
  for all to authenticated
  using (
    public.is_super_admin()
    or (
      public.has_role('content_admin')
      and exists (
        select 1 from public.footer_groups g
        where g.id = group_id and g.status in ('draft','in_review')
      )
    )
  )
  with check (
    public.is_super_admin()
    or (
      public.has_role('content_admin')
      and exists (
        select 1 from public.footer_groups g
        where g.id = group_id and g.status in ('draft','in_review')
      )
    )
  );

drop policy if exists teasers_public_read on public.home_teasers;
create policy teasers_public_read on public.home_teasers
  for select to anon, authenticated
  using (status = 'published');
drop policy if exists teasers_admin_read on public.home_teasers;
create policy teasers_admin_read on public.home_teasers
  for select to authenticated
  using (public.is_admin());
drop policy if exists teasers_content_write on public.home_teasers;
create policy teasers_content_write on public.home_teasers
  for all to authenticated
  using (
    public.is_super_admin()
    or (public.has_role('content_admin') and status in ('draft','in_review'))
  )
  with check (
    public.is_super_admin()
    or (public.has_role('content_admin') and status in ('draft','in_review'))
  );

drop policy if exists home_featured_public_read on public.home_featured_items;
create policy home_featured_public_read on public.home_featured_items
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.home_teasers t
      where t.id = teaser_id and t.status = 'published'
    )
  );
drop policy if exists home_featured_admin_read on public.home_featured_items;
create policy home_featured_admin_read on public.home_featured_items
  for select to authenticated
  using (public.is_admin());
drop policy if exists home_featured_content_write on public.home_featured_items;
create policy home_featured_content_write on public.home_featured_items
  for all to authenticated
  using (
    public.is_super_admin()
    or (
      public.has_role('content_admin')
      and exists (
        select 1 from public.home_teasers t
        where t.id = teaser_id and t.status in ('draft','in_review')
      )
    )
  )
  with check (
    public.is_super_admin()
    or (
      public.has_role('content_admin')
      and exists (
        select 1 from public.home_teasers t
        where t.id = teaser_id and t.status in ('draft','in_review')
      )
    )
  );

drop policy if exists home_metric_sources_super_read on public.home_metric_sources;
create policy home_metric_sources_super_read on public.home_metric_sources
  for select to authenticated
  using (public.is_super_admin());
drop policy if exists home_metric_sources_super_write on public.home_metric_sources;
create policy home_metric_sources_super_write on public.home_metric_sources
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists seo_meta_published_page_read on public.seo_meta;
create policy seo_meta_published_page_read on public.seo_meta
  for select to anon, authenticated
  using (
    content_type = 'pages'
    and exists (
      select 1 from public.pages p
      where p.id = content_id and p.status = 'published'
        and p.is_visible and p.archived_at is null
    )
  );

drop trigger if exists nav_items_updated_at on public.nav_items;
create trigger nav_items_updated_at before update on public.nav_items
  for each row execute function public.set_updated_at();
drop trigger if exists nav_items_audit on public.nav_items;
create trigger nav_items_audit after insert or update or delete on public.nav_items
  for each row execute function public.audit_row();
drop trigger if exists nav_items_revision on public.nav_items;
create trigger nav_items_revision after insert or update on public.nav_items
  for each row execute function public.snapshot_revision();
drop trigger if exists nav_items_lock on public.nav_items;
create trigger nav_items_lock before update or delete on public.nav_items
  for each row execute function public.nav_items_lock();

drop trigger if exists footer_groups_updated_at on public.footer_groups;
create trigger footer_groups_updated_at before update on public.footer_groups
  for each row execute function public.set_updated_at();
drop trigger if exists footer_groups_audit on public.footer_groups;
create trigger footer_groups_audit after insert or update or delete on public.footer_groups
  for each row execute function public.audit_row();
drop trigger if exists footer_groups_revision on public.footer_groups;
create trigger footer_groups_revision after insert or update on public.footer_groups
  for each row execute function public.snapshot_revision();
drop trigger if exists footer_groups_publish_guard on public.footer_groups;
create trigger footer_groups_publish_guard before insert or update on public.footer_groups
  for each row execute function public.guard_publish_transition();

drop trigger if exists footer_links_audit on public.footer_links;
create trigger footer_links_audit after insert or update or delete on public.footer_links
  for each row execute function public.audit_row();
drop trigger if exists footer_links_revision on public.footer_links;
create trigger footer_links_revision after insert or update on public.footer_links
  for each row execute function public.snapshot_revision();

drop trigger if exists home_teasers_updated_at on public.home_teasers;
create trigger home_teasers_updated_at before update on public.home_teasers
  for each row execute function public.set_updated_at();
drop trigger if exists home_teasers_audit on public.home_teasers;
create trigger home_teasers_audit after insert or update or delete on public.home_teasers
  for each row execute function public.audit_row();
drop trigger if exists home_teasers_revision on public.home_teasers;
create trigger home_teasers_revision after insert or update on public.home_teasers
  for each row execute function public.snapshot_revision();
drop trigger if exists home_teasers_publish_guard on public.home_teasers;
create trigger home_teasers_publish_guard before insert or update on public.home_teasers
  for each row execute function public.guard_publish_transition();

drop trigger if exists home_featured_items_check on public.home_featured_items;
create trigger home_featured_items_check before insert or update on public.home_featured_items
  for each row execute function public.home_featured_items_check();
drop trigger if exists home_featured_items_audit on public.home_featured_items;
create trigger home_featured_items_audit after insert or update or delete on public.home_featured_items
  for each row execute function public.audit_row();
drop trigger if exists home_featured_items_revision on public.home_featured_items;
create trigger home_featured_items_revision after insert or update on public.home_featured_items
  for each row execute function public.snapshot_revision();

create or replace function public.home_metric_sources_audit()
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
    v_row_id := coalesce(to_jsonb(old)->>'key', md5(to_jsonb(old)::text));
    v_diff := jsonb_build_object('old', to_jsonb(old));
  elsif tg_op = 'UPDATE' then
    v_row_id := coalesce(to_jsonb(new)->>'key', md5(to_jsonb(new)::text));
    v_diff := jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new));
  else
    v_row_id := coalesce(to_jsonb(new)->>'key', md5(to_jsonb(new)::text));
    v_diff := jsonb_build_object('new', to_jsonb(new));
  end if;

  insert into public.audit_log (actor, actor_role, action, table_name, row_id, diff)
  values (auth.uid(), public.current_app_role()::text, tg_op, tg_table_name, v_row_id, v_diff);

  return null;
end;
$$;

drop trigger if exists home_metric_sources_audit on public.home_metric_sources;
create trigger home_metric_sources_audit after insert or update or delete on public.home_metric_sources
  for each row execute function public.home_metric_sources_audit();

grant select on public.nav_items, public.footer_groups, public.footer_links,
  public.home_teasers, public.home_featured_items to anon, authenticated;
grant insert, update, delete on public.footer_groups, public.footer_links,
  public.home_teasers, public.home_featured_items to authenticated;
grant update on public.nav_items to authenticated;
grant select, insert, update, delete on public.home_metric_sources to authenticated;
grant all privileges on public.nav_items, public.footer_groups, public.footer_links,
  public.home_teasers, public.home_featured_items, public.home_metric_sources to service_role;

insert into public.nav_items (key, label, route, position, menu_source, status) values
  ('home', 'HOME', '/', 1, 'none', 'published'),
  ('about', 'ABOUT', '/about', 2, 'about', 'published'),
  ('platforms', 'PLATFORMS', '/platforms', 3, 'platforms', 'published'),
  ('pipelines', 'PIPELINES', '/pipelines', 4, 'pipelines', 'published'),
  ('branches', 'BRANCHES', '/branches', 5, 'branches', 'published'),
  ('research', 'RESEARCH', '/research', 6, 'none', 'published'),
  ('media', 'MEDIA & INSIGHTS', '/media-insights', 7, 'none', 'published'),
  ('investors', 'INVESTOR RELATIONS', '/investors', 8, 'none', 'published'),
  ('collaborations', 'COLLABORATIONS & PARTNERSHIPS', '/collaborations', 9, 'none', 'published'),
  ('careers', 'CAREERS', '/careers', 10, 'none', 'published'),
  ('benchmarks', 'BENCHMARKS', '/benchmarks', 11, 'none', 'published'),
  ('contact', 'CONTACT', '/contact', 12, 'none', 'published')
on conflict (key) do nothing;

insert into public.home_teasers (section_type, item_limit, selection_mode, status)
values
  ('hero', 3, 'latest', 'draft'),
  ('about_teaser', 3, 'latest', 'draft'),
  ('ecosystem', 6, 'latest', 'draft'),
  ('platforms_teaser', 6, 'latest', 'draft'),
  ('pipelines_teaser', 6, 'latest', 'draft'),
  ('branches_teaser', 3, 'latest', 'draft'),
  ('research_teaser', 3, 'latest', 'draft'),
  ('benchmarks_teaser', 3, 'featured', 'draft'),
  ('media_teaser', 3, 'latest', 'draft'),
  ('collaborations_teaser', 3, 'featured', 'draft'),
  ('investors_teaser', 1, 'latest', 'draft'),
  ('careers_teaser', 3, 'latest', 'draft'),
  ('contact_cta', 6, 'latest', 'draft')
on conflict (section_type) do nothing;

insert into public.home_metric_sources (key, rpc_name, is_enabled) values
  ('pipeline_summary', 'public_pipeline_summary', true),
  ('featured_benchmarks', 'public_featured_benchmarks', true),
  ('latest_media', 'public_latest_media', true),
  ('featured_collaborations', 'public_featured_collaborations', true),
  ('latest_announcement', 'public_latest_announcement', true),
  ('careers_counts', 'public_careers_counts', true)
on conflict (key) do nothing;

insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('home', '/', 'Home', 'published', true, now())
on conflict (slug) do nothing;

insert into public.page_sections (page_id, type, position, data, status)
select id, v.type, v.position, v.data, 'published'
from public.pages p
cross join (values
  ('hero', 1, '{"heading":"InnovaSci AI Labs","body":"Scientific platforms, pipelines and research programs, published only after approval.","primary_cta_label":"Explore Platforms","primary_cta_href":"/platforms","secondary_cta_label":"Explore Pipelines","secondary_cta_href":"/pipelines"}'::jsonb),
  ('about_teaser', 2, '{"heading":"ABOUT INNOVASCI","body":"The company, its science and the people building it."}'::jsonb),
  ('ecosystem', 3, '{"heading":"SCIENTIFIC ECOSYSTEM","body":"Education, research and development, technology and commercialization."}'::jsonb),
  ('platforms_teaser', 4, '{"heading":"PLATFORMS","body":"Published scientific, compute, laboratory and AI model platforms."}'::jsonb),
  ('pipelines_teaser', 5, '{"heading":"OUR PIPELINES","body":"Published programs and their current stage positions."}'::jsonb),
  ('branches_teaser', 6, '{"heading":"BRANCHES","body":"Internal sub-sites and external launches."}'::jsonb),
  ('research_teaser', 7, '{"heading":"RESEARCH","body":"Departments, projects and recent publications."}'::jsonb),
  ('benchmarks_teaser', 8, '{"heading":"BENCHMARKS","body":"Featured published benchmarks and the leaderboard."}'::jsonb),
  ('media_teaser', 9, '{"heading":"MEDIA & INSIGHTS","body":"Latest published news, insights and events."}'::jsonb),
  ('collaborations_teaser', 10, '{"heading":"COLLABORATIONS & PARTNERSHIPS","body":"Featured collaborations and published partners."}'::jsonb),
  ('investors_teaser', 11, '{"heading":"INVESTOR RELATIONS","body":"Approved announcements and investor resources."}'::jsonb),
  ('careers_teaser', 12, '{"heading":"CAREERS — Build the future of scientific intelligence with us.","body":"Open positions, research opportunities and early-career programs."}'::jsonb),
  ('contact_cta', 13, '{"heading":"CONTACT","body":"Route your inquiry to the right team."}'::jsonb)
) as v(type, position, data)
where p.slug = 'home'
on conflict (page_id, position) where archived_at is null do nothing;

insert into public.seo_meta (content_type, content_id, title, description, canonical_path)
select 'pages', id, 'InnovaSci AI Labs', 'Scientific platforms, pipelines and research programs.', '/'
from public.pages where slug = 'home'
on conflict (content_type, content_id) do nothing;
