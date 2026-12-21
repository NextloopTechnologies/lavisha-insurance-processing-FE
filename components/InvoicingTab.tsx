"use client";

import { useEffect, useState } from "react";
import { IndianRupee } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DatePicker2 } from "@/components/DatePicker2";
import InputComponent from "@/components/InputComponent";
import LoadingOverlay from "@/components/LoadingOverlay";
import { getClaimBilling, updateClaimBilling } from "@/services/claimBilling";
import { formatRaisedDate } from "@/lib/utils";
import InvoiceStatusBadge from "@/components/InvoiceStatusBadge";
import { downloadInvoicePdf } from "@/services/invoices";

/**
 * Larisha's own invoicing against a settled claim: the invoice it is on, and
 * for claims invoiced on their own before the Invoices screen, what was recorded.
 *
 * Mounted only for a Larisha user, and self-contained on purpose: the billing
 * fields are never passed through PatientDetails or any other component a
 * hospital user's tabs render, so there is no path by which a render-condition
 * slip could put them on a hospital's screen. The API guards the two routes
 * this calls with CLAIM_BILLING_*, which is what actually enforces it.
 */
export default function InvoicingTab({
  refNumber,
  invoices = [],
  readOnly = false,
}: {
  refNumber: string;
  invoices?: { invoice: any }[];
  readOnly?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [billing, setBilling] = useState<any>(null);
  const [form, setForm] = useState({
    invoiceRaisedDate: "",
    invoiceAmount: "",
    invoiceReceivedAmount: "",
    invoiceSettleDate: "",
  });

  const formFrom = (data: any) => ({
    invoiceRaisedDate: data?.invoiceRaisedDate ?? "",
    // the API sends its Decimal columns as strings
    invoiceAmount: data?.invoiceAmount?.toString() ?? "",
    invoiceReceivedAmount: data?.invoiceReceivedAmount?.toString() ?? "",
    invoiceSettleDate: data?.invoiceSettleDate ?? "",
  });

  const fetchBilling = async () => {
    setLoading(true);
    try {
      const res = await getClaimBilling(refNumber);
      // 200 with a null body means no invoicing recorded yet
      setBilling(res?.data ?? null);
      setForm(formFrom(res?.data));
    } catch (err) {
      console.error("Failed to fetch invoicing:", err);
      toast.error("Could not load invoicing for this claim.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (refNumber) fetchBilling();
  }, [refNumber]);

  const handleSave = async () => {
    const invoiced = form.invoiceAmount.trim();
    const amount = form.invoiceReceivedAmount.trim();
    if (invoiced !== "" && Number.isNaN(Number(invoiced))) {
      toast.error("Invoice amount must be a number.");
      return;
    }
    if (amount !== "" && Number.isNaN(Number(amount))) {
      toast.error("Received amount must be a number.");
      return;
    }
    if (form.invoiceRaisedDate && form.invoiceSettleDate) {
      if (new Date(form.invoiceSettleDate) < new Date(form.invoiceRaisedDate)) {
        toast.error("Invoice cannot be settled before it was raised.");
        return;
      }
    }

    setLoading(true);
    try {
      // only send what was filled in; the API treats every field as optional
      const payload: Record<string, unknown> = {};
      if (form.invoiceRaisedDate) payload.invoiceRaisedDate = form.invoiceRaisedDate;
      if (invoiced !== "") payload.invoiceAmount = Number(invoiced);
      if (amount !== "") payload.invoiceReceivedAmount = Number(amount);
      if (form.invoiceSettleDate) payload.invoiceSettleDate = form.invoiceSettleDate;

      const res = await updateClaimBilling(refNumber, payload);
      if (res?.status === 200) {
        toast.success("Invoicing updated.");
        setBilling(res.data);
        setForm(formFrom(res.data));
        setEditing(false);
      }
    } catch (err) {
      console.error("Failed to update invoicing:", err);
      toast.error("Failed to update invoicing. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const money = (value: any) =>
    value === null || value === undefined || value === "" ? "—" : `₹ ${value}`;
  const day = (value: any) => (value ? formatRaisedDate(value) : "—");

  return (
    <div>
      {loading && <LoadingOverlay />}

      <div className="mb-4 flex items-start justify-between gap-4">
        <p className="text-xs text-gray-500">
          Larisha&apos;s own invoicing for this claim. Not shown to the hospital.
        </p>
        {!readOnly && !editing && billing && (
          <Button
            type="button"
            onClick={() => setEditing(true)}
            className="bg-[#3E79D6] text-white"
          >
            Edit Invoicing
          </Button>
        )}
      </div>

      {invoices.map(({ invoice }) => (
        <div key={invoice.id} className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border bg-white p-4">
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold">Invoice {invoice.invoiceNumber}</p>
            <p className="text-sm text-gray-600">
              {invoice.companyName}, {formatRaisedDate(invoice.invoiceDate)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <InvoiceStatusBadge status={invoice.status} />
            <Button
              type="button"
              variant="outline"
              onClick={() => downloadInvoicePdf(invoice).catch(() => toast.error("Could not download the invoice."))}
            >
              Download PDF
            </Button>
          </div>
        </div>
      ))}
      {!invoices.length && !billing && !loading && (
        <p className="rounded-md border bg-white p-4 text-sm text-gray-600">
          This claim is not on an invoice yet. Create one from the Invoices screen.
        </p>
      )}

      {editing ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <DatePicker2
              date={form.invoiceRaisedDate ? new Date(form.invoiceRaisedDate) : undefined}
              onChange={(date) =>
                setForm((prev) => ({
                  ...prev,
                  invoiceRaisedDate: date ? date.toISOString() : "",
                }))
              }
              label="Invoice Raised Date"
            />
            <InputComponent
              placeHolder="Invoice Amount"
              Icon={IndianRupee}
              value={form.invoiceAmount}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, invoiceAmount: e.target.value }))
              }
            />
            <InputComponent
              placeHolder="Invoice Received Amount"
              Icon={IndianRupee}
              value={form.invoiceReceivedAmount}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, invoiceReceivedAmount: e.target.value }))
              }
            />
            <DatePicker2
              date={form.invoiceSettleDate ? new Date(form.invoiceSettleDate) : undefined}
              onChange={(date) =>
                setForm((prev) => ({
                  ...prev,
                  invoiceSettleDate: date ? date.toISOString() : "",
                }))
              }
              label="Invoice Settle Date"
              disableBefore={
                form.invoiceRaisedDate ? new Date(form.invoiceRaisedDate) : undefined
              }
            />
          </div>
          <div className="mt-4 flex gap-2">
            <Button type="button" onClick={handleSave} className="bg-[#3E79D6] text-white">
              Save
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setForm(formFrom(billing));
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </>
      ) : billing && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Field label="Invoice Raised Date" value={day(billing?.invoiceRaisedDate)} />
          <Field label="Invoice Amount" value={money(billing?.invoiceAmount)} />
          <Field
            label="Invoice Received Amount"
            value={money(billing?.invoiceReceivedAmount)}
          />
          <Field label="Invoice Settle Date" value={day(billing?.invoiceSettleDate)} />
        </div>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-[#F2F7FC] p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-sm font-semibold text-black">{value}</p>
    </div>
  );
}
