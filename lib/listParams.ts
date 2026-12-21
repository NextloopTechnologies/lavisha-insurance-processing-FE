/** The query string after `changes`; an empty value removes its key. */
export function withParams(current: string, changes: Record<string, string | number | null | undefined>): string {
  const params = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === undefined || value === "") params.delete(key);
    else params.set(key, String(value));
  }
  return params.toString();
}

/** Page number from the URL; anything that is not a page is page 1. */
export const pageFrom = (value: string | null): number => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : 1;
};
