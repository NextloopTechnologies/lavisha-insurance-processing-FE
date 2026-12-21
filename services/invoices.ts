import api from "@/lib/axios";
import { downloadFile } from "./download";

export type InvoiceStatus = "UNPAID" | "PAID" | "CANCELLED";

/** Larisha only; the API answers 403 to hospital users. Amounts come back as strings. */
export type Invoice = {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  companyName: string;
  hospitalName: string;
  totalAmount: string;
  status: InvoiceStatus;
  _count: { claims: number };
};

export type EligibleClaim = {
  id: string;
  refNumber: string;
  externalClaimNo?: string | null;
  dateOfAdmission?: string | null;
  dateOfDischarge?: string | null;
  settlementDate?: string | null;
  settlementAmount?: string | null;
  patient: { name: string };
};

export type NewInvoice = {
  hospitalUserId: string;
  claimIds: string[];
  companyName: string;
  invoiceNumber: string;
  invoiceDate: string;
  amount: number;
  gstRate?: number;
  notes?: string;
};

export const getInvoices = (params: { skip: number; take: number; hospitalUserId?: string; status?: string }) =>
  api.get<{ total: number; data: Invoice[] }>("/invoices", { params });
export const getInvoiceCompanies = () =>
  api.get<{ companies: string[]; address: string; phone: string }>("/invoices/companies");
export const getEligibleClaims = (hospitalUserId: string) =>
  api.get<EligibleClaim[]>("/invoices/eligible-claims", { params: { hospitalUserId } });
export const createInvoice = (data: NewInvoice) => api.post("/invoices", data);
export const updateInvoiceStatus = (id: string, status: InvoiceStatus) =>
  api.patch(`/invoices/${id}/status`, { status });

const fileName = (invoiceNumber: string) => invoiceNumber.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "download";
export const downloadInvoicePdf = (invoice: { id: string; invoiceNumber: string }) =>
  downloadFile(`/invoices/${invoice.id}/pdf`, `Invoice-${fileName(invoice.invoiceNumber)}.pdf`);
export const downloadInvoiceExcel = (invoice: { id: string; invoiceNumber: string }) =>
  downloadFile(`/invoices/${invoice.id}/excel`, `Invoice-${fileName(invoice.invoiceNumber)}-claims.xlsx`);
