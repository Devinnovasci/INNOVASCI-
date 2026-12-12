-- Test/e2e fixture ONLY. Never loaded by supabase db reset or production seed.
-- Creates illustrative Media & Insights records after the research fixture so the
-- locked landing sections, filters, publications overlay, events, coverage and
-- press/design kits can be exercised.

delete from public.content_items;
delete from public.authors;
delete from public.media_assets where bucket = 'public-media' and path like 'fixtures/media/%';

update public.content_categories set status = 'published';

insert into public.media_assets (bucket, path, file_name, mime_type, size_bytes, alt_text, is_public, status)
values
  ('public-media', 'fixtures/media/news-thumbnail.png', 'news-thumbnail.png', 'image/png', 1200, 'News thumbnail', true, 'published'),
  ('public-media', 'fixtures/media/insight-thumbnail.png', 'insight-thumbnail.png', 'image/png', 1300, 'Insight thumbnail', true, 'published'),
  ('public-media', 'fixtures/media/press-fact-sheet.pdf', 'company-fact-sheet.pdf', 'application/pdf', 2400, 'Company fact sheet', true, 'published'),
  ('public-media', 'fixtures/media/logo-primary.svg', 'logo-primary.svg', 'image/svg+xml', 3400, 'Primary logo', true, 'published')
on conflict (bucket, path) do update set
  file_name = excluded.file_name, mime_type = excluded.mime_type, size_bytes = excluded.size_bytes,
  alt_text = excluded.alt_text, is_public = excluded.is_public, status = excluded.status;

insert into public.authors (full_name, role_title, bio, status)
values
  ('Dr. Amara Okafor', 'Head of Computational Therapeutics', 'Computational therapeutic design researcher.', 'published'),
  ('Lucas Moreau', 'Principal Research Engineer', 'Autonomous laboratory and assay engineering.', 'published')
on conflict do nothing;

insert into public.content_items
  (content_type, title, slug, excerpt, body, thumbnail_id, category_id, tags, featured,
   published_at, seo_title, seo_description, status)
select
  v.content_type::public.content_type, v.title, v.slug, v.excerpt,
  jsonb_build_array(
    jsonb_build_object('type', 'paragraph', 'text', v.excerpt),
    jsonb_build_object('type', 'heading', 'text', 'Scientific context'),
    jsonb_build_object('type', 'paragraph', 'text', 'This fixture record exists only to exercise the Media & Insights page. It is not production content.'),
    jsonb_build_object('type', 'list', 'items', jsonb_build_array('Published through MMS', 'Linked to canonical entities', 'Read from the RMS where applicable'))
  ),
  ma.id, cc.id, v.tags, v.featured,
  now() - (v.days_ago || ' days')::interval, v.title, v.excerpt, 'published'
from (values
  ('news', 'InnovaSci publishes its Media & Insights framework', 'innova-sci-publishes-media-insights-framework',
   'A company announcement describing how scientific communication is governed across InnovaSci.',
   array['Company', 'Announcement'], true, 1, 'fixtures/media/news-thumbnail.png', 'company'),
  ('news', 'Research team reports autonomous validation milestone', 'research-team-autonomous-validation-milestone',
   'A research announcement about closed-loop validation work.',
   array['Research', 'Autonomous laboratories'], false, 3, 'fixtures/media/news-thumbnail.png', 'research'),
  ('press_release', 'InnovaSci statement on scientific publishing standards', 'innova-sci-statement-scientific-publishing-standards',
   'A press release describing the company position on scientific publishing standards.',
   array['Company', 'Standards'], false, 5, null, 'company'),
  ('insight', 'How closed-loop experimentation changes scientific workflows', 'closed-loop-experimentation-scientific-workflows',
   'A technical explainer on the design of closed-loop scientific workflows.',
   array['AI & Machine Learning', 'Autonomous Laboratories'], true, 2, 'fixtures/media/insight-thumbnail.png', 'ai-machine-learning'),
  ('insight', 'Scientific data governance for reproducible models', 'scientific-data-governance-reproducible-models',
   'A scientific explanation of data governance for reproducible model evaluation.',
   array['Scientific Data', 'Scientific Computing'], false, 6, null, 'scientific-data'),
  ('blog', 'Why scientific communication needs a content model', 'why-scientific-communication-needs-a-content-model',
   'A leadership perspective on governed scientific communication.',
   array['Leadership', 'Communication'], false, 7, null, 'founder-leadership-perspectives'),
  ('media_coverage', 'InnovaSci featured in independent technology coverage', 'innova-sci-featured-independent-technology-coverage',
   'External coverage about InnovaSci scientific technology.',
   array['Coverage', 'Technology'], false, 4, null, 'media-coverage'),
  ('event', 'Scientific AI and autonomous laboratories webinar', 'scientific-ai-autonomous-laboratories-webinar',
   'A webinar on scientific AI and autonomous laboratory orchestration.',
   array['Event', 'Webinar'], false, 0, null, 'events'),
  ('event', 'Computational discovery conference talk', 'computational-discovery-conference-talk',
   'A recorded conference talk on computational discovery.',
   array['Event', 'Recording'], false, 20, null, 'events'),
  ('platform_update', 'LifeSynthara platform update', 'lifesynthara-platform-update',
   'A platform update linked to the canonical LifeSynthara platform.',
   array['Platform', 'Update'], false, 2, null, 'platforms'),
  ('pipeline_update', 'Seed Development pipeline update', 'seed-development-pipeline-update',
   'A pipeline update linked to the canonical Seed Development pipeline.',
   array['Pipeline', 'Update'], false, 2, null, 'research'),
  ('press_resource', 'Company fact sheet', 'company-fact-sheet',
   'Approved company information for journalists.',
   array['Press', 'Company'], true, 1, null, 'press-media-kit'),
  ('media_asset', 'Primary logo system', 'primary-logo-system',
   'Approved InnovaSci logo assets.',
   array['Brand', 'Logo'], true, 1, null, 'brand-design-kit')
) as v(content_type, title, slug, excerpt, tags, featured, days_ago, thumbnail_path, category_slug)
left join public.media_assets ma on ma.bucket = 'public-media' and ma.path = v.thumbnail_path
join public.content_categories cc on cc.slug = v.category_slug
on conflict (content_type, slug) do update set
  title = excluded.title, excerpt = excluded.excerpt, body = excluded.body,
  thumbnail_id = excluded.thumbnail_id, category_id = excluded.category_id,
  tags = excluded.tags, featured = excluded.featured, published_at = excluded.published_at,
  seo_title = excluded.seo_title, seo_description = excluded.seo_description, status = excluded.status;

insert into public.content_item_authors (content_item_id, author_id, position)
select ci.id, a.id, v.pos
from (values
  ('innova-sci-publishes-media-insights-framework', 'Dr. Amara Okafor', 1),
  ('closed-loop-experimentation-scientific-workflows', 'Lucas Moreau', 1),
  ('scientific-data-governance-reproducible-models', 'Dr. Amara Okafor', 1)
) as v(content_slug, author_name, pos)
join public.content_items ci on ci.slug = v.content_slug
join public.authors a on a.full_name = v.author_name
on conflict (content_item_id, author_id) do update set position = excluded.position;

insert into public.media_coverage_items
  (content_item_id, source, publication_name, coverage_type, external_url, related_topic, summary)
select ci.id, 'Example Science Daily', 'Example Science Daily',
  'technology_media'::public.coverage_type, 'https://example.com/coverage/innovasci',
  'Scientific AI', 'Independent coverage of InnovaSci scientific technology.'
from public.content_items ci
where ci.slug = 'innova-sci-featured-independent-technology-coverage'
on conflict (content_item_id) do update set
  source = excluded.source, publication_name = excluded.publication_name,
  coverage_type = excluded.coverage_type, external_url = excluded.external_url,
  related_topic = excluded.related_topic, summary = excluded.summary;

insert into public.event_items
  (content_item_id, event_type, organizer, starts_at, ends_at, timezone, location, speakers,
   registration_url, recording_url, slides_resources_url, event_status)
select ci.id, v.event_type, 'InnovaSci AI Labs', now() + (v.start_days || ' days')::interval,
  now() + (v.end_days || ' days')::interval, 'UTC', v.location,
  v.speakers::jsonb, v.registration_url, v.recording_url, v.slides_resources_url,
  v.event_status::public.event_status
from (values
  ('scientific-ai-autonomous-laboratories-webinar', 'Webinar', 7, 7, 'Online',
   '[{"name":"Dr. Amara Okafor"}]', 'https://example.com/events/register', null, null, 'upcoming'),
  ('computational-discovery-conference-talk', 'Conference', -20, -20, 'Berlin, Germany',
   '[{"name":"Lucas Moreau"}]', null, 'https://example.com/events/recording', 'https://example.com/events/slides', 'past')
) as v(content_slug, event_type, start_days, end_days, location, speakers,
       registration_url, recording_url, slides_resources_url, event_status)
join public.content_items ci on ci.slug = v.content_slug
on conflict (content_item_id) do update set
  event_type = excluded.event_type, organizer = excluded.organizer,
  starts_at = excluded.starts_at, ends_at = excluded.ends_at, timezone = excluded.timezone,
  location = excluded.location, speakers = excluded.speakers,
  registration_url = excluded.registration_url, recording_url = excluded.recording_url,
  slides_resources_url = excluded.slides_resources_url, event_status = excluded.event_status;

insert into public.content_relations (content_item_id, target_type, target_id)
select ci.id, 'platform'::public.relation_target, p.id
from public.content_items ci, public.platforms p
where ci.slug = 'lifesynthara-platform-update' and p.slug = 'lifesynthara'
on conflict do nothing;

insert into public.content_relations (content_item_id, target_type, target_id)
select ci.id, 'pipeline'::public.relation_target, p.id
from public.content_items ci, public.pipelines p
where ci.slug = 'seed-development-pipeline-update' and p.slug = 'seed-development'
on conflict do nothing;

insert into public.content_relations (content_item_id, target_type, target_id)
select ci.id, 'platform'::public.relation_target, p.id
from public.content_items ci, public.platforms p
where ci.slug = 'closed-loop-experimentation-scientific-workflows' and p.slug = 'labsynape'
on conflict do nothing;

insert into public.press_resource_files (content_item_id, kit, file_id, group_label, display_order)
select ci.id, 'press', ma.id, 'Company Fact Sheet', 1
from public.content_items ci, public.media_assets ma
where ci.slug = 'company-fact-sheet' and ma.path = 'fixtures/media/press-fact-sheet.pdf'
on conflict (content_item_id) do update set
  kit = excluded.kit, file_id = excluded.file_id, group_label = excluded.group_label,
  display_order = excluded.display_order;

insert into public.press_resource_files (content_item_id, kit, file_id, group_label, display_order)
select ci.id, 'design', ma.id, 'Logo System', 1
from public.content_items ci, public.media_assets ma
where ci.slug = 'primary-logo-system' and ma.path = 'fixtures/media/logo-primary.svg'
on conflict (content_item_id) do update set
  kit = excluded.kit, file_id = excluded.file_id, group_label = excluded.group_label,
  display_order = excluded.display_order;

insert into public.publication_media_presentation
  (publication_id, featured, media_facing_summary, status)
select p.id, true, 'A media-facing summary of the peer-reviewed generative therapeutic design study.',
  'published'
from public.publications p
where p.slug = 'generative-therapeutic-design'
on conflict (publication_id) do update set
  featured = excluded.featured, media_facing_summary = excluded.media_facing_summary,
  status = excluded.status;
