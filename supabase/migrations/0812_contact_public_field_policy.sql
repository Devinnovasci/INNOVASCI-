-- The public field policy joined contact_categories directly. Anon has no
-- select grant on that table, so the policy itself raised permission denied.
create or replace function public.contact_category_is_public(p_category uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.contact_categories c
    where c.id = p_category and c.status = 'published' and c.active
  );
$$;
grant execute on function public.contact_category_is_public(uuid) to anon, authenticated;

drop policy contact_fields_public on public.contact_form_fields;
drop policy if exists contact_fields_public on public.contact_form_fields;
create policy contact_fields_public on public.contact_form_fields
  for select to anon, authenticated
  using (enabled and public.contact_category_is_public(category_id));
