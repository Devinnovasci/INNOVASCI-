-- Trusted server routes use the service role for the investor, careers and
-- contact modules. Service role bypasses RLS but still needs table grants.
grant select, insert, update, delete on
  public.investor_content,
  public.investor_content_platform_links,
  public.future_gated_sections,
  public.funding_rounds,
  public.report_presentations,
  public.corporate_documents,
  public.announcements,
  public.announcement_attachments,
  public.funding_round_documents,
  public.data_room_documents,
  public.data_room_access_requests,
  public.data_room_access_log,
  public.investor_contacts,
  public.email_alert_subscriptions,
  public.career_areas,
  public.job_locations,
  public.assessment_pipelines,
  public.assessment_stages,
  public.jobs,
  public.job_platforms,
  public.application_questions,
  public.job_reviewers,
  public.candidates,
  public.candidate_consents,
  public.applications,
  public.application_events,
  public.application_stage_results,
  public.candidate_documents,
  public.candidate_access_log,
  public.career_benefits,
  public.life_items,
  public.team_profiles,
  public.application_transitions,
  public.contact_departments,
  public.contact_categories,
  public.contact_route_overrides,
  public.auto_response_templates,
  public.contact_form_fields,
  public.office_locations,
  public.contact_faqs,
  public.contact_inquiries,
  public.contact_attachments,
  public.contact_inquiry_events,
  public.function_grants
to service_role;

-- Media contact only needs the public route label, never its destination address.
grant select (route_key, label) on public.contact_routes to anon;

grant usage, select on all sequences in schema public to service_role;
