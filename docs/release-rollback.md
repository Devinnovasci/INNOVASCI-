# Release rollback plan

Smallest action first. Never roll back the database to fix a display problem.

## 1. Code

Vercel keeps every previous deployment. To go back:

1. Open the project in Vercel, Deployments.
2. Find the last deployment that was Ready before this release.
   It is `dpl_6zT3SauMZ85LkZNV12idduLMCLUT` (16 December 2026) unless a newer
   release has happened since.
3. Use Promote to Production, or open the deployment menu and choose Redeploy.

Both services live in one deployment, so one promotion restores the public site and
CPMS together. Recovery time is under a minute.

With the CLI:

```bash
vercel ls
vercel promote <previous-deployment-url>
```

Git rollback is only for the next release: revert the merge commit on `main`, never
force-push.

## 2. Content

Every About section keeps revisions. To undo an edit:

1. CPMS, `/admin/about`, Section revisions.
2. Pick the version, choose Restore.

To remove a section from the public site without deleting anything, set its status
back to `draft`, or switch `is_visible` off. The public page stops showing it on the
next request.

## 3. Migrations

Each file has a rollback note in its header.

| File | Undo |
| --- | --- |
| `0821_about_content_seed.sql` | Set the affected rows back to `content = '{}'` and clear the titles it filled |
| `0822_about_content_followup.sql` | Remove the `platform` key from the clean technology card, delete the draft presence row named in the header |
| `0823_about_content_ensure.sql` | Delete the section rows it created, or leave it. It only filled empty fields |

Undo only the file that caused the problem. All three are additive, so the old code
keeps working while they are applied.

## 4. Full restore from backup

Only if content is lost:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f about-backup-YYYY-MM-DD.sql
```

The backup is data-only and contains `about_*`, `pages`, `seo_meta`,
`media_assets` and `audit_log`. Restore into a maintenance window. Rows are
re-inserted by primary key, so existing rows conflict and are skipped; delete the
affected rows first if a clean replace is needed.

## 5. What not to do

- Do not run `supabase db reset` against staging or production.
- Do not edit or delete an applied migration.
- Do not use a service-role key to force a section to `published`.
- Do not force-push `main`.

## 6. Decision order during an incident

1. Is the site down or broken? Promote the previous deployment.
2. Is one section wrong? Restore its revision, or set it to draft.
3. Is data missing? Restore from the backup.
4. Is the schema wrong? Use the rollback note in the migration that caused it.
