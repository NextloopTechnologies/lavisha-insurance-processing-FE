import api from "@/lib/axios";
import { ParamValue } from "next/dist/server/request/params";

/**
 * Larisha's own invoicing against a claim. Kept off /claims on purpose: the API
 * guards these two routes with CLAIM_BILLING_READ / CLAIM_BILLING_UPDATE, which
 * only ADMIN and SUPER_ADMIN hold, so a hospital user gets a 403 here.
 *
 * Amounts come back as strings -- the API serialises its Decimal columns that way.
 */
export const getClaimBilling = (refNumber: ParamValue) =>
  api.get(`/claims/${refNumber}/billing`);

export const updateClaimBilling = (refNumber: ParamValue, data: any) =>
  api.put(`/claims/${refNumber}/billing`, data);
