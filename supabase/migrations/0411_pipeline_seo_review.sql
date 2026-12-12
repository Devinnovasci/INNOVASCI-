-- PAGE_04: ResearchProject structured data is opt-in after legal/regulatory review.
alter table public.seo_meta
  add column if not exists structured_data_reviewed boolean not null default false;
