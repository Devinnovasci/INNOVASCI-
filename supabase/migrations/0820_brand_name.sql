-- Replace the former company name in stored public copy. Audit and revision
-- history is intentionally left unchanged.
update public.page_sections
set data = replace(data::text, 'InnovaSci AI Labs', 'INNOVASCI')::jsonb
where data::text like '%InnovaSci AI Labs%';

update public.seo_meta
set title = replace(title, 'InnovaSci AI Labs', 'INNOVASCI')
where title like '%InnovaSci AI Labs%';

update public.seo_meta
set description = replace(description, 'InnovaSci AI Labs', 'INNOVASCI')
where description like '%InnovaSci AI Labs%';
