-- Routing and form configuration is Super Admin-only. Admins still need read
-- access so the ConMS screen can render, but only a Super Admin may change it.
drop policy contact_departments_admin on public.contact_departments;
drop policy if exists contact_departments_read on public.contact_departments;
create policy contact_departments_read on public.contact_departments
  for select to authenticated using (public.is_admin());
drop policy if exists contact_departments_super_write on public.contact_departments;
create policy contact_departments_super_write on public.contact_departments
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy contact_categories_admin on public.contact_categories;
drop policy if exists contact_categories_read on public.contact_categories;
create policy contact_categories_read on public.contact_categories
  for select to authenticated using (public.is_admin());
drop policy if exists contact_categories_super_write on public.contact_categories;
create policy contact_categories_super_write on public.contact_categories
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy contact_overrides_admin on public.contact_route_overrides;
drop policy if exists contact_overrides_read on public.contact_route_overrides;
create policy contact_overrides_read on public.contact_route_overrides
  for select to authenticated using (public.is_admin());
drop policy if exists contact_overrides_super_write on public.contact_route_overrides;
create policy contact_overrides_super_write on public.contact_route_overrides
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy auto_responses_admin on public.auto_response_templates;
drop policy if exists auto_responses_read on public.auto_response_templates;
create policy auto_responses_read on public.auto_response_templates
  for select to authenticated using (public.is_admin());
drop policy if exists auto_responses_super_write on public.auto_response_templates;
create policy auto_responses_super_write on public.auto_response_templates
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy contact_fields_admin on public.contact_form_fields;
drop policy if exists contact_fields_read on public.contact_form_fields;
create policy contact_fields_read on public.contact_form_fields
  for select to authenticated using (public.is_admin());
drop policy if exists contact_fields_super_write on public.contact_form_fields;
create policy contact_fields_super_write on public.contact_form_fields
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
