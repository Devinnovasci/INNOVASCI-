-- PAGE 12 — Contact. Routing engine, inquiry lifecycle and ConMS.
-- No email address, phone number, office or routing destination is seeded.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'inquiry_status'
  ) then
    create type public.inquiry_status as enum ('new','assigned','in_progress','waiting_for_response','resolved','closed','spam');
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
      and t.typname = 'inquiry_priority'
  ) then
    create type public.inquiry_priority as enum ('low','normal','high','urgent');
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
      and t.typname = 'form_variant'
  ) then
    create type public.form_variant as enum ('general','research','technology','business','media','redirect');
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
      and t.typname = 'inquiry_event_kind'
  ) then
    create type public.inquiry_event_kind as enum ('status_change','assignment','response','note','attachment_access');
  end if;
end;
$$;

create table if not exists public.contact_departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  status public.content_status not null default 'draft'
);

alter table public.contact_routes add column if not exists department_id uuid references public.contact_departments(id) on delete set null;

create table if not exists public.contact_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  form_variant public.form_variant not null default 'general',
  redirect_href text check (redirect_href is null or redirect_href ~ '^/'),
  route_id uuid references public.contact_routes(id) on delete set null,
  department_id uuid references public.contact_departments(id) on delete set null,
  priority public.inquiry_priority not null default 'normal',
  auto_response_template_id uuid,
  required_function_key text,
  show_as_card boolean not null default true,
  active boolean not null default true,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  check (form_variant <> 'redirect' or redirect_href is not null)
);

create table if not exists public.contact_route_overrides (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.contact_categories(id) on delete cascade,
  platform_id uuid references public.platforms(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete cascade,
  route_id uuid not null references public.contact_routes(id) on delete restrict,
  check ((platform_id is null) <> (branch_id is null)),
  unique (category_id, platform_id, branch_id)
);

create table if not exists public.auto_response_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subject text not null,
  body text not null,
  enabled boolean not null default true,
  status public.content_status not null default 'draft'
);
alter table public.contact_categories drop constraint if exists contact_categories_auto_response_fk;
alter table public.contact_categories add constraint contact_categories_auto_response_fk
  foreign key (auto_response_template_id) references public.auto_response_templates(id) on delete set null;

create table if not exists public.contact_form_fields (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.contact_categories(id) on delete cascade,
  field_key text not null check (field_key in ('full_name','organization','email','phone','country','inquiry_type','subject','message','attachment','related_platform','related_branch','request_type','deadline','media_organization')),
  label text not null,
  required boolean not null default false,
  enabled boolean not null default true,
  position int not null default 0,
  unique (category_id, field_key)
);

create table if not exists public.office_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  email text,
  phone text,
  business_hours text,
  map_url text check (map_url is null or map_url ~ '^https://'),
  display_order int not null default 0,
  status public.content_status not null default 'draft'
);

create table if not exists public.contact_faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  category_id uuid references public.contact_categories(id) on delete set null,
  display_order int not null default 0,
  status public.content_status not null default 'draft'
);

create sequence if not exists public.inquiry_ref_seq;
create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('INQ-'||extract(year from now())::int||'-'||lpad(nextval('public.inquiry_ref_seq')::text,6,'0')),
  category_id uuid not null references public.contact_categories(id),
  route_id uuid references public.contact_routes(id),
  name text not null,
  organization text,
  email text not null,
  phone text,
  country text,
  subject text not null,
  message text not null check (length(message) <= 5000),
  extra jsonb not null default '{}',
  related_platform_id uuid references public.platforms(id) on delete set null,
  related_branch_id uuid references public.branches(id) on delete set null,
  status public.inquiry_status not null default 'new',
  priority public.inquiry_priority not null default 'normal',
  assigned_to uuid references public.profiles(id),
  ip_hash text,
  consent_notice_version text not null,
  first_responded_at timestamptz,
  resolved_at timestamptz,
  retention_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  anonymized_at timestamptz
);
create index if not exists contact_inquiries_q on public.contact_inquiries(status, category_id, created_at desc);

create table if not exists public.contact_attachments (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.contact_inquiries(id) on delete cascade,
  storage_path text not null,
  mime text not null check (mime in ('application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/png','image/jpeg')),
  size_bytes int not null check (size_bytes <= 10485760),
  scan_status public.scan_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.contact_inquiry_events (
  id bigint generated always as identity primary key,
  inquiry_id uuid not null references public.contact_inquiries(id) on delete cascade,
  kind public.inquiry_event_kind not null,
  body text,
  from_value text,
  to_value text,
  actor uuid references public.profiles(id),
  at timestamptz not null default now(),
  internal boolean not null default true
);

create table if not exists public.function_grants (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  function_key text not null,
  granted_by uuid references public.profiles(id),
  granted_at timestamptz not null default now(),
  primary key (profile_id, function_key)
);

create or replace function public.has_fn(p_key text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.function_grants g where g.profile_id = auth.uid() and g.function_key = p_key);
$$;

create or replace function public.resolve_route(p_category uuid, p_platform uuid default null, p_branch uuid default null)
returns uuid language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select o.route_id from public.contact_route_overrides o
      where o.category_id = p_category and o.platform_id is not null and o.platform_id = p_platform limit 1),
    (select o.route_id from public.contact_route_overrides o
      where o.category_id = p_category and o.branch_id is not null and o.branch_id = p_branch limit 1),
    (select c.route_id from public.contact_categories c where c.id = p_category),
    (select r.id from public.contact_routes r where r.is_default and r.is_active and r.status = 'published' limit 1)
  );
$$;

create or replace function public.contact_inquiry_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.is_privileged() or current_setting('innovasci.contact_transition', true) = 'on' then
    return new;
  end if;
  if new.status is distinct from old.status or new.assigned_to is distinct from old.assigned_to then
    raise exception 'Inquiry status and assignment must use the ConMS functions' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.set_inquiry_status(p_id uuid, p_to public.inquiry_status, p_note text)
returns public.inquiry_status language plpgsql security definer set search_path = '' as $$
declare v_from public.inquiry_status;
begin
  select status into v_from from public.contact_inquiries where id = p_id for update;
  if v_from is null then raise exception 'Inquiry not found' using errcode = 'P0002'; end if;
  if not (public.is_super_admin() or public.has_role('content_admin')) then raise exception 'Not authorized' using errcode = '42501'; end if;
  perform set_config('innovasci.contact_transition', 'on', true);
  update public.contact_inquiries set status = p_to, updated_by = auth.uid(), updated_at = now(),
    resolved_at = case when p_to in ('resolved','closed') then now() else resolved_at end,
    retention_until = case when p_to in ('resolved','closed') then current_date + 730 else retention_until end
  where id = p_id;
  perform set_config('innovasci.contact_transition', 'off', true);
  insert into public.contact_inquiry_events (inquiry_id, kind, body, from_value, to_value, actor)
  values (p_id, 'status_change', p_note, v_from::text, p_to::text, auth.uid());
  insert into public.audit_log (actor, actor_role, action, table_name, row_id, diff)
  values (auth.uid(), public.current_app_role()::text, 'inquiry_status', 'contact_inquiries', p_id::text, jsonb_build_object('from', v_from, 'to', p_to));
  return p_to;
end;
$$;

create or replace function public.assign_inquiry(p_id uuid, p_to uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_category uuid; v_required text;
begin
  select category_id into v_category from public.contact_inquiries where id = p_id for update;
  if v_category is null then raise exception 'Inquiry not found' using errcode = 'P0002'; end if;
  select required_function_key into v_required from public.contact_categories where id = v_category;
  if v_required is not null and not public.has_fn(v_required) then raise exception 'A required function grant is missing' using errcode = '42501'; end if;
  if not (public.is_super_admin() or public.has_role('content_admin')) then raise exception 'Not authorized' using errcode = '42501'; end if;
  perform set_config('innovasci.contact_transition', 'on', true);
  update public.contact_inquiries set assigned_to = p_to, status = 'assigned', updated_by = auth.uid(), updated_at = now() where id = p_id;
  perform set_config('innovasci.contact_transition', 'off', true);
  insert into public.contact_inquiry_events (inquiry_id, kind, to_value, actor) values (p_id, 'assignment', p_to::text, auth.uid());
  insert into public.audit_log (actor, actor_role, action, table_name, row_id, diff)
  values (auth.uid(), public.current_app_role()::text, 'inquiry_assignment', 'contact_inquiries', p_id::text, jsonb_build_object('assigned_to', p_to));
  return p_to;
end;
$$;

create or replace function public.contact_response_timestamps()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.kind = 'response' and new.inquiry_id is not null then
    update public.contact_inquiries set first_responded_at = coalesce(first_responded_at, now()) where id = new.inquiry_id;
  end if;
  return new;
end;
$$;

create or replace function public.guard_contact_route_destination()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.is_privileged() then return new; end if;
  if old.status = 'published' and (new.destination_email is distinct from old.destination_email or new.cc_emails is distinct from old.cc_emails) then
    if not public.is_super_admin() then raise exception 'Only a Super Admin can change a published route' using errcode = '42501'; end if;
    perform public.assert_publish_approved('contact_route', new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists contact_categories_audit on public.contact_categories;
create trigger contact_categories_audit after insert or update or delete on public.contact_categories for each row execute function public.audit_row();
drop trigger if exists contact_routes_audit_ext on public.contact_routes;
create trigger contact_routes_audit_ext after insert or update or delete on public.contact_routes for each row execute function public.audit_row();
drop trigger if exists contact_routes_destination_guard on public.contact_routes;
create trigger contact_routes_destination_guard before update on public.contact_routes for each row execute function public.guard_contact_route_destination();
drop trigger if exists contact_inquiries_updated_at on public.contact_inquiries;
create trigger contact_inquiries_updated_at before update on public.contact_inquiries for each row execute function public.set_updated_at();
drop trigger if exists contact_inquiries_guard on public.contact_inquiries;
create trigger contact_inquiries_guard before update on public.contact_inquiries for each row execute function public.contact_inquiry_guard();
drop trigger if exists contact_inquiries_audit on public.contact_inquiries;
create trigger contact_inquiries_audit after insert or update or delete on public.contact_inquiries for each row execute function public.audit_row();
drop trigger if exists contact_events_response on public.contact_inquiry_events;
create trigger contact_events_response after insert on public.contact_inquiry_events for each row execute function public.contact_response_timestamps();

create or replace view public.v_contact_categories as
select id, slug, name, description, form_variant, redirect_href, priority, show_as_card, active, display_order
from public.contact_categories
where status = 'published' and active;

create or replace view public.v_contact_route_labels as
select route_key, label from public.contact_routes where label_public and status = 'published' and is_active;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.contact_departments enable row level security;
alter table public.contact_categories enable row level security;
alter table public.contact_route_overrides enable row level security;
alter table public.auto_response_templates enable row level security;
alter table public.contact_form_fields enable row level security;
alter table public.office_locations enable row level security;
alter table public.contact_faqs enable row level security;
alter table public.contact_inquiries enable row level security;
alter table public.contact_attachments enable row level security;
alter table public.contact_inquiry_events enable row level security;
alter table public.function_grants enable row level security;

drop policy if exists contact_departments_admin on public.contact_departments;
create policy contact_departments_admin on public.contact_departments for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists contact_categories_admin on public.contact_categories;
create policy contact_categories_admin on public.contact_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists contact_overrides_admin on public.contact_route_overrides;
create policy contact_overrides_admin on public.contact_route_overrides for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists auto_responses_admin on public.auto_response_templates;
create policy auto_responses_admin on public.auto_response_templates for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists contact_fields_public on public.contact_form_fields;
create policy contact_fields_public on public.contact_form_fields for select to anon, authenticated using (enabled and exists (select 1 from public.contact_categories c where c.id = category_id and c.status = 'published' and c.active));
drop policy if exists contact_fields_admin on public.contact_form_fields;
create policy contact_fields_admin on public.contact_form_fields for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists offices_public on public.office_locations;
create policy offices_public on public.office_locations for select to anon, authenticated using (status = 'published');
drop policy if exists offices_admin on public.office_locations;
create policy offices_admin on public.office_locations for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists faqs_public on public.contact_faqs;
create policy faqs_public on public.contact_faqs for select to anon, authenticated using (status = 'published');
drop policy if exists faqs_admin on public.contact_faqs;
create policy faqs_admin on public.contact_faqs for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists inquiries_staff on public.contact_inquiries;
create policy inquiries_staff on public.contact_inquiries for select to authenticated
  using ((public.is_super_admin() or public.has_role('content_admin')) and (
    (select c.required_function_key from public.contact_categories c where c.id = category_id) is null
    or public.has_fn((select c.required_function_key from public.contact_categories c where c.id = category_id))
  ));
drop policy if exists inquiries_staff_update on public.contact_inquiries;
create policy inquiries_staff_update on public.contact_inquiries for update to authenticated
  using ((public.is_super_admin() or public.has_role('content_admin')) and (
    (select c.required_function_key from public.contact_categories c where c.id = category_id) is null
    or public.has_fn((select c.required_function_key from public.contact_categories c where c.id = category_id))
  ))
  with check ((public.is_super_admin() or public.has_role('content_admin')) and (
    (select c.required_function_key from public.contact_categories c where c.id = category_id) is null
    or public.has_fn((select c.required_function_key from public.contact_categories c where c.id = category_id))
  ));
drop policy if exists attachments_staff on public.contact_attachments;
create policy attachments_staff on public.contact_attachments for select to authenticated using (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists events_staff on public.contact_inquiry_events;
create policy events_staff on public.contact_inquiry_events for select to authenticated using (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists events_staff_insert on public.contact_inquiry_events;
create policy events_staff_insert on public.contact_inquiry_events for insert to authenticated with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists function_grants_super on public.function_grants;
create policy function_grants_super on public.function_grants for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

grant select on public.v_contact_categories, public.v_contact_route_labels to anon, authenticated;
grant select on public.contact_form_fields, public.office_locations, public.contact_faqs to anon, authenticated;
grant select, insert, update on public.contact_departments, public.contact_categories, public.contact_route_overrides,
  public.auto_response_templates, public.contact_form_fields, public.office_locations, public.contact_faqs to authenticated;
grant select, update on public.contact_inquiries to authenticated;
grant select, insert on public.contact_inquiry_events to authenticated;
grant select on public.contact_attachments to authenticated;
grant select, insert, update on public.function_grants to authenticated;
grant execute on function public.resolve_route(uuid, uuid, uuid) to anon, authenticated;
grant execute on function public.has_fn(text) to authenticated;
grant execute on function public.set_inquiry_status(uuid, public.inquiry_status, text) to authenticated;
grant execute on function public.assign_inquiry(uuid, uuid) to authenticated;

revoke select on public.contact_routes from anon;
revoke update, delete on public.contact_inquiry_events from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Structural seeds: taxonomy and field configuration only.
-- ---------------------------------------------------------------------------

insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('contact', '/contact', 'Contact', 'published', true, now())
on conflict (slug) do nothing;

insert into public.page_sections (page_id, type, position, data, status)
select p.id, v.type, v.position, v.data, 'published'
from public.pages p
cross join (values
  ('hero', 1, jsonb_build_object('heading', 'Contact InnovaSci', 'body', 'Connect with InnovaSci AI Labs.', 'primary_cta_label', 'Send an Inquiry', 'primary_cta_href', '#form', 'secondary_cta_label', 'Explore Partnerships', 'secondary_cta_href', '/collaborations')),
  ('contact_options', 2, jsonb_build_object('heading', 'CONTACT OPTIONS')),
  ('general_inquiry', 3, jsonb_build_object('heading', 'GENERAL INQUIRY')),
  ('research_collaboration', 4, jsonb_build_object('heading', 'RESEARCH & SCIENTIFIC COLLABORATION', 'body', 'Scientific collaboration, joint research, academic collaboration, data and laboratory collaboration.', 'cta_label', 'Discuss Research Collaboration')),
  ('technology_platforms', 5, jsonb_build_object('heading', 'TECHNOLOGY & PLATFORMS', 'body', 'Routing only. Choose the relevant platform.')),
  ('business_commercialization', 6, jsonb_build_object('heading', 'BUSINESS & COMMERCIALIZATION')),
  ('partnerships', 7, jsonb_build_object('heading', 'PARTNERSHIPS', 'cta_label', 'Propose a Partnership', 'cta_href', '/collaborations/partner-with-us')),
  ('media_press', 8, jsonb_build_object('heading', 'MEDIA & PRESS')),
  ('careers', 9, jsonb_build_object('heading', 'CAREERS', 'cta_label', 'View Careers', 'cta_href', '/careers')),
  ('locations', 10, jsonb_build_object('heading', 'OUR LOCATIONS')),
  ('faq', 11, jsonb_build_object('heading', 'FAQ')),
  ('final_cta', 12, jsonb_build_object('heading', 'CONTACT INNOVASCI'))
) as v(type, position, data)
where p.slug = 'contact'
  and not exists (select 1 from public.page_sections s where s.page_id = p.id and s.type = v.type and s.archived_at is null);

insert into public.seo_meta (content_type, content_id, title, description, canonical_path)
select 'pages', p.id, 'Contact', 'Contact InnovaSci AI Labs.', '/contact'
from public.pages p where p.slug = 'contact'
on conflict (content_type, content_id) do nothing;

insert into public.contact_routes (route_key, label, display_order, status)
values
  ('general', 'General', 1, 'published'),
  ('research_iird', 'Research & Development', 2, 'published'),
  ('technology', 'Technology & Platforms', 3, 'published'),
  ('business', 'Business & Commercialization', 4, 'published'),
  ('media', 'Media & Press', 5, 'published'),
  ('partnerships', 'Partnerships', 6, 'published'),
  ('recruitment', 'Recruitment', 7, 'published'),
  ('investor_relations', 'Investor Relations', 8, 'published'),
  ('pharmaceuticals', 'Pharmaceuticals', 9, 'published'),
  ('agri_fs', 'Smart Agriculture & Food Safety', 10, 'published'),
  ('model_gateway', 'ModelGateway', 11, 'published'),
  ('iaist', 'AI & Scientific Technologies', 12, 'published')
on conflict (route_key) do update set label = excluded.label, status = excluded.status;

insert into public.contact_categories
  (slug, name, description, form_variant, redirect_href, route_id, priority, required_function_key, show_as_card, active, display_order, status)
select v.slug, v.name, v.description, v.variant::public.form_variant,
  case when v.slug = 'partnership' then '/collaborations/partner-with-us' when v.slug = 'careers' then '/careers' end,
  (select r.id from public.contact_routes r where r.route_key = v.route_key),
  v.priority::public.inquiry_priority, v.required_fn, true, true, v.ord, 'published'
from (values
  ('general','General Inquiry','General questions and routing.','general','general','normal',null,1),
  ('research-collaboration','Research & Scientific Collaboration','Joint research, academic and laboratory collaboration.','research','research_iird','normal',null,2),
  ('technology-platform','Technology / Platform API','Technology, API and model inquiries.','technology','model_gateway','normal',null,3),
  ('advanced-materials','Advanced Materials','Advanced-materials products and technology.','business','iaist','normal',null,4),
  ('business-development','Business Development','Business and commercial development.','business','business','normal',null,5),
  ('commercialization','Commercialization','Product and technology commercialization.','business','business','normal',null,6),
  ('partnership','Partnership','Partnership proposals are handled by the partnerships team.','redirect','partnerships','normal',null,7),
  ('media-press','Media & Press','Media requests and press resources.','media','media','normal',null,8),
  ('careers','Careers','Employment and research opportunities are handled by Careers.','redirect','recruitment','normal',null,9),
  ('pharmaceutical','Pharmaceutical','Pharmaceutical inquiries, including safety reports.','general','pharmaceuticals','high','drug_safety',10),
  ('agriculture','Agriculture','Agriculture and food-safety inquiries.','general','agri_fs','normal',null,11),
  ('other','Other','Any other inquiry.','general','general','normal',null,12)
) as v(slug,name,description,variant,route_key,priority,required_fn,ord)
on conflict (slug) do nothing;

update public.contact_categories set redirect_href = '/collaborations/partner-with-us' where slug = 'partnership' and redirect_href is null;
update public.contact_categories set redirect_href = '/careers' where slug = 'careers' and redirect_href is null;

insert into public.contact_form_fields (category_id, field_key, label, required, enabled, position)
select c.id, v.field_key, v.label, v.required, true, v.position
from public.contact_categories c
join (values
  ('general','full_name','Full name',true,1),('general','organization','Organization',false,2),('general','email','Email',true,3),('general','phone','Phone',false,4),('general','country','Country',false,5),('general','inquiry_type','Inquiry type',true,6),('general','subject','Subject',true,7),('general','message','Message',true,8),('general','attachment','Attachment',false,9),
  ('research-collaboration','full_name','Full name',true,1),('research-collaboration','organization','Organization',false,2),('research-collaboration','email','Email',true,3),('research-collaboration','subject','Subject',true,4),('research-collaboration','message','Message',true,5),('research-collaboration','attachment','Attachment',false,6),
  ('technology-platform','full_name','Full name',true,1),('technology-platform','organization','Organization',false,2),('technology-platform','email','Email',true,3),('technology-platform','related_platform','Platform',false,4),('technology-platform','subject','Subject',true,5),('technology-platform','message','Message',true,6),
  ('media-press','full_name','Full name',true,1),('media-press','media_organization','Media organization',true,2),('media-press','email','Email',true,3),('media-press','request_type','Request type',true,4),('media-press','deadline','Deadline',false,5),('media-press','message','Message',true,6),('media-press','attachment','Attachment',false,7),
  ('pharmaceutical','full_name','Full name',true,1),('pharmaceutical','organization','Organization',false,2),('pharmaceutical','email','Email',true,3),('pharmaceutical','subject','Subject',true,4),('pharmaceutical','message','Message',true,5),('pharmaceutical','attachment','Attachment',false,6)
) as v(slug, field_key, label, required, position) on v.slug = c.slug
on conflict (category_id, field_key) do nothing;

insert into public.contact_route_overrides (category_id, platform_id, route_id)
select c.id, p.id, r.id
from public.contact_categories c
join public.contact_routes r on r.route_key = 'model_gateway'
join public.platforms p on p.slug = 'modelgateway'
where c.slug = 'technology-platform'
on conflict do nothing;

insert into public.contact_route_overrides (category_id, branch_id, route_id)
select c.id, b.id, r.id
from public.contact_categories c
join public.contact_routes r on r.route_key = 'iaist'
join public.branches b on b.slug = 'innova-sci-ai-scientific-technologies'
where c.slug in ('technology-platform','advanced-materials')
on conflict do nothing;
