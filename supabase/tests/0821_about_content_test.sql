begin;
select no_plan();

-- 0821: the content seed fills empty fields and never overwrites edits ------------

select is(
  (select content->>'body' from public.about_sections
    where section_type = 'mission' and page_id = (select id from public.pages where slug = 'about')),
  $mission$INNOVASCI LIMITED is a scientific and technological enterprise dedicated to the convergence of artificial intelligence and empirical research — translating computational insight into validated discovery across medicine, agriculture, and scientific technology, and forming the scholars who will extend that work beyond us.$mission$,
  'Mission body is identical to the owner-approved text'
);

select is(
  (select content->>'body' from public.about_sections
    where section_type = 'vision' and page_id = (select id from public.pages where slug = 'about')),
  $vision$A world in which the translation of knowledge into benefit — a molecule into a medicine, a model into a harvest, an idea into an instrument — is limited only by the ambition of the question, never by the pace of the method.$vision$,
  'Vision body is identical to the owner-approved text'
);

select is(
  (select subtitle from public.about_sections
    where section_type = 'organization_tree' and page_id = (select id from public.pages where slug = 'about')),
  $principle$People own responsibilities. Departments own functions. Laboratories execute scientific work. Platforms provide technology. Factories commercialize validated products. Corporate leadership governs the organization.$principle$,
  'Governing Principle is identical to the owner-approved text'
);

select is(
  (select title from public.about_sections
    where section_type = 'mission' and page_id = (select id from public.pages where slug = 'about')),
  'Our mission',
  'Mission title is seeded'
);

select is(
  (select title from public.about_sections
    where section_type = 'hero' and page_id = (select id from public.pages where slug = 'about')),
  'About INNOVASCI',
  'Hero title is seeded for the heading fallback'
);

select is((select count(*) from public.about_sections where title is null), 0::bigint, 'every section has a title');

select is(
  (select count(*) from public.about_sections where status = 'draft'),
  18::bigint,
  'the seed leaves every section in draft'
);

select is(
  (select count(*) from public.about_sections where is_visible),
  18::bigint,
  'the seed does not change visibility'
);

select is(
  (select count(*) from public.about_sections where content <> '{}'::jsonb),
  6::bigint,
  'only the six sections with real content are filled'
);

select is(
  (select jsonb_array_length(content->'items') from public.about_sections
    where section_type = 'what_we_build' and page_id = (select id from public.pages where slug = 'about')),
  4::int,
  'What We Build has four cards'
);

select is(
  (select content from public.about_sections
    where section_type = 'values_grid' and page_id = (select id from public.pages where slug = 'about')),
  '{}'::jsonb,
  'data-driven sections keep empty content'
);

select is(
  (select content->>'body' from public.about_sections
    where section_type = 'company_intro' and page_id = (select id from public.pages where slug = 'about')),
  'INNOVASCI is a scientific and technological enterprise. We combine artificial intelligence with empirical research in biotechnology, agritechnology, and clean technology and advanced materials.',
  'company introduction body is seeded'
);

-- Idempotency: a second run must not overwrite edited content -------------------

update public.about_sections
set content = '{"body": "Edited by the owner"}'::jsonb
where section_type = 'mission' and page_id = (select id from public.pages where slug = 'about');

with content_seed(section_type, title, subtitle, content) as (
  values ('mission', 'Our mission', null, $json${"body": "seed value"}$json$::jsonb)
)
update public.about_sections s
set title = coalesce(s.title, c.title),
    subtitle = coalesce(s.subtitle, c.subtitle),
    content = case when s.content = '{}'::jsonb then c.content else s.content end
from content_seed c
where s.page_id = (select id from public.pages where slug = 'about')
  and s.section_type = c.section_type::public.about_section_type
  and s.status = 'draft'
  and (s.title is null or s.subtitle is null or s.content = '{}'::jsonb);

select is(
  (select content->>'body' from public.about_sections
    where section_type = 'mission' and page_id = (select id from public.pages where slug = 'about')),
  'Edited by the owner',
  're-running the seed never overwrites edited content'
);

-- Restore the approved text for later assertions in the same transaction.
update public.about_sections
set content = jsonb_build_object('body', $mission$INNOVASCI LIMITED is a scientific and technological enterprise dedicated to the convergence of artificial intelligence and empirical research — translating computational insight into validated discovery across medicine, agriculture, and scientific technology, and forming the scholars who will extend that work beyond us.$mission$)
where section_type = 'mission' and page_id = (select id from public.pages where slug = 'about');

select is(
  (select content->>'body' from public.about_sections
    where section_type = 'mission' and page_id = (select id from public.pages where slug = 'about')),
  $mission$INNOVASCI LIMITED is a scientific and technological enterprise dedicated to the convergence of artificial intelligence and empirical research — translating computational insight into validated discovery across medicine, agriculture, and scientific technology, and forming the scholars who will extend that work beyond us.$mission$,
  'Mission text is restored after the edit test'
);

select * from finish();
rollback;
