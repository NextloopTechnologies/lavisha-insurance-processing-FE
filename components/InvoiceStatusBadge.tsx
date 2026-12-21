import type { InvoiceStatus } from "@/services/invoices";

const STYLES: Record<InvoiceStatus, string> = {
  UNPAID: "bg-amber-100 text-amber-900",
  PAID: "bg-green-100 text-green-800",
  CANCELLED: "bg-gray-200 text-gray-700",
};
export const INVOICE_STATUS_NAMES: Record<InvoiceStatus, string> = { UNPAID: "Unpaid", PAID: "Paid", CANCELLED: "Cancelled" };

export default function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STYLES[status]}`}>
      {INVOICE_STATUS_NAMES[status]}
    </span>
  );
}
