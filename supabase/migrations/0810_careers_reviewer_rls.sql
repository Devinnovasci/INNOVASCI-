-- Reviewer policies in 0808 query job_reviewers from inside other RLS policies.
-- Without a self-read policy, those nested reads returned no rows for reviewers
-- and hid the applications, candidates and events they are assigned to.
drop policy if exists job_reviewers_self_read on public.job_reviewers;
create policy job_reviewers_self_read on public.job_reviewers
  for select to authenticated
  using (profile_id = auth.uid() or public.is_admin());
