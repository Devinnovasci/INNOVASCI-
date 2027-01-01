import { describe, expect, it } from "vitest";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "@innovasci/db/datetime";

describe("toDateTimeLocalValue", () => {
  it("returns an empty string for empty or unparseable input", () => {
    expect(toDateTimeLocalValue(null)).toBe("");
    expect(toDateTimeLocalValue(undefined)).toBe("");
    expect(toDateTimeLocalValue("")).toBe("");
    expect(toDateTimeLocalValue("not a date")).toBe("");
  });

  it("formats as a minute-precision local datetime", () => {
    expect(toDateTimeLocalValue("2026-03-01T10:00:00.000Z")).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  it("shows the local wall clock, not the UTC wall clock", () => {
    const iso = "2026-03-01T10:00:00.000Z";
    const local = new Date(iso);
    const expected = `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}-${String(local.getDate()).padStart(2, "0")}T${String(local.getHours()).padStart(2, "0")}:${String(local.getMinutes()).padStart(2, "0")}`;
    expect(toDateTimeLocalValue(iso)).toBe(expected);
  });
});

describe("fromDateTimeLocalValue", () => {
  it("returns null for empty or invalid input", () => {
    expect(fromDateTimeLocalValue("")).toBeNull();
    expect(fromDateTimeLocalValue(null)).toBeNull();
    expect(fromDateTimeLocalValue("2026-03-01")).toBeNull();
    expect(fromDateTimeLocalValue("tomorrow")).toBeNull();
  });

  it("interprets the value as local time", () => {
    const parsed = fromDateTimeLocalValue("2026-03-01T10:00");
    expect(parsed).not.toBeNull();
    const date = new Date(parsed as string);
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(2);
    expect(date.getDate()).toBe(1);
    expect(date.getHours()).toBe(10);
    expect(date.getMinutes()).toBe(0);
  });

  it("accepts an optional seconds component", () => {
    expect(fromDateTimeLocalValue("2026-03-01T10:00:30")).toBe(
      fromDateTimeLocalValue("2026-03-01T10:00")?.replace(":00.000Z", ":30.000Z"),
    );
  });
});

describe("datetime-local round trip", () => {
  const instants = [
    "2026-01-01T00:00:00.000Z",
    "2026-06-15T23:59:00.000Z",
    "2026-12-31T12:34:00.000Z",
    "2027-03-29T01:15:00.000Z",
  ];

  it("preserves the instant, so saving twice does not shift the publish window", () => {
    for (const iso of instants) {
      const once = fromDateTimeLocalValue(toDateTimeLocalValue(iso));
      const twice = fromDateTimeLocalValue(toDateTimeLocalValue(once));
      expect(once).toBe(iso);
      expect(twice).toBe(iso);
    }
  });

  it("is stable across repeated saves of the same row", () => {
    let value: string | null = "2026-06-15T23:59:00.000Z";
    const first = value;
    for (let save = 0; save < 5; save += 1) {
      value = fromDateTimeLocalValue(toDateTimeLocalValue(value));
    }
    expect(value).toBe(first);
  });
});
