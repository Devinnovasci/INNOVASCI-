-- 0822_about_content_followup.sql
-- Owner answers after the first About content pass (Gate A2 review).
--
-- Adds the confirmed clean-technology platform name to the What we build card and
-- records the confirmed office as a draft presence row. Nothing is published.
--
-- Additive and idempotent:
--   * the card is only changed while the section is still draft and the card has
--     no platform yet, so an edited card is never overwritten;
--   * the presence row is inserted only when a row with the same name is absent.
--
-- Rollback:
--   update public.about_sections
--     set content = jsonb_set(content, '{items}', (
--       select jsonb_agg(case when item->>'label' = 'Clean Technology and Advanced Materials'
--                             then item - 'platform' else item end order by ord)
--       from jsonb_array_elements(content->'items') with ordinality as t(item, ord)))
--   where section_type = 'what_we_build'
--     and content @> '{"items":[{"label":"Clean Technology and Advanced Materials","platform":"Materia42™"}]}';
--   delete from public.about_presence
--   where name = 'InnovaSci office, Gagarawa-Gumel-Maigatari Road, Gumel'
--     and status = 'draft';

update public.about_sections
set content = jsonb_set(
  content,
  '{items}',
  (
    select jsonb_agg(
      case
        when item->>'label' = 'Clean Technology and Advanced Materials'
          and coalesce(item->>'platform', '') = ''
        then item || jsonb_build_object('platform', 'Materia42™')
        else item
      end
      order by ord
    )
    from jsonb_array_elements(content->'items') with ordinality as t(item, ord)
  )
)
where section_type = 'what_we_build'
  and status = 'draft'
  and jsonb_typeof(content->'items') = 'array'
  and exists (
    select 1
    from jsonb_array_elements(content->'items') as i
    where i->>'label' = 'Clean Technology and Advanced Materials'
      and coalesce(i->>'platform', '') = ''
  );

insert into public.about_presence (category, name, country, officially_confirmed, status, display_order)
select 'headquarters', 'InnovaSci office, Gagarawa-Gumel-Maigatari Road, Gumel', 'Nigeria', true, 'draft', 10
where not exists (
  select 1
  from public.about_presence
  where name = 'InnovaSci office, Gagarawa-Gumel-Maigatari Road, Gumel'
);
