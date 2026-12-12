"use client";

import { useEffect, useState, useTransition } from "react";
import {
  deletePipelineStage,
  movePipelineStage,
  reorderPipelineStages,
} from "../../../../actions";

type StageRow = {
  id: string;
  position: number;
  key: string;
  label: string;
  filter_group: string | null;
  is_advanced: boolean;
};

export function StageOrderTable({
  stages,
  templateId,
  canManage,
}: {
  stages: StageRow[];
  templateId: string;
  canManage: boolean;
}) {
  const [order, setOrder] = useState(() => stages.map((stage) => stage.id));
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setOrder(stages.map((stage) => stage.id));
  }, [stages]);

  const byId = new Map(stages.map((stage) => [stage.id, stage]));
  const orderedStages = order
    .map((id) => byId.get(id))
    .filter((stage): stage is StageRow => Boolean(stage));

  function saveOrder(stageIds: string[]) {
    setOrder(stageIds);
    const form = new FormData();
    form.set("template_id", templateId);
    form.set("stage_ids", stageIds.join(","));
    startTransition(() => {
      void reorderPipelineStages(form);
    });
  }

  function dropAt(targetIndex: number) {
    if (draggedIndex === null || draggedIndex === targetIndex) return;
    const next = [...order];
    const [moved] = next.splice(draggedIndex, 1);
    if (!moved) return;
    next.splice(targetIndex, 0, moved);
    setDraggedIndex(null);
    saveOrder(next);
  }

  return (
    <div className="mt-4 overflow-x-auto">
      <p className="mb-2 text-xs text-ink-muted">
        Drag a row by its handle to reorder. Keyboard and screen-reader users can use the up and down buttons.
      </p>
      <table className="min-w-full divide-y divide-line text-sm">
        <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            <th className="px-3 py-2">#</th>
            <th className="px-3 py-2">Key</th>
            <th className="px-3 py-2">Label</th>
            <th className="px-3 py-2">Filter group</th>
            <th className="px-3 py-2">Advanced</th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {orderedStages.map((stage, index) => (
            <tr
              key={stage.id}
              draggable={canManage && !isPending}
              onDragStart={() => setDraggedIndex(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => dropAt(index)}
              onDragEnd={() => setDraggedIndex(null)}
              className={draggedIndex === index ? "bg-muted/70" : undefined}
            >
              <td className="px-3 py-2 text-ink-muted">
                <span
                  aria-hidden="true"
                  className={canManage ? "mr-2 inline-block cursor-grab text-ink-muted" : "hidden"}
                  title="Drag to reorder"
                >
                  ⋮⋮
                </span>
                {index + 1}
              </td>
              <td className="px-3 py-2 font-mono text-xs">{stage.key}</td>
              <td className="px-3 py-2">{stage.label}</td>
              <td className="px-3 py-2 text-ink-muted">{stage.filter_group ?? "—"}</td>
              <td className="px-3 py-2 text-ink-muted">{stage.is_advanced ? "Yes" : "No"}</td>
              <td className="px-3 py-2">
                {canManage ? (
                  <div className="flex items-center justify-end gap-2">
                    <form action={movePipelineStage}>
                      <input type="hidden" name="id" value={stage.id} />
                      <input type="hidden" name="template_id" value={templateId} />
                      <input type="hidden" name="direction" value="up" />
                      <button
                        className="rounded border border-line px-2 py-1 text-xs font-semibold text-ink hover:border-brand-deep disabled:opacity-40"
                        type="submit"
                        disabled={index === 0 || isPending}
                        aria-label={`Move ${stage.label} up`}
                      >
                        ↑
                      </button>
                    </form>
                    <form action={movePipelineStage}>
                      <input type="hidden" name="id" value={stage.id} />
                      <input type="hidden" name="template_id" value={templateId} />
                      <input type="hidden" name="direction" value="down" />
                      <button
                        className="rounded border border-line px-2 py-1 text-xs font-semibold text-ink hover:border-brand-deep disabled:opacity-40"
                        type="submit"
                        disabled={index === orderedStages.length - 1 || isPending}
                        aria-label={`Move ${stage.label} down`}
                      >
                        ↓
                      </button>
                    </form>
                    <form action={deletePipelineStage}>
                      <input type="hidden" name="id" value={stage.id} />
                      <input type="hidden" name="template_id" value={templateId} />
                      <button className="text-xs font-semibold text-red-700 hover:underline" type="submit">
                        Delete
                      </button>
                    </form>
                  </div>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
