/** The API's own message for a refused request, or `fallback` when there is none to show. */
export function apiMessage(error: any, fallback: string): string {
  const status = error?.response?.status;
  const message = error?.response?.data?.message;
  if (!(status >= 400 && status < 500)) return fallback;
  if (Array.isArray(message)) return message[0] ?? fallback;
  return typeof message === "string" && message ? message : fallback;
}
