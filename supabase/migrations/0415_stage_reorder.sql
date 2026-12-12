-- Drag-and-drop stage ordering writes the complete order in one statement.
create or replace function public.reorder_pipeline_stages(
  p_template_id uuid,
  p_stage_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_stage_count int;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may reorder stages' using errcode = '42501';
  end if;
  if p_stage_ids is null or cardinality(p_stage_ids) = 0 then
    raise exception 'A stage order is required' using errcode = '22023';
  end if;
  if cardinality(p_stage_ids) <> (
    select count(distinct requested.id)
    from unnest(p_stage_ids) as requested(id)
  ) then
    raise exception 'A stage order cannot contain duplicates' using errcode = '22023';
  end if;

  select count(*) into v_stage_count
  from public.pipeline_stage_template_stages
  where template_id = p_template_id;

  if v_stage_count <> cardinality(p_stage_ids) then
    raise exception 'The stage order must contain every stage in the template' using errcode = '22023';
  end if;

  if exists (
    select 1
    from unnest(p_stage_ids) as requested(id)
    left join public.pipeline_stage_template_stages s
      on s.id = requested.id and s.template_id = p_template_id
    where s.id is null
  ) then
    raise exception 'Every stage must belong to the template' using errcode = '22023';
  end if;

  update public.pipeline_stage_template_stages s
  set position = requested.ord
  from unnest(p_stage_ids) with ordinality as requested(id, ord)
  where s.id = requested.id and s.template_id = p_template_id;
end;
$$;

revoke all on function public.reorder_pipeline_stages(uuid, uuid[]) from public;
grant execute on function public.reorder_pipeline_stages(uuid, uuid[]) to authenticated;
