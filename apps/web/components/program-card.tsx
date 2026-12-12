import Link from "next/link";
import type { PipelineStage } from "@innovasci/db";
import type { ProgramSearchResult } from "@innovasci/db";
import { StageProgress } from "./stage-progress";

export function PartnershipBadge({ status }: { status: string | null }) {
  if (!status) return null;
  const label = status.replaceAll("_", " ");
  return (
    <span className="inline-flex rounded-full border border-brand-blue/30 bg-brand-cyan/15 px-2.5 py-0.5 text-xs font-semibold capitalize text-brand-deep">
      {label}
    </span>
  );
}

export function ProgramCard({
  program,
  stages,
  href,
}: {
  program: ProgramSearchResult;
  stages: PipelineStage[];
  href: string;
}) {
  return (
    <article className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-ink">
            <Link
              href={href}
              className="rounded-sm hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
            >
              {program.name}
            </Link>
          </h3>
          {program.domain ? (
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-brand-deep">
              {program.domain}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold capitalize text-ink-muted">
            {program.status.replaceAll("_", " ")}
          </span>
          <PartnershipBadge status={program.partnership_status} />
        </div>
      </div>

      {program.description ? (
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">{program.description}</p>
      ) : null}

      {program.product_type ? (
        <p className="mt-3 text-xs font-medium text-ink">
          End product: <span className="text-ink-muted">{program.product_type}</span>
        </p>
      ) : null}

      <div className="mt-4">
        <StageProgress
          stages={stages}
          currentStageKey={program.current_stage_key}
          label={program.pipeline_name}
        />
      </div>

      <p className="mt-auto pt-4 text-xs font-semibold uppercase tracking-wide text-brand-deep">
        <Link
          href={href}
          className="rounded-sm hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
        >
          View program →
        </Link>
      </p>
    </article>
  );
}

export function ProgramTable({
  programs,
  hrefFor,
}: {
  programs: ProgramSearchResult[];
  hrefFor: (program: ProgramSearchResult) => string;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="min-w-full divide-y divide-line text-sm">
        <caption className="sr-only">Published research programs</caption>
        <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            <th className="px-4 py-3">Program</th>
            <th className="px-4 py-3">Domain</th>
            <th className="px-4 py-3">Scientific area</th>
            <th className="px-4 py-3">Stage</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {programs.map((program) => (
            <tr key={program.id}>
              <td className="px-4 py-3">
                <Link
                  href={hrefFor(program)}
                  className="font-semibold text-ink hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                >
                  {program.name}
                </Link>
              </td>
              <td className="px-4 py-3 text-ink-muted">{program.domain ?? "—"}</td>
              <td className="px-4 py-3 text-ink-muted">
                {program.scientific_domain.length > 0 ? program.scientific_domain.join(", ") : "—"}
              </td>
              <td className="px-4 py-3 text-ink-muted">{program.current_stage_label ?? "Not confirmed"}</td>
              <td className="px-4 py-3 capitalize text-ink-muted">
                {program.status.replaceAll("_", " ")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
