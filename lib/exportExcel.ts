import * as XLSX from "xlsx";
import { STATUS_LABELS } from "@/lib/utils";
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
  externalClaimNo?: string;
  transactionId?: string;
  // Decimal columns; the API serialises these as strings
  grossAmount?: string;
  netAmount?: string;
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

/**
 * Exports exactly the rows the claims list returned, so it inherits that
 * endpoint's masking: a hospital user's export shows "Settled" for an invoiced
 * claim, and Larisha's invoicing is in a separate table that never appears in
 * a list payload at all.
 */
export function exportClaimsToExcel(
  claims: ClaimRow[],
  fileName = "Claims_Report"
) {
  if (!claims || claims.length === 0) return;

  const rows = claims.map((claim, index) => {
    const previousAmount = parseFloat(claim.provisionalAmount ?? "0") || 0;
    const finalAmount = parseFloat(claim.totalBill ?? "0") || 0;  // ← renamed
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
      "Assignee": claim.assignee?.name ?? "",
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

      "Gross Amount": claim.grossAmount ?? "",
      "Net Amount": claim.netAmount ?? "",
      "Discount": claim.discount ?? "",
      "Co-Pay": claim.coPay ?? "",
      "Paid by Insured": claim.paidByInsured ?? "",
      "Transaction ID (UTR)": claim.transactionId ?? "",

      "Created Date": claim.createdAt
        ? format(new Date(claim.createdAt), "yyyy/MM/dd") : "",
      "Updated Date": claim.updatedAt
        ? format(new Date(claim.updatedAt), "yyyy/MM/dd") : "",
    };
  });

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