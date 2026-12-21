import api from "@/lib/axios";
import { downloadFile } from "./download";

export type ImportRow = {
  row: number;
  hospital: string;
  patient: string;
  externalClaimNo: string | null;
  status: string | null;
  errors: string[];
  inPortal: { refNumber: string; patient: string; hospital: string }[];
  inFile: number[];
  highlighted: boolean;
};
export type ImportCheck = { total: number; errorCount: number; highlightedCount: number; rows: ImportRow[] };

const form = (file: File, include?: number[]) => {
  const data = new FormData();
  data.append("file", file);
  if (include?.length) data.append("include", include.join(","));
  return data;
};
const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export const downloadSample = () => downloadFile("/claims/import/sample", "claims-upload-sample.xlsx");
/** Checks the file; nothing is saved. */
export const checkClaimsFile = (file: File) => api.post<ImportCheck>("/claims/import/check", form(file), multipart);
/** `include`: highlighted rows to add as well. */
export const importClaimsFile = (file: File, include: number[]) =>
  api.post<{ added: number; leftOut: number }>("/claims/import", form(file, include), multipart);
