begin;
select no_plan();

-- 0822: owner answers after the first content pass --------------------------------

select is(
  (
    select count(*)
    from public.about_sections s,
      jsonb_array_elements(s.content->'items') as item
    where s.section_type = 'what_we_build'
      and s.page_id = (select id from public.pages where slug = 'about')
      and item->>'label' = 'Clean Technology and Advanced Materials'
      and item->>'platform' = 'Materia42™'
  ),
  1::bigint,
  'The clean technology card names Materia42 once'
);

select is(
  (
    select count(*)
    from public.about_sections s,
      jsonb_array_elements(s.content->'items') as item
    where s.section_type = 'what_we_build'
      and s.page_id = (select id from public.pages where slug = 'about')
      and coalesce(item->>'platform', '') <> ''
  ),
  3::bigint,
  'Exactly three What we build cards name a platform'
);

select is(
  (
    select count(*)
    from public.about_presence
    where name = 'InnovaSci office, Gagarawa-Gumel-Maigatari Road, Gumel'
      and country = 'Nigeria'
      and officially_confirmed
      and status = 'draft'
  ),
  1::bigint,
  'The confirmed office exists as one draft presence row'
);

select is(
  (
    select count(*)
    from public.about_presence
    where status <> 'draft'
  ),
  0::bigint,
  'No presence row is published by the migration'
);

select is(
  (
    select content ? 'heading'
    from public.about_sections
    where section_type = 'company_intro'
  ),
  false,
  'The company introduction has no heading that duplicates the section title'
);

select is(
  (
    select count(*)
    from public.about_sections
    where page_id = (select id from public.pages where slug = 'about')
      and title is null
  ),
  0::bigint,
  'Every locked section has a title'
);

select * from finish();
rollback;
