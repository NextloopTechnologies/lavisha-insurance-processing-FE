/** The amounts asked for on discharge; settlement shows them again and adds its own. */
export const DISCHARGE_AMOUNTS = {
  totalBill: "Final Bill",
  totalApproval: "Final Approval",
  discount: "Discount",
  deduction: "Deduction",
  coPay: "Co-Pay",
  paidByInsured: "Paid by Insured",
} as const;

export const SETTLEMENT_AMOUNTS = {
  ...DISCHARGE_AMOUNTS,
  settlementAmount: "Settled Amount",
  tds: "TDS",
} as const;

export type AmountField = keyof typeof SETTLEMENT_AMOUNTS;
export type AmountInputs = Partial<Record<AmountField, string>>;

/** Columns the API takes as numbers; the others are text columns. */
const NUMBER_FIELDS: AmountField[] = ["discount", "coPay", "paidByInsured"];
export const MAX_TDS_PERCENT = 10;

/** "₹ 1,20,000" -> "120000" */
export const cleanAmount = (value: unknown): string => String(value ?? "").replace(/[,\s\u20B9]/g, "");

/** What is wrong with a typed amount, or null. Blank is fine. */
export function amountProblem(value: unknown): string | null {
  const text = cleanAmount(value);
  if (text === "") return null;
  if (/^-/.test(text)) return "The amount cannot be negative";
  if (!/^\d+(\.\d*)?$/.test(text)) return "Enter a number";
  if (/\.\d{3,}$/.test(text)) return "Use at most 2 decimal places";
  if (Number(text) >= 1e10) return "The amount is too large";
  return null;
}

const paise = (value: unknown): number | null => {
  const text = cleanAmount(value);
  return text === "" || amountProblem(value) ? null : Math.round(Number(text) * 100);
};

/** Gross = settled + TDS; blank until there is a settled amount. */
export function grossAmount(settled: unknown, tds: unknown): string {
  const s = paise(settled);
  return s === null ? "" : String((s + (paise(tds) ?? 0)) / 100);
}

export function tdsProblem(settled: unknown, tds: unknown): string | null {
  const t = paise(tds);
  if (!t) return amountProblem(tds);
  const s = paise(settled);
  if (s === null) return "Enter the settled amount first";
  return t * 100 > (s + t) * MAX_TDS_PERCENT ? `TDS can be at most ${MAX_TDS_PERCENT}% of the gross amount` : null;
}

const stored = (claim: any, field: AmountField): string => claim?.[field]?.toString() ?? "";

/** The discharge amounts of a claim, for the form. */
export const dischargeInputs = (claim: any): AmountInputs =>
  Object.fromEntries(Object.keys(DISCHARGE_AMOUNTS).map((f) => [f, stored(claim, f as AmountField)]));

/**
 * The settlement amounts of a claim, for the form. A settled claim starts from
 * the settled amount it holds, so that saving something else leaves it alone.
 */
export function settlementInputs(claim: any): AmountInputs {
  const settledBefore = ["SETTLED", "INVOICE_RAISED", "INVOICE_SETTLED"].includes(claim?.status);
  return {
    ...dischargeInputs(claim),
    settlementAmount: (settledBefore && stored(claim, "settlementAmount")) || (claim?.netAmount?.toString() ?? ""),
    tds: stored(claim, "tds"),
  };
}

/**
 * What is wrong with the amounts, by field. What the claim already holds is left
 * alone: older claims have text or a higher TDS in them, and that must not stop
 * someone from saving the rest of the form.
 */
export function amountProblems(inputs: AmountInputs, claim: any, labels: Partial<Record<AmountField, string>>) {
  const changed = (field: AmountField) => cleanAmount(inputs[field]) !== cleanAmount(stored(claim, field));
  const problems: Partial<Record<AmountField, string>> = {};
  for (const field of Object.keys(labels) as AmountField[]) {
    const problem =
      field === "tds"
        ? (changed("tds") || changed("settlementAmount")) && tdsProblem(inputs.settlementAmount, inputs.tds)
        : changed(field) && amountProblem(inputs[field]);
    if (problem) problems[field] = problem;
  }
  return problems;
}

/** The amounts that differ from the claim, in the types the API takes. */
export function changedAmounts(inputs: AmountInputs, claim: any, labels: Record<string, string>) {
  const payload: Record<string, string | number | null> = {};
  for (const field of Object.keys(labels) as AmountField[]) {
    const text = cleanAmount(inputs[field]);
    if (text === cleanAmount(stored(claim, field))) continue;
    payload[field] = NUMBER_FIELDS.includes(field) ? (text === "" ? null : Number(text)) : text;
  }
  return payload;
}

/** "₹ 12,34,567.50"; text that is not an amount is shown as it is. */
export function formatAmount(value: unknown): string {
  const text = cleanAmount(value);
  if (text === "") return "—";
  const n = Number(text);
  return Number.isFinite(n) ? `₹ ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : String(value);
}
