export enum StatusType {
    DRAFT = 'DRAFT',
    PENDING = 'PENDING',
    SENT_TO_TPA = 'SENT_TO_TPA',
    QUERIED = 'QUERIED',
    QUERY_REPLY_SENT = 'QUERY_REPLY_SENT',
    DENIED = 'DENIED',
    APPROVED = 'APPROVED',
    ENHANCEMENT = 'ENHANCEMENT',
    DISCHARGE_INITIATED = 'DISCHARGE_INITIATED',
    DISCHARGE_SENT = 'DISCHARGE_SENT',
    DISCHARGED = 'DISCHARGED', // shown as "Discharge Approved"
    SETTLEMENT_INITIATED = 'SETTLEMENT_INITIATED',
    SETTLED = 'SETTLED',
    // Larisha's own invoicing, after the claim itself is settled. The API masks
    // both of these to SETTLED for hospital users, so a hospital never sees them.
    INVOICE_RAISED = 'INVOICE_RAISED',
    INVOICE_SETTLED = 'INVOICE_SETTLED',
    // approved, then the patient did not use the cashless facility; final
    CASHLESS_NOT_UTILIZED = 'CASHLESS_NOT_UTILIZED',
    // status not known, payment not received (historical claims from the load)
    NOT_AVAILABLE = 'NOT_AVAILABLE'
}

export type StatusMetaDataType = {
    name: string;
    icon: string;
    key: string;
}