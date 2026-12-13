-- Restricted categories must stay unreadable and unchangeable without the
-- function grant, even for a Super Admin. assign_inquiry already checks this;
-- set_inquiry_status ran as definer and bypassed the row policy.
create or replace function public.set_inquiry_status(p_id uuid, p_to public.inquiry_status, p_note text)
returns public.inquiry_status language plpgsql security definer set search_path = '' as $$
declare v_from public.inquiry_status; v_required text;
begin
  select i.status, c.required_function_key into v_from, v_required
  from public.contact_inquiries i join public.contact_categories c on c.id = i.category_id
  where i.id = p_id for update of i;
  if v_from is null then raise exception 'Inquiry not found' using errcode = 'P0002'; end if;
  if v_required is not null and not public.has_fn(v_required) then
    raise exception 'A required function grant is missing' using errcode = '42501';
  end if;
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
