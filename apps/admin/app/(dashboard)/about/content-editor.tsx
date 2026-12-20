"use client";

import { useId, useRef, useState } from "react";
import { ABOUT_DATA_DRIVEN_TYPES, ABOUT_FIELD_GUIDE, exampleFor } from "@innovasci/db/about-content";

const DATA_DRIVEN = new Set<string>(ABOUT_DATA_DRIVEN_TYPES);

export function ContentEditor({
  sectionType,
  defaultValue,
  disabled = false,
}: {
  sectionType: string;
  defaultValue: string;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const guideId = useId();
  const [message, setMessage] = useState<string | null>(null);
  const dataDriven = DATA_DRIVEN.has(sectionType);
  const guide = ABOUT_FIELD_GUIDE[sectionType];
  const example = exampleFor(sectionType);
  const hasExample = Object.keys(example).length > 0;

  function insertExample() {
    if (!ref.current) return;
    ref.current.value = JSON.stringify(example, null, 2);
    setMessage("Example inserted. Replace the placeholder text, then save.");
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Content JSON
        </p>
        {hasExample && !disabled ? (
          <button
            type="button"
            onClick={insertExample}
            className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand-deep"
          >
            Insert example
          </button>
        ) : null}
      </div>
      {guide ? (
        <p id={guideId} className="text-xs leading-relaxed text-ink-muted">
          Fields: {guide}
        </p>
      ) : null}
      {dataDriven ? (
        <p className="rounded-md border border-line bg-muted px-3 py-2 text-xs leading-relaxed text-ink-muted">
          This section does not read Content JSON. It is built from its own records, which are edited in the
          sections below (or in their own module, as the note beside the section says). Content JSON is kept
          for compatibility and is not shown publicly.
        </p>
      ) : null}
      <textarea
        ref={ref}
        className="w-full rounded-md border border-line bg-white px-3 py-2 font-mono text-sm text-ink"
        name="content"
        rows={10}
        defaultValue={defaultValue}
        disabled={disabled}
        aria-label="Content JSON"
        aria-describedby={guide ? guideId : undefined}
        spellCheck={false}
      />
      {message ? (
        <p role="status" className="text-xs text-brand-deep">
          {message}
        </p>
      ) : null}
    </div>
  );
}
