/** The query string after `changes`; an empty value removes its key. */
export function withParams(current: string, changes: Record<string, string | number | null | undefined>): string {
  const params = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === undefined || value === "") params.delete(key);
    else params.set(key, String(value));
  }
  return params.toString();
}

/** A yyyy-MM-dd date from the URL, or "" when it is not one. */
export const dateFrom = (value: string | null): string => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return "";
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : "";
};

/** The values of a comma-separated list in the URL that are in `known`. */
export const listFrom = (value: string | null, known: string[]): string[] =>
  (value ?? "").split(",").filter((v) => known.includes(v));

/** Page number from the URL; anything that is not a page is page 1. */
export const pageFrom = (value: string | null): number => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : 1;
};
