import { StatusType } from "@/types/claims";

// Pre-auth -> query -> discharge -> settlement (requirement #13); enhancement after approval.
// Larisha's own invoicing follows settlement and is hidden from hospital users.

/** Display names. DISCHARGED is "Discharge Approved". */
export const STATUS_NAMES: Record<StatusType, string> = {
  [StatusType.DRAFT]: "Draft",
  [StatusType.PENDING]: "Pre-Auth Pending",
  [StatusType.SENT_TO_TPA]: "Pre-Auth Sent to TPA",
  [StatusType.APPROVED]: "Pre-Auth Approved",
  [StatusType.QUERIED]: "Query",
  [StatusType.QUERY_REPLY_SENT]: "Query Reply Sent",
  [StatusType.ENHANCEMENT]: "Enhancement",
  [StatusType.DENIED]: "Pre-Auth Denied",
  [StatusType.DISCHARGE_INITIATED]: "Discharge Initiated",
  [StatusType.DISCHARGE_SENT]: "Discharge Sent",
  [StatusType.DISCHARGED]: "Discharge Approved",
  [StatusType.SETTLEMENT_INITIATED]: "Settlement Initiated",
  [StatusType.SETTLED]: "Settled",
  [StatusType.INVOICE_RAISED]: "Invoice Raised",
  [StatusType.INVOICE_SETTLED]: "Invoice Settled",
  [StatusType.NOT_AVAILABLE]: "Not Available",
};

/**
 * Larisha's own invoicing, which hospitals are not shown. The API is what
 * enforces it -- it masks these to SETTLED on reads and refuses them on writes.
 * This list is only so the UI does not offer a hospital user a status the API
 * would reject.
 */
export const LARISHA_ONLY_STATUSES: StatusType[] = [
  StatusType.INVOICE_RAISED,
  StatusType.INVOICE_SETTLED,
];

export const isLarishaOnlyStatus = (status: string): boolean =>
  LARISHA_ONLY_STATUSES.includes(status as StatusType);

/** Where a claim can go next from each status. */
export const NEXT_STATUSES: Record<StatusType, StatusType[]> = {
  [StatusType.DRAFT]: [StatusType.PENDING],
  [StatusType.PENDING]: [StatusType.SENT_TO_TPA],
  [StatusType.SENT_TO_TPA]: [StatusType.APPROVED, StatusType.QUERIED, StatusType.DENIED],
  [StatusType.QUERIED]: [StatusType.QUERY_REPLY_SENT],
  [StatusType.QUERY_REPLY_SENT]: [StatusType.APPROVED, StatusType.QUERIED, StatusType.DENIED],
  [StatusType.DENIED]: [StatusType.APPROVED], // TPA reverses a denial
  [StatusType.ENHANCEMENT]: [StatusType.APPROVED, StatusType.QUERIED, StatusType.DENIED],
  [StatusType.APPROVED]: [StatusType.DISCHARGE_INITIATED, StatusType.ENHANCEMENT, StatusType.QUERIED],
  [StatusType.DISCHARGE_INITIATED]: [StatusType.DISCHARGE_SENT],
  [StatusType.DISCHARGE_SENT]: [StatusType.DISCHARGED],
  [StatusType.DISCHARGED]: [StatusType.SETTLEMENT_INITIATED],
  [StatusType.SETTLEMENT_INITIATED]: [StatusType.SETTLED],
  [StatusType.SETTLED]: [StatusType.INVOICE_RAISED],
  [StatusType.INVOICE_RAISED]: [StatusType.INVOICE_SETTLED],
  [StatusType.INVOICE_SETTLED]: [],
  // a loaded claim with no known status: it moves on once the outcome is known
  [StatusType.NOT_AVAILABLE]: [StatusType.SETTLED, StatusType.QUERIED, StatusType.DENIED],
};

/** The current status followed by the statuses it can move to. */
export function statusChoices(current: string): StatusType[] {
  if (!(current in NEXT_STATUSES)) return [];
  return [current as StatusType, ...NEXT_STATUSES[current as StatusType]];
}

/**
 * Claim money columns that are Decimal on the API, not the legacy String?
 * columns beside them. The API validates these with @IsNumber(), and the global
 * ValidationPipe does not coerce, so a form's string has to be converted or
 * left out -- sending "" or "1,200" is a 400.
 */
export const DECIMAL_MONEY_FIELDS = [
  "discount",
  "coPay",
  "paidByInsured",
  "grossAmount",
  "netAmount",
] as const;

/** Human labels for the Decimal money fields, for form placeholders and errors. */
export const DECIMAL_MONEY_LABELS: Record<string, string> = {
  discount: "Discount",
  coPay: "Co-Pay",
  paidByInsured: "Paid by Insured",
  grossAmount: "Gross Amount",
  netAmount: "Net Amount",
};

/**
 * Converts the Decimal money fields of a form to numbers, dropping any left
 * blank and reporting any that are not a number. Commas, spaces and a rupee
 * sign are stripped: the client's own data is written "1,20,000" and a user
 * will type it that way.
 */
export function decimalMoneyPayload(inputs: Record<string, any>): {
  payload: Record<string, number>;
  invalid: string[];
} {
  const payload: Record<string, number> = {};
  const invalid: string[] = [];

  for (const field of DECIMAL_MONEY_FIELDS) {
    const raw = inputs[field];
    if (raw === null || raw === undefined) continue;
    const cleaned = String(raw).replace(/[,\s\u20B9]/g, "");
    if (cleaned === "") continue;
    const value = Number(cleaned);
    if (!Number.isFinite(value)) {
      invalid.push(DECIMAL_MONEY_LABELS[field] ?? field);
      continue;
    }
    payload[field] = value;
  }

  return { payload, invalid };
}
