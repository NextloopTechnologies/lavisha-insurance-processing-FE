import { amountProblem, cleanAmount } from "@/lib/claimMoney";

/** What is wrong with a GST rate, or null. */
export function gstRateProblem(rate: string): string | null {
  if (rate === "") return "Enter the GST rate";
  return amountProblem(rate) || Number(cleanAmount(rate)) > 100 ? "Enter a rate from 0 to 100" : null;
}

/** Shown while filling the form; the API works the same sums out again when it saves. */
export function invoiceTotals(amount: string, gstRate: string) {
  const base = amountProblem(amount) ? 0 : Math.round(Number(cleanAmount(amount)) * 100);
  const rate = gstRateProblem(gstRate) ? 0 : Math.round(Number(cleanAmount(gstRate)) * 100);
  const gst = Math.round((base * rate) / 10_000);
  return { amount: base / 100, gst: gst / 100, total: (base + gst) / 100 };
}
