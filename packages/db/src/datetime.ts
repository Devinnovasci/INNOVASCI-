/**
 * Conversion between `timestamptz` values and `<input type="datetime-local">`
 * values.
 *
 * `datetime-local` has no timezone, so a value must be formatted and parsed in
 * the same timezone. Formatting a UTC instant by slicing the ISO string and then
 * parsing the same text as local time shifts the instant by the runtime offset on
 * every save, which silently moves `publish_at` into the future and
 * `unpublish_at` into the past until published content drops out of its publish
 * window. Both helpers below use the runtime timezone, so a round trip is exact.
 *
 * Pure module: no database, no React, no environment access.
 */

const DATE_TIME_LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Format an ISO instant for a `datetime-local` input. Empty when unparseable. */
export function toDateTimeLocalValue(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Parse a `datetime-local` input value as local time. Null when empty or invalid. */
export function fromDateTimeLocalValue(value: string | null | undefined): string | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;
  const match = DATE_TIME_LOCAL.exec(raw);
  if (!match) return null;
  const [, year, month, day, hour, minute, second] = match;
  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    second ? Number(second) : 0,
    0,
  );
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}
