"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Plus } from "lucide-react";
import { toast } from "sonner";
import SidebarLayout from "@/components/SidebarLayout";
import LoadingOverlay from "@/components/LoadingOverlay";
import DeletePopup from "@/components/DeletePopup";
import Pagination from "@/components/Pagination";
import SearchSelect from "@/components/SearchSelect";
import InvoiceStatusBadge, { INVOICE_STATUS_NAMES } from "@/components/InvoiceStatusBadge";
import { Button } from "@/components/ui/button";
import { apiMessage } from "@/lib/apiError";
import { formatAmount } from "@/lib/claimMoney";
import { useListUrl } from "@/lib/listUrl";
import { formatRaisedDate } from "@/lib/utils";
import { getUsersDropdown } from "@/services/users";
import {
  Invoice,
  InvoiceStatus,
  downloadInvoiceExcel,
  downloadInvoicePdf,
  getInvoices,
  updateInvoiceStatus,
} from "@/services/invoices";

const PAGE_SIZE = 10;
const HEADERS = ["Invoice Number", "Company", "Hospital", "Date", "Claims", "Total Amount", "Status", "Download", "Action"];
const STATUSES = Object.entries(INVOICE_STATUS_NAMES).map(([id, name]) => ({ id, name }));

export default function InvoicesContent() {
  const router = useRouter();
  const { params, page, setPage, setParams } = useListUrl();
  const hospital = params.get("hospital") ?? "";
  const status = params.get("status") ?? "";
  const [hospitals, setHospitals] = useState([]);
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState<Invoice | null>(null);
  const latestRequest = useRef(0);

  useEffect(() => {
    getUsersDropdown("HOSPITAL")
      .then((res) => setHospitals(res.data))
      .catch((err) => console.error("Failed to fetch hospitals:", err));
  }, []);

  const fetchInvoices = async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    try {
      const { data } = await getInvoices({
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        ...(hospital && { hospitalUserId: hospital }),
        ...(status && { status }),
      });
      if (request !== latestRequest.current) return;
      const total = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
      setInvoices(data.data);
      setPages(total);
      if (page > total) setPage(total);
    } catch (error) {
      if (request === latestRequest.current) toast.error(apiMessage(error, "Could not load the invoices. Please try again."));
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  };
  useEffect(() => {
    fetchInvoices();
  }, [page, hospital, status]);

  const changeStatus = async (invoice: Invoice, next: InvoiceStatus) => {
    setLoading(true);
    try {
      await updateInvoiceStatus(invoice.id, next);
      toast.success(`Invoice ${invoice.invoiceNumber} is now ${INVOICE_STATUS_NAMES[next].toLowerCase()}.`);
    } catch (error) {
      toast.error(apiMessage(error, "Could not update the invoice. Please try again."));
    }
    fetchInvoices();
  };

  const download = async (run: () => Promise<void>) => {
    setLoading(true);
    try {
      await run();
    } catch {
      toast.error("Could not download the file. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SidebarLayout>
      {loading && <LoadingOverlay />}
      <div className="min-h-[calc(100vh-75px)] p-4">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4 pt-2">
          <div className="flex w-full flex-wrap gap-4 sm:w-auto">
            <div className="w-full sm:w-64">
              <SearchSelect
                label="Hospital"
                allLabel="All Hospitals"
                value={hospital}
                onChange={(id) => setParams({ hospital: id })}
                options={hospitals}
              />
            </div>
            <div className="w-full sm:w-44">
              <SearchSelect
                label="Status"
                allLabel="All"
                value={status}
                onChange={(id) => setParams({ status: id })}
                options={STATUSES}
              />
            </div>
          </div>
          <Button
            onClick={() => router.push(hospital ? `/invoices/new?hospital=${hospital}` : "/invoices/new")}
            className="cursor-pointer rounded-sm bg-[#3E79D6] text-white hover:bg-[#3368BD]"
          >
            <Plus className="h-4 w-4" /> Create Invoice
          </Button>
        </div>

        <div className="overflow-auto rounded-sm border bg-white" style={{ height: "calc(100vh - 225px)" }}>
          <table className="min-w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-[#3E79D6] text-white">
              <tr>
                {HEADERS.map((h) => (
                  <th key={h} className={`whitespace-nowrap border px-3 py-2 font-normal ${h === "Total Amount" || h === "Claims" ? "text-right" : "text-left"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoices?.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-gray-50">
                  <td className="border px-3 py-2 font-medium">{invoice.invoiceNumber}</td>
                  <td className="min-w-[150px] border px-3 py-2">{invoice.companyName}</td>
                  <td className="min-w-[140px] border px-3 py-2">{invoice.hospitalName}</td>
                  <td className="whitespace-nowrap border px-3 py-2">{formatRaisedDate(invoice.invoiceDate)}</td>
                  <td className="border px-3 py-2 text-right tabular-nums">{invoice._count.claims}</td>
                  <td className="whitespace-nowrap border px-3 py-2 text-right tabular-nums">{formatAmount(invoice.totalAmount)}</td>
                  <td className="border px-3 py-2">
                    <InvoiceStatusBadge status={invoice.status} />
                  </td>
                  <td className="border px-3 py-2">
                    <div className="flex w-fit flex-col gap-1.5">
                      <Button size="sm" variant="outline" aria-label={`Download PDF of invoice ${invoice.invoiceNumber}`} onClick={() => download(() => downloadInvoicePdf(invoice))}>
                        <Download className="h-3.5 w-3.5" /> PDF
                      </Button>
                      <Button size="sm" variant="outline" aria-label={`Download Excel of invoice ${invoice.invoiceNumber}`} onClick={() => download(() => downloadInvoiceExcel(invoice))}>
                        <Download className="h-3.5 w-3.5" /> Excel
                      </Button>
                    </div>
                  </td>
                  <td className="border px-3 py-2">
                    <div className="flex w-fit flex-col gap-1.5">
                      {invoice.status === "UNPAID" && (
                        <>
                          <Button size="sm" className="bg-[#3E79D6] hover:bg-[#3368BD]" onClick={() => changeStatus(invoice, "PAID")}>
                            Mark as Paid
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setCancelling(invoice)}>
                            Cancel Invoice
                          </Button>
                        </>
                      )}
                      {invoice.status === "PAID" && (
                        <Button size="sm" variant="outline" onClick={() => changeStatus(invoice, "UNPAID")}>
                          Mark as Unpaid
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {invoices?.length === 0 && (
            <p className="p-10 text-center text-sm text-gray-600">
              {hospital || status ? "No invoices match these filters." : "No invoices yet. Create one from a hospital's settled claims."}
            </p>
          )}
        </div>
        <Pagination page={page} totalPages={pages} setPage={setPage} />
      </div>

      <DeletePopup
        open={Boolean(cancelling)}
        onOpenChange={() => setCancelling(null)}
        onConfirm={() => {
          const invoice = cancelling;
          setCancelling(null);
          changeStatus(invoice, "CANCELLED");
        }}
        imageSrc={null}
        title={`Cancel invoice ${cancelling?.invoiceNumber}? Its claims go back to Settled and can be invoiced again. This cannot be undone.`}
        confirmText="Cancel Invoice"
        cancelText="Keep Invoice"
      />
    </SidebarLayout>
  );
}
