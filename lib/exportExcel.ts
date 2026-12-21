import * as XLSX from "xlsx";
// STATUS_NAMES is what lib/utils exports as STATUS_LABELS; taken from here so the
// export can be tested without loading the app's image assets
import { STATUS_NAMES as STATUS_LABELS } from "@/lib/claimStatus";
import { format } from "date-fns";

type ClaimRow = {
  refNumber?: string;
  status?: string;
  createdAt: string;
  updatedAt: string;
  description?: string;
  tpaName?: string;
  insuranceCompany?: string;
  assignee?: { id?: string; name?: string };
  dateOfAdmission?: string;
  dateOfDischarge?: string;
  diagnosis?: string;
  provisionalAmount?: string;
  actualQuotedAmount?: string;  // ← renamed
  totalBill?:string
  settlementAmount?: string;
  totalApproval?: string;
  deduction?: string;
  tds?: string;
  settlementDate?: string;
  updatedSettlementDate?: string;
  externalClaimNo?: string;
  transactionId?: string;
  // Decimal columns; the API serialises these as strings
  grossAmount?: string;
  discount?: string;
  coPay?: string;
  paidByInsured?: string;
  patient: {
    name?: string;
    hospital?: {
      name?: string;
    };
  };
};

// Settled, and the two later statuses only Larisha sees
const SETTLED_STATUSES = ["SETTLED", "INVOICE_RAISED", "INVOICE_SETTLED"];

/**
 * Exports the rows of /claims/export, so it inherits that
 * endpoint's masking: a hospital user's export shows "Settled" for an invoiced
 * claim, and Larisha's invoicing is in a separate table that is not in it.
 */
/** A money value as a number Excel can add up; text that is not a number is kept as it is. */
const money = (v: string | number | null | undefined) => {
  if (v === null || v === undefined || v === "") return "";
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : v;
};

const day = (v?: string) => (v ? format(new Date(v), "yyyy/MM/dd") : "");

/** One row of the Excel per claim. */
export function claimExportRows(claims: ClaimRow[], withStaff = true) {
  return claims.map((claim, index) => {
    const previousAmount = Number(money(claim.provisionalAmount)) || 0;
    const finalAmount = Number(money(claim.totalBill)) || 0;
    const increasedAmount = finalAmount - previousAmount;

    return {
      "Sr. No": index + 1,
      "Claim ID": claim.refNumber ?? "",
      "Claim No (External)": claim.externalClaimNo ?? "",
      "Patient Name": claim.patient?.name ?? "",
      "Hospital Name": claim.patient?.hospital?.name ?? "",
      Status: STATUS_LABELS[claim.status] ?? claim.status ?? "",
      "TPA Name": claim.tpaName ?? "",
      "Insurance Company": claim.insuranceCompany ?? "",
      // Larisha's own staff; hospitals are not told who works on a claim
      ...(withStaff && { "Staff Name": claim.assignee?.name ?? "" }),
      "Admission Date": claim.dateOfAdmission
        ? format(new Date(claim.dateOfAdmission), "yyyy/MM/dd") : "",
      "Discharge Date": claim.dateOfDischarge
        ? format(new Date(claim.dateOfDischarge), "yyyy/MM/dd") : "",
      "Diagnosis": claim.diagnosis ?? "",
      "Remark": claim.description ?? "",
      "Previous Amount": previousAmount || "",
      "Final Amount": finalAmount || "",

      //  Computed only in Excel
      "Increased Amount": finalAmount && previousAmount
        ? increasedAmount
        : "",

      "Final Approval": money(claim.totalApproval ?? claim.settlementAmount),
      "Settled Amount": SETTLED_STATUSES.includes(claim.status) ? money(claim.settlementAmount) : "",
      "Deduction": money(claim.deduction),
      "Discount": money(claim.discount),
      "Co-Pay": money(claim.coPay),
      "Paid by Insured": money(claim.paidByInsured),
      "Gross Amount": money(claim.grossAmount),
      "TDS": money(claim.tds),
      "Payment Date": day(claim.settlementDate),
      "Payment Updated Date": day(claim.updatedSettlementDate),
      "Transaction ID (UTR)": claim.transactionId ?? "",

      "Created Date": claim.createdAt
        ? format(new Date(claim.createdAt), "yyyy/MM/dd") : "",
      "Updated Date": claim.updatedAt
        ? format(new Date(claim.updatedAt), "yyyy/MM/dd") : "",
    };
  });
}

export function exportClaimsToExcel(
  claims: ClaimRow[],
  withStaff: boolean,
  fileName = "Claims_Report"
) {
  if (!claims || claims.length === 0) return;

  const rows = claimExportRows(claims, withStaff);
  const worksheet = XLSX.utils.json_to_sheet(rows);

  const colKeys = Object.keys(rows[0]);
  worksheet["!cols"] = colKeys.map((key) => {
    const maxLen = Math.max(
      key.length,
      ...rows.map((r) => String(r[key] ?? "").length)
    );
    return { wch: maxLen + 4 };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Claims");

  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}