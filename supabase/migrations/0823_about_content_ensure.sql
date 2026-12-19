-- 0823_about_content_ensure.sql
-- Makes the About content pack independent of migration and seed order.
--
-- 0821 fills content only where the section rows already exist. On a fresh
-- database the structure seed runs after the migrations, so 0821 could not see
-- the rows. This file creates the missing page shell and the 18 locked section
-- rows, then fills the same content, so `supabase db reset`, a preview database
-- and production all end in the same state.
--
-- It also removes one duplicated heading: 0821 wrote the company introduction
-- heading equal to the section title, which the renderer shows twice.
--
-- Additive and idempotent:
--   * the page and sections are created only when absent;
--   * content is filled only while it is still '{}' and the row is draft;
--   * the heading is removed only when it duplicates the section title on a
--     draft row.
--
-- Rollback: no data is lost by leaving this applied. To reverse, set the
-- affected rows back to content '{}', clear the titles this file filled, delete
-- the section rows it created, and restore the duplicate heading if wanted.
-- Re-running the file is safe (it then changes nothing).

insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('about', '/about', 'About InnovaSci', 'published', true, now())
on conflict (slug) do nothing;

insert into public.about_sections (page_id, section_type, display_order, status)
select p.id, v.section_type::public.about_section_type, v.ord, 'draft'
from public.pages p
cross join (values
  ('hero', 1), ('company_intro', 2), ('mission', 3), ('vision', 4),
  ('values_grid', 5), ('story_timeline', 6), ('what_we_build', 7),
  ('scientific_ecosystem', 8), ('organization_tree', 9), ('people_grid', 10),
  ('research_teaser', 11), ('technology_teaser', 12), ('global_presence', 13),
  ('partnerships_teaser', 14), ('impact_metrics', 15), ('milestones', 16),
  ('latest_news', 17), ('cta', 18)
) as v(section_type, ord)
where p.slug = 'about'
  and not exists (
    select 1 from public.about_sections s
    where s.page_id = p.id and s.display_order = v.ord
  );

with content_seed(section_type, title, subtitle, content) as (
  values
    ('hero', 'About INNOVASCI', null, $json${"eyebrow": "AI-Powered Research and Development", "heading": "Intelligence for Life, Innovation for Tomorrow", "statement": "INNOVASCI develops artificial-intelligence methods and scientific platforms for research and development in biotechnology, agritechnology, and clean technology and advanced materials.", "visual_steps": ["Education", "Research", "Technology", "Commercialisation", "Impact"], "primary_cta": {"label": "Explore Our Platforms", "href": "/platforms"}, "secondary_cta": {"label": "Explore Our Research", "href": "/research"}}$json$::jsonb),
    ('company_intro', 'Who we are', null, $json${"body": "INNOVASCI is a scientific and technological enterprise. We combine artificial intelligence with empirical research in biotechnology, agritechnology, and clean technology and advanced materials.", "long_body": "Our methods include artificial intelligence, machine learning, bioinformatics, computational biology, computational chemistry and cheminformatics. We apply them to research and development, alongside experimental work.\n\nAll research and development runs on scientific platforms that we design and operate, with workflows and pipelines built for structured, efficient work. We commercialise the products developed on those platforms, and the platforms themselves.", "primary_areas": ["Biotechnology", "Agritechnology", "Clean Technology and Advanced Materials"]}$json$::jsonb),
    ('mission', 'Our mission', null, $json${"body": "INNOVASCI LIMITED is a scientific and technological enterprise dedicated to the convergence of artificial intelligence and empirical research — translating computational insight into validated discovery across medicine, agriculture, and scientific technology, and forming the scholars who will extend that work beyond us."}$json$::jsonb),
    ('vision', 'Our vision', null, $json${"body": "A world in which the translation of knowledge into benefit — a molecule into a medicine, a model into a harvest, an idea into an instrument — is limited only by the ambition of the question, never by the pace of the method."}$json$::jsonb),
    ('values_grid', 'Our values', null, $json${}$json$::jsonb),
    ('story_timeline', 'Our story', null, $json${}$json$::jsonb),
    ('what_we_build', 'What we build', null, $json${"items": [{"label": "Biotechnology", "description": "AI-powered drug discovery, applying computational methods to therapeutic research.", "platform": "LifeSynthara™", "href": "/platforms"}, {"label": "Agritechnology", "description": "AI-powered seed development, cross-breeding, biological crop protection and biological crop nutrition.", "platform": "AgriIntelliX™", "href": "/platforms"}, {"label": "Clean Technology and Advanced Materials", "description": "AI-powered research and development for photovoltaic materials and for energy storage.", "platform": "Materia42™", "href": "/platforms"}, {"label": "Commercialisation", "description": "Products developed on our platforms, and the platforms themselves, are brought to market through our commercial branches.", "href": "/branches"}]}$json$::jsonb),
    ('scientific_ecosystem', 'Scientific ecosystem', null, $json${}$json$::jsonb),
    ('organization_tree', 'Organisation', 'People own responsibilities. Departments own functions. Laboratories execute scientific work. Platforms provide technology. Factories commercialize validated products. Corporate leadership governs the organization.', $json${}$json$::jsonb),
    ('people_grid', 'People', null, $json${}$json$::jsonb),
    ('research_teaser', 'Research', null, $json${}$json$::jsonb),
    ('technology_teaser', 'Technology', null, $json${}$json$::jsonb),
    ('global_presence', 'Global presence', null, $json${}$json$::jsonb),
    ('partnerships_teaser', 'Partnerships', null, $json${}$json$::jsonb),
    ('impact_metrics', 'Impact', null, $json${}$json$::jsonb),
    ('milestones', 'Milestones', null, $json${}$json$::jsonb),
    ('latest_news', 'News and insights', null, $json${}$json$::jsonb),
    ('cta', 'Work with us', null, $json${"heading": "Work with INNOVASCI", "body": "Talk to us about research collaboration, platform access or commercialisation.", "primary_cta": {"label": "Contact InnovaSci", "href": "/contact"}, "secondary_cta": {"label": "Explore Collaborations", "href": "/collaborations"}}$json$::jsonb)
)
update public.about_sections s
set title = coalesce(s.title, c.title),
    subtitle = coalesce(s.subtitle, c.subtitle),
    content = case when s.content = '{}'::jsonb then c.content else s.content end
from content_seed c
where s.page_id = (select id from public.pages where slug = 'about')
  and s.section_type = c.section_type::public.about_section_type
  and s.status = 'draft';

update public.about_sections s
set content = s.content - 'heading'
where s.section_type = 'company_intro'
  and s.status = 'draft'
  and s.content->>'heading' = s.title;
