import type { PipelineStage } from "@innovasci/db";

export function StageProgress({
  stages,
  currentStageKey,
  label,
}: {
  stages: PipelineStage[];
  currentStageKey: string | null;
  label: string;
}) {
  if (stages.length === 0) {
    return <p className="text-sm text-ink-muted">Development stages will be published soon.</p>;
  }

  const currentIndex = currentStageKey
    ? stages.findIndex((stage) => stage.key === currentStageKey)
    : -1;
  const current = currentIndex >= 0 ? stages[currentIndex] : null;

  return (
    <div
      role="group"
      aria-label={
        current
          ? `Stage ${currentIndex + 1} of ${stages.length}: ${current.label}`
          : `Stage not yet confirmed, ${stages.length} stages in ${label}`
      }
      className="rounded-lg border border-line bg-white p-4"
    >
      <ol className="flex flex-col gap-2 md:flex-row md:items-start md:gap-0">
        {stages.map((stage, index) => {
          const completed = currentIndex >= 0 && index < currentIndex;
          const active = currentIndex === index;
          return (
            <li key={stage.id} className="flex min-w-0 flex-1 items-start gap-3 md:flex-col md:gap-1">
              <span
                aria-hidden="true"
                className={`mt-1 inline-block h-3 w-3 shrink-0 rounded-full border md:mt-0 ${
                  completed || active
                    ? "border-brand-deep bg-brand-deep"
                    : "border-line bg-white"
                } ${active ? "ring-2 ring-brand-cyan ring-offset-1" : ""}`}
              />
              <span
                className={`text-xs leading-snug ${
                  active ? "font-semibold text-ink" : completed ? "text-ink" : "text-ink-muted"
                }`}
              >
                {stage.label}
                {active ? <span className="sr-only"> (current stage)</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-ink-muted">
        {current
          ? `Current stage: ${current.label} (${currentIndex + 1} of ${stages.length})`
          : "Current stage not confirmed."}
      </p>
    </div>
  );
}
