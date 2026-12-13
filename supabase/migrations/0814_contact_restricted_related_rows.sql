-- Attachments and timeline events inherit the inquiry's restricted-category
-- grant. The lookup must run as definer: an inline subquery is itself filtered
-- by contact_inquiries RLS, so it would return null for a restricted inquiry and
-- incorrectly satisfy the "no function required" branch.
create or replace function public.inquiry_required_fn(p_inquiry uuid)
returns text language sql stable security definer set search_path = '' as $$
  select c.required_function_key
  from public.contact_inquiries i join public.contact_categories c on c.id = i.category_id
  where i.id = p_inquiry;
$$;
revoke all on function public.inquiry_required_fn(uuid) from public, anon;
grant execute on function public.inquiry_required_fn(uuid) to authenticated;

drop policy if exists attachments_staff on public.contact_attachments;
create policy attachments_staff on public.contact_attachments for select to authenticated
  using (
    (public.is_super_admin() or public.has_role('content_admin'))
    and (public.inquiry_required_fn(inquiry_id) is null or public.has_fn(public.inquiry_required_fn(inquiry_id)))
  );

drop policy if exists events_staff on public.contact_inquiry_events;
drop policy if exists events_staff on public.contact_inquiry_events;
create policy events_staff on public.contact_inquiry_events for select to authenticated
  using (
    (public.is_super_admin() or public.has_role('content_admin'))
    and (public.inquiry_required_fn(inquiry_id) is null or public.has_fn(public.inquiry_required_fn(inquiry_id)))
  );

drop policy if exists events_staff_insert on public.contact_inquiry_events;
create policy events_staff_insert on public.contact_inquiry_events for insert to authenticated
  with check (
    (public.is_super_admin() or public.has_role('content_admin'))
    and (public.inquiry_required_fn(inquiry_id) is null or public.has_fn(public.inquiry_required_fn(inquiry_id)))
  );
