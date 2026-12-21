"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft, Building2, IndianRupee } from "lucide-react";
import { toast } from "sonner";
import SidebarLayout from "@/components/SidebarLayout";
import LoadingOverlay from "@/components/LoadingOverlay";
import SearchSelect from "@/components/SearchSelect";
import { DatePicker2 } from "@/components/DatePicker2";
import { TextAreaField, TextField } from "@/components/Field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { apiMessage } from "@/lib/apiError";
import { amountProblem, cleanAmount, formatAmount } from "@/lib/claimMoney";
import { gstRateProblem, invoiceTotals } from "@/lib/invoiceTotals";
import { lastListUrl, useListUrl } from "@/lib/listUrl";
import { formatRaisedDate } from "@/lib/utils";
import { getUsersDropdown } from "@/services/users";
import { EligibleClaim, createInvoice, downloadInvoicePdf, getEligibleClaims, getInvoiceCompanies } from "@/services/invoices";

const DEFAULT_GST = "18";
const day = (value?: string | null) => (value ? formatRaisedDate(value) : "—");

/** Step 1 picks a hospital's settled claims, step 2 fills in the invoice. */
export default function NewInvoiceContent() {
  const router = useRouter();
  const { params, setParams } = useListUrl();
  const hospitalId = params.get("hospital") ?? "";
  const [hospitals, setHospitals] = useState([]);
  const [company, setCompany] = useState<{ companies: string[]; address: string; phone: string } | null>(null);
  const [claims, setClaims] = useState<EligibleClaim[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filling, setFilling] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    companyName: "",
    invoiceNumber: "",
    invoiceDate: new Date(),
    amount: "",
    withGst: true,
    gstRate: DEFAULT_GST,
    notes: "",
  });
  const set = (changes: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...changes }));

  useEffect(() => {
    getUsersDropdown("HOSPITAL")
      .then((res) => setHospitals(res.data))
      .catch((err) => console.error("Failed to fetch hospitals:", err));
    getInvoiceCompanies()
      .then((res) => setCompany(res.data))
      .catch((error) => toast.error(apiMessage(error, "Could not load the company names. Refresh the page.")));
  }, []);

  useEffect(() => {
    setSelected(new Set());
    setClaims(null);
    setFilling(false);
    if (!hospitalId) return;
    let stale = false; // the hospital was changed before this answer came
    setLoading(true);
    getEligibleClaims(hospitalId)
      .then((res) => !stale && setClaims(res.data))
      .catch((error) => !stale && toast.error(apiMessage(error, "Could not load the claims. Please try again.")))
      .finally(() => !stale && setLoading(false));
    return () => {
      stale = true;
      setLoading(false);
    };
  }, [hospitalId]);

  const hospitalName = hospitals.find((h) => h.id === hospitalId)?.name ?? "";
  const chosen = claims?.filter((c) => selected.has(c.id)) ?? [];
  const allSelected = Boolean(claims?.length) && chosen.length === claims.length;
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const rateProblem = form.withGst ? gstRateProblem(form.gstRate) : null;
  const totals = invoiceTotals(form.amount, form.withGst ? form.gstRate : "0");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.companyName) return toast.error("Select the company.");
    if (!form.invoiceNumber.trim()) return toast.error("Enter the invoice number.");
    if (!form.invoiceDate) return toast.error("Select the invoice date.");
    if (amountProblem(form.amount) || !(Number(cleanAmount(form.amount)) > 0)) return toast.error("Enter the invoice amount.");
    if (rateProblem) return toast.error(rateProblem);

    setLoading(true);
    try {
      const { data } = await createInvoice({
        hospitalUserId: hospitalId,
        claimIds: chosen.map((c) => c.id),
        companyName: form.companyName,
        invoiceNumber: form.invoiceNumber.trim(),
        invoiceDate: format(form.invoiceDate, "yyyy-MM-dd"),
        amount: Number(cleanAmount(form.amount)),
        ...(form.withGst && { gstRate: Number(cleanAmount(form.gstRate)) }),
        ...(form.notes.trim() && { notes: form.notes.trim() }),
      });
      toast.success(`Invoice ${data.invoiceNumber} created.`);
      // the invoice exists by now, so a failed download is only that
      await downloadInvoicePdf(data).catch(() => toast.error("Could not download the PDF. Use the PDF button in the list."));
      router.push("/invoices");
    } catch (error) {
      toast.error(apiMessage(error, "Could not create the invoice. Please try again."));
      setLoading(false);
    }
  };

  return (
    <SidebarLayout>
      {loading && <LoadingOverlay />}
      <div className="h-[calc(100vh-80px)] overflow-y-auto p-4">
        <div className="mx-auto max-w-6xl">
          <div className="mb-4 flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label={filling ? "Back to the claims" : "Back to invoices"}
              onClick={() => (filling ? setFilling(false) : router.push(lastListUrl("/invoices")))}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-lg font-semibold">Create Invoice</h1>
          </div>

          {!filling ? (
            <div className="rounded-xl bg-white p-4 pt-6 shadow-sm">
              <div className="max-w-md">
                <SearchSelect
                  label="Hospital"
                  required
                  Icon={Building2}
                  value={hospitalId}
                  onChange={(id) => setParams({ hospital: id })}
                  options={hospitals}
                />
              </div>

              {!hospitalId && <p className="mt-5 text-sm text-gray-600">Select a hospital to see its settled claims.</p>}
              {claims?.length === 0 && (
                <p className="mt-5 text-sm text-gray-600">This hospital has no settled claims left to invoice.</p>
              )}
              {claims?.length > 0 && (
                <>
                  <p className="mt-5 text-sm text-gray-600">Settled claims that are not on an invoice yet.</p>
                  <div className="mt-2 max-h-[calc(100vh-350px)] min-h-[200px] overflow-auto rounded-sm border">
                    <table className="min-w-full border-collapse text-sm">
                      <thead className="sticky top-0 z-10 bg-[#3E79D6] text-white">
                        <tr>
                          <th className="w-32 whitespace-nowrap border px-3 py-2 text-left font-normal">
                            <label className="flex cursor-pointer items-center gap-2">
                              <Checkbox
                                className="bg-white"
                                checked={allSelected ? true : chosen.length ? "indeterminate" : false}
                                onCheckedChange={() => setSelected(allSelected ? new Set() : new Set(claims.map((c) => c.id)))}
                              />
                              Select All
                            </label>
                          </th>
                          {["Claim ID", "Patient Name", "Claim No (External)", "Admission", "Discharge", "Settled On"].map((h) => (
                            <th key={h} className="whitespace-nowrap border px-3 py-2 text-left font-normal">{h}</th>
                          ))}
                          <th className="whitespace-nowrap border px-3 py-2 text-right font-normal">Settled Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {claims.map((c) => (
                          <tr
                            key={c.id}
                            className={`cursor-pointer ${selected.has(c.id) ? "bg-[#F2F7FC]" : "hover:bg-gray-50"}`}
                            onClick={() => toggle(c.id)}
                          >
                            <td className="border px-3 py-2" onClick={(e) => e.stopPropagation()}>
                              <Checkbox aria-label={`Select ${c.refNumber}`} checked={selected.has(c.id)} onCheckedChange={() => toggle(c.id)} />
                            </td>
                            <td className="whitespace-nowrap border px-3 py-2">{c.refNumber}</td>
                            <td className="min-w-[160px] border px-3 py-2">{c.patient.name}</td>
                            <td className="border px-3 py-2">{c.externalClaimNo || "—"}</td>
                            <td className="whitespace-nowrap border px-3 py-2">{day(c.dateOfAdmission)}</td>
                            <td className="whitespace-nowrap border px-3 py-2">{day(c.dateOfDischarge)}</td>
                            <td className="whitespace-nowrap border px-3 py-2">{day(c.settlementDate)}</td>
                            <td className="whitespace-nowrap border px-3 py-2 text-right tabular-nums">{formatAmount(c.settlementAmount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm" aria-live="polite">
                      {chosen.length} of {claims.length} selected
                    </p>
                    <Button disabled={!chosen.length} onClick={() => setFilling(true)} className="bg-[#3E79D6] hover:bg-[#3368BD]">
                      Continue
                    </Button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="rounded-xl bg-white p-4 pt-6 shadow-sm">
              <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2 lg:grid-cols-3">
                <SearchSelect
                  label="Company"
                  required
                  value={form.companyName}
                  onChange={(companyName) => set({ companyName })}
                  options={(company?.companies ?? []).map((name) => ({ id: name, name }))}
                />
                <TextField
                  label="Invoice Number"
                  required
                  maxLength={50}
                  autoComplete="off"
                  value={form.invoiceNumber}
                  onChange={(e) => set({ invoiceNumber: e.target.value })}
                />
                <DatePicker2 label="Invoice Date" required date={form.invoiceDate} onChange={(invoiceDate) => set({ invoiceDate })} />
              </div>
              <div className="mt-5 grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">From</p>
                  <p className="font-medium">{form.companyName || "Select the company"}</p>
                  <p className="text-gray-600">{company?.address}</p>
                  <p className="text-gray-600">{company?.phone}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Bill to</p>
                  <p className="font-medium">{hospitalName}</p>
                </div>
              </div>

              <h2 className="mb-2 mt-6 text-sm font-semibold">
                {chosen.length} {chosen.length === 1 ? "claim" : "claims"} on this invoice
              </h2>
              <ul className="max-h-56 divide-y overflow-y-auto rounded-md border text-sm">
                {chosen.map((c) => (
                  <li key={c.id} className="flex flex-wrap justify-between gap-x-4 px-3 py-2">
                    <span className="min-w-0 break-words">
                      {c.refNumber}, {c.patient.name}
                    </span>
                    <span className="tabular-nums text-gray-600">Settled {formatAmount(c.settlementAmount)}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
                <div className="space-y-5">
                  <TextField
                    label="Invoice Amount"
                    required
                    Icon={IndianRupee}
                    inputMode="decimal"
                    autoComplete="off"
                    value={form.amount}
                    onChange={(e) => set({ amount: e.target.value })}
                    error={amountProblem(form.amount)}
                  />
                  <div className="flex items-start gap-4">
                    <label className="flex h-10 shrink-0 cursor-pointer items-center gap-2 text-sm">
                      <Checkbox checked={form.withGst} onCheckedChange={(checked) => set({ withGst: checked === true })} />
                      Add GST
                    </label>
                    {form.withGst && (
                      <TextField
                        label="GST Rate"
                        inputMode="decimal"
                        fieldClassName="max-w-[140px]"
                        value={form.gstRate}
                        onChange={(e) => set({ gstRate: e.target.value.trim() })}
                        error={rateProblem}
                        end={<span className="text-sm text-gray-500">%</span>}
                      />
                    )}
                  </div>
                </div>
                <dl className="h-fit space-y-2 rounded-md bg-[#F2F7FC] p-4 text-sm" aria-live="polite">
                  <Row label="Invoice amount" value={totals.amount} />
                  {form.withGst && <Row label={`GST (${form.gstRate || 0}%)`} value={totals.gst} />}
                  <div className="border-t border-[#C5D5EC] pt-2 text-base font-semibold">
                    <Row label="Total amount" value={totals.total} />
                  </div>
                </dl>
              </div>

              <TextAreaField
                fieldClassName="mt-6"
                label="Notes"
                maxLength={1000}
                value={form.notes}
                onChange={(e) => set({ notes: e.target.value })}
              />

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setFilling(false)}>
                  Back
                </Button>
                <Button type="submit" disabled={loading} className="bg-[#3E79D6] hover:bg-[#3368BD]">
                  Create Invoice
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}

const Row = ({ label, value }: { label: string; value: number }) => (
  <div className="flex justify-between gap-4">
    <dt>{label}</dt>
    <dd className="tabular-nums">{formatAmount(value)}</dd>
  </div>
);
