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
  [StatusType.CASHLESS_NOT_UTILIZED]: "Cashless Not Utilized",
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
  [StatusType.APPROVED]: [
    StatusType.DISCHARGE_INITIATED,
    StatusType.ENHANCEMENT,
    StatusType.QUERIED,
    StatusType.CASHLESS_NOT_UTILIZED,
  ],
  [StatusType.DISCHARGE_INITIATED]: [StatusType.DISCHARGE_SENT],
  [StatusType.DISCHARGE_SENT]: [StatusType.DISCHARGED],
  [StatusType.DISCHARGED]: [StatusType.SETTLEMENT_INITIATED],
  [StatusType.SETTLEMENT_INITIATED]: [StatusType.SETTLED],
  // the Invoices screen moves settled claims on
  [StatusType.SETTLED]: [],
  // only for claims invoiced one by one before that screen; an invoice moves its own claims
  [StatusType.INVOICE_RAISED]: [StatusType.INVOICE_SETTLED],
  [StatusType.INVOICE_SETTLED]: [],
  [StatusType.CASHLESS_NOT_UTILIZED]: [],
  // a loaded claim with no known status: it moves on once the outcome is known
  [StatusType.NOT_AVAILABLE]: [StatusType.SETTLED, StatusType.QUERIED, StatusType.DENIED],
};

/** The current status followed by the statuses it can move to. */
export function statusChoices(current: string): StatusType[] {
  if (!(current in NEXT_STATUSES)) return [];
  return [current as StatusType, ...NEXT_STATUSES[current as StatusType]];
}
