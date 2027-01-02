"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";

const LENGTH = 6;
const EMPTY = " ";

function pad(value: string): string[] {
  return value.padEnd(LENGTH, EMPTY).slice(0, LENGTH).split("");
}

/**
 * Six separate digit boxes over one fixed-position code.
 *
 * The value keeps its positions (a blank box is a space), so editing the fourth
 * box never shifts the first three. Typing advances, backspace retreats, arrows
 * move, and a pasted or autofilled code fills every box at once.
 */
export function OtpField({
  value,
  onChange,
  disabled,
  invalid,
  describedBy,
  autoFocus = true,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  autoFocus?: boolean;
}) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const [focusIndex, setFocusIndex] = useState(0);
  const boxes = pad(value);

  useEffect(() => {
    if (autoFocus) inputs.current[0]?.focus();
  }, [autoFocus]);

  const commit = (next: string[]) => onChange(next.join(""));

  const focusAt = (index: number) => {
    const bounded = Math.min(Math.max(index, 0), LENGTH - 1);
    setFocusIndex(bounded);
    inputs.current[bounded]?.focus();
  };

  const fill = (start: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (clean === "") return;
    const next = [...boxes];
    for (let offset = 0; offset < clean.length && start + offset < LENGTH; offset += 1) {
      next[start + offset] = clean[offset] ?? EMPTY;
    }
    commit(next);
    const filled = start + clean.length;
    focusAt(filled < LENGTH ? filled : LENGTH - 1);
  };

  const handleChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (clean.length === 0) {
      const next = [...boxes];
      next[index] = EMPTY;
      commit(next);
      return;
    }
    if (clean.length > 1) {
      fill(index, clean);
      return;
    }
    const next = [...boxes];
    next[index] = clean;
    commit(next);
    if (index < LENGTH - 1) focusAt(index + 1);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    const filled = boxes[index] !== EMPTY;
    if (event.key === "Backspace") {
      const next = [...boxes];
      if (filled) {
        next[index] = EMPTY;
        commit(next);
        return;
      }
      event.preventDefault();
      next[Math.max(index - 1, 0)] = EMPTY;
      commit(next);
      focusAt(index - 1);
      return;
    }
    if (event.key === "Delete") {
      const next = [...boxes];
      next[index] = EMPTY;
      commit(next);
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusAt(index - 1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusAt(index + 1);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      focusAt(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      focusAt(LENGTH - 1);
    }
  };

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text");
    if (!/\d/.test(text)) return;
    event.preventDefault();
    fill(index, text);
  };

  return (
    <div
      role="group"
      aria-label="Six-digit authentication code"
      aria-describedby={describedBy}
      className="flex items-center gap-2 sm:gap-2.5"
    >
      {boxes.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputs.current[index] = element;
          }}
          value={digit === EMPTY ? "" : digit}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => handlePaste(index, event)}
          onFocus={(event) => {
            setFocusIndex(index);
            event.target.select();
          }}
          disabled={disabled}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          /* The first box accepts a full one-time-code autofill. */
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={LENGTH}
          aria-label={`Digit ${index + 1} of ${LENGTH}`}
          aria-invalid={invalid ? true : undefined}
          className={`h-14 w-full min-w-0 rounded-md border bg-white text-center font-mono text-2xl font-semibold tabular-nums text-ink transition-colors sm:h-16 ${
            invalid
              ? "border-danger-border bg-danger-surface text-danger"
              : focusIndex === index
                ? "border-brand-electric ring-2 ring-brand-electric/20 hover:border-brand-electric"
                : "border-line-strong hover:border-ink-subtle"
          } disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-subtle`}
        />
      ))}
    </div>
  );
}
