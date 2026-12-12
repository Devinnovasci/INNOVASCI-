import Link from "next/link";
import type { MediaFilters, MediaSearchOptions } from "@/lib/media";
import { MEDIA_CONTENT_TYPE_LABELS, mediaFiltersToQuery } from "@/lib/media";

function Field({
  label,
  name,
  value,
  options,
  placeholder,
}: {
  label: string;
  name: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
}) {
  return (
    <label className="block text-xs font-semibold text-ink">
      {label}
      <select
        name={name}
        defaultValue={value}
        className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm font-normal text-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-electric/30"
      >
        <option value="">{placeholder ?? `All ${label.toLowerCase()}`}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function MediaSearch({
  action = "/media-insights",
  filters,
  options,
  title = "Search and filter",
}: {
  action?: string;
  filters: MediaFilters;
  options: MediaSearchOptions;
  title?: string;
}) {
  return (
    <form method="get" action={action} className="rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        <Link href={action} className="text-xs font-semibold text-brand-deep underline-offset-4 hover:underline">
          Clear filters
        </Link>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-xs font-semibold text-ink sm:col-span-2 lg:col-span-1">
          Search
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Search media and publications"
            className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm font-normal text-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-electric/30"
          />
        </label>
        <Field
          label="Content type"
          name="type"
          value={filters.type}
          options={options.contentTypes.map((type) => ({
            value: type,
            label: MEDIA_CONTENT_TYPE_LABELS[type] ?? type,
          }))}
        />
        <Field
          label="Scientific domain"
          name="domain"
          value={filters.domain}
          options={options.domains.map((domain) => ({ value: domain, label: domain }))}
        />
        <Field
          label="Platform"
          name="platform"
          value={filters.platform}
          options={options.platforms.flatMap((platform) =>
            platform.id && platform.name ? [{ value: platform.id, label: platform.name }] : [],
          )}
        />
        <Field
          label="Branch"
          name="branch"
          value={filters.branch}
          options={options.branches.flatMap((branch) =>
            branch.id && branch.name ? [{ value: branch.id, label: branch.name }] : [],
          )}
        />
        <Field
          label="Research program"
          name="program"
          value={filters.program}
          options={options.programs.flatMap((program) =>
            program.id && program.name ? [{ value: program.id, label: program.name }] : [],
          )}
        />
        <Field
          label="Pipeline"
          name="pipeline"
          value={filters.pipeline}
          options={options.pipelines.flatMap((pipeline) =>
            pipeline.id && (pipeline.domain ?? pipeline.name)
              ? [{ value: pipeline.id, label: pipeline.domain ?? pipeline.name ?? "Pipeline" }]
              : [],
          )}
        />
        <Field
          label="Author"
          name="author"
          value={filters.author}
          options={options.authors.flatMap((author) =>
            author.id && author.full_name ? [{ value: author.id, label: author.full_name }] : [],
          )}
        />
        <Field
          label="Year"
          name="year"
          value={filters.year}
          options={options.years.map((year) => ({ value: String(year), label: String(year) }))}
        />
        <Field
          label="Topic"
          name="topic"
          value={filters.topic}
          options={options.topics.flatMap((topic) =>
            topic.slug && topic.name ? [{ value: topic.slug, label: topic.name }] : [],
          )}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="rounded-md bg-brand-navy px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
        >
          Apply filters
        </button>
        <span className="text-xs text-ink-muted">Filters use URL parameters and work without JavaScript.</span>
      </div>
      {mediaFiltersToQuery(filters) ? (
        <p className="mt-3 text-xs text-ink-muted" role="status">
          Active filters: {mediaFiltersToQuery(filters).replace("?", "").replaceAll("&", ", ").replaceAll("=", ": ")}
        </p>
      ) : null}
    </form>
  );
}
