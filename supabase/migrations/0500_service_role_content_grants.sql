-- The service role is used by trusted server code (revalidation, analytics,
-- operations and tests). It bypasses RLS, so it still needs table privileges.

grant insert, update, delete on public.platform_categories, public.platforms,
  public.platform_capabilities, public.platform_components,
  public.platform_relationships, public.platform_branch_links,
  public.platform_technology_links, public.platform_redirects
  to service_role;

grant insert, update, delete on public.seo_meta, public.media_assets,
  public.pages, public.page_sections
  to service_role;
