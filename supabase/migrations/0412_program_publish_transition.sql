-- Require System Admin sign-off when a program transitions to published, not on
-- every edit of an already-published program.
create or replace function public.partnership_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_role public.app_role := public.current_app_role();
begin
  if public.is_privileged() then
    if new.partnership_status is not null then
      new.partnership_confirmed_by := coalesce(new.partnership_confirmed_by, auth.uid());
      new.partnership_confirmed_at := coalesce(new.partnership_confirmed_at, now());
    else
      new.partnership_confirmed_by := null;
      new.partnership_confirmed_at := null;
    end if;
    return new;
  end if;

  if v_role = 'system_admin' then
    raise exception 'System Admin cannot edit program content'
      using errcode = '42501';
  end if;

  if v_role = 'content_admin' then
    if tg_op = 'INSERT' and (
      new.partnership_status is not null
      or new.licensing_status is not null
      or new.status_content <> 'draft'
    ) then
      raise exception 'Content Admin may only create a draft program without governance fields'
        using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and (
      new.partnership_status is distinct from old.partnership_status
      or new.licensing_status is distinct from old.licensing_status
      or new.status_content in ('approved', 'published', 'archived')
    ) then
      raise exception 'Content Admin cannot change licensing, partnership or publish state'
        using errcode = '42501';
    end if;
    if new.status_content not in ('draft', 'in_review') then
      raise exception 'Content Admin may only keep a program in draft or in_review'
        using errcode = '42501';
    end if;
  end if;

  if (
      (tg_op = 'UPDATE' and (
        new.partnership_status is distinct from old.partnership_status
        or new.licensing_status is distinct from old.licensing_status
      ))
      or (tg_op = 'INSERT' and (new.partnership_status is not null or new.licensing_status is not null))
      or new.status_content in ('approved', 'published', 'archived')
     ) and not public.is_super_admin() then
    raise exception 'Only a Super Admin may change licensing, partnership or publish state'
      using errcode = '42501';
  end if;

  if new.partnership_status is not null then
    new.partnership_confirmed_by := coalesce(new.partnership_confirmed_by, auth.uid());
    new.partnership_confirmed_at := coalesce(new.partnership_confirmed_at, now());
  else
    new.partnership_confirmed_by := null;
    new.partnership_confirmed_at := null;
  end if;

  if new.status_content = 'published'
     and (tg_op = 'INSERT' or old.status_content is distinct from 'published')
     and not public.has_approved_signoff('programs', new.id, 'system_admin') then
    raise exception 'A program needs a System Admin sign-off before publishing'
      using errcode = '42501';
  end if;

  return new;
end;
$$;
