-- Stage keys are stable once a program references them, and the builder can
-- reorder stages atomically.
create or replace function public.stage_template_stage_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.key is distinct from old.key and exists (
    select 1
    from public.programs g
    join public.pipelines p on p.id = g.pipeline_id
    where p.stage_template_id = old.template_id
      and g.current_stage_key = old.key
  ) then
    raise exception 'Stage key % is used by a program and cannot change', old.key
      using errcode = '23514';
  end if;

  if tg_op = 'DELETE' and exists (
    select 1
    from public.programs g
    join public.pipelines p on p.id = g.pipeline_id
    where p.stage_template_id = old.template_id
      and g.current_stage_key = old.key
  ) then
    raise exception 'Stage % is used by a program and cannot be removed', old.key
      using errcode = '23514';
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists pipeline_stage_template_stages_guard on public.pipeline_stage_template_stages;
create trigger pipeline_stage_template_stages_guard
  before update or delete on public.pipeline_stage_template_stages
  for each row execute function public.stage_template_stage_guard();

create or replace function public.move_pipeline_stage(p_stage_id uuid, p_direction text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_stage public.pipeline_stage_template_stages;
  v_neighbor public.pipeline_stage_template_stages;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may reorder stages' using errcode = '42501';
  end if;
  if p_direction not in ('up', 'down') then
    raise exception 'Direction must be up or down' using errcode = '22023';
  end if;

  select * into v_stage from public.pipeline_stage_template_stages where id = p_stage_id;
  if not found then
    raise exception 'Stage not found' using errcode = 'P0002';
  end if;

  if p_direction = 'up' then
    select * into v_neighbor
    from public.pipeline_stage_template_stages
    where template_id = v_stage.template_id and position < v_stage.position
    order by position desc limit 1;
  else
    select * into v_neighbor
    from public.pipeline_stage_template_stages
    where template_id = v_stage.template_id and position > v_stage.position
    order by position limit 1;
  end if;

  if not found then
    return;
  end if;

  update public.pipeline_stage_template_stages set position = v_neighbor.position where id = v_stage.id;
  update public.pipeline_stage_template_stages set position = v_stage.position where id = v_neighbor.id;
end;
$$;

revoke all on function public.move_pipeline_stage(uuid, text) from public;
grant execute on function public.move_pipeline_stage(uuid, text) to authenticated;
