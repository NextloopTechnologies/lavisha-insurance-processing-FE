import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DECIMAL_MONEY_FIELDS,
  LARISHA_ONLY_STATUSES,
  NEXT_STATUSES,
  STATUS_NAMES,
  decimalMoneyPayload,
  isLarishaOnlyStatus,
  statusChoices,
} from "@/lib/claimStatus";
import { StatusType } from "@/types/claims";

const names = (status: StatusType) => statusChoices(status).map((key) => STATUS_NAMES[key]);

describe("claim status flow (requirement #13)", () => {
  it("names follow the requirement document", () => {
    assert.equal(STATUS_NAMES.PENDING, "Pre-Auth Pending");
    assert.equal(STATUS_NAMES.ENHANCEMENT, "Enhancement");
    assert.equal(STATUS_NAMES.DISCHARGED, "Discharge Approved");
    assert.equal(STATUS_NAMES.SETTLEMENT_INITIATED, "Settlement Initiated");
  });

  it("every status has a name and a transition entry, and every target is a known status", () => {
    for (const key of Object.values(StatusType)) {
      assert.ok(STATUS_NAMES[key], `name for ${key}`);
      assert.ok(Array.isArray(NEXT_STATUSES[key]), `transitions for ${key}`);
      for (const to of NEXT_STATUSES[key]) assert.ok(STATUS_NAMES[to], `${key} -> ${to}`);
    }
  });

  it("offers the current status followed by its next steps", () => {
    assert.deepEqual(names(StatusType.PENDING), ["Pre-Auth Pending", "Pre-Auth Sent to TPA"]);
    assert.deepEqual(names(StatusType.SENT_TO_TPA), ["Pre-Auth Sent to TPA", "Pre-Auth Approved", "Query", "Pre-Auth Denied"]);
    assert.deepEqual(names(StatusType.QUERIED), ["Query", "Query Reply Sent"]);
    assert.deepEqual(names(StatusType.QUERY_REPLY_SENT), ["Query Reply Sent", "Pre-Auth Approved", "Query", "Pre-Auth Denied"]);
    assert.deepEqual(names(StatusType.DENIED), ["Pre-Auth Denied", "Pre-Auth Approved"]);
    assert.deepEqual(names(StatusType.ENHANCEMENT), ["Enhancement", "Pre-Auth Approved", "Query", "Pre-Auth Denied"]);
    assert.deepEqual(names(StatusType.APPROVED), ["Pre-Auth Approved", "Discharge Initiated", "Enhancement", "Query"]);
    assert.deepEqual(names(StatusType.DISCHARGE_INITIATED), ["Discharge Initiated", "Discharge Sent"]);
    assert.deepEqual(names(StatusType.DISCHARGED), ["Discharge Approved", "Settlement Initiated"]);
    assert.deepEqual(names(StatusType.SETTLED), ["Settled", "Invoice Raised"]);
    assert.deepEqual(names(StatusType.INVOICE_RAISED), ["Invoice Raised", "Invoice Settled"]);
    assert.deepEqual(names(StatusType.INVOICE_SETTLED), ["Invoice Settled"]);
  });

  it("returns nothing for an unknown status", () => {
    assert.deepEqual(statusChoices("NOT_A_STATUS"), []);
  });
});

describe("Larisha's invoicing statuses", () => {
  it("covers exactly the two invoicing statuses", () => {
    assert.deepEqual([...LARISHA_ONLY_STATUSES].sort(), [
      StatusType.INVOICE_RAISED,
      StatusType.INVOICE_SETTLED,
    ].sort());
  });

  it("marks no status a hospital is shown", () => {
    for (const key of Object.values(StatusType)) {
      if (key === StatusType.INVOICE_RAISED || key === StatusType.INVOICE_SETTLED) continue;
      assert.equal(isLarishaOnlyStatus(key), false, key);
    }
  });

  /**
   * statusChoices is deliberately role-blind -- getStatusVisibility is what
   * drops these for a hospital user, and the API refuses the write either way.
   * This pins the split so a later change does not quietly move the filtering
   * into the wrong place.
   */
  it("still appears in the raw transition chain", () => {
    assert.ok(NEXT_STATUSES[StatusType.SETTLED].includes(StatusType.INVOICE_RAISED));
  });
});

describe("decimalMoneyPayload", () => {
  it("sends numbers, not the form's strings", () => {
    const { payload, invalid } = decimalMoneyPayload({ grossAmount: "1200.50", netAmount: "1000" });

    assert.deepEqual(payload, { grossAmount: 1200.5, netAmount: 1000 });
    assert.deepEqual(invalid, []);
  });

  it("strips the separators a user actually types", () => {
    const { payload } = decimalMoneyPayload({ grossAmount: "\u20B9 1,20,000 " });

    assert.equal(payload.grossAmount, 120000);
  });

  // "" would fail the API's @IsNumber(), so a blank field has to be left out
  it("omits a field left blank rather than sending an empty string", () => {
    const { payload, invalid } = decimalMoneyPayload({ discount: "", coPay: null, netAmount: undefined });

    assert.deepEqual(payload, {});
    assert.deepEqual(invalid, []);
  });

  it("reports a value that is not a number instead of dropping it", () => {
    const { payload, invalid } = decimalMoneyPayload({ coPay: "n/a" });

    assert.deepEqual(payload, {});
    assert.deepEqual(invalid, ["Co-Pay"]);
  });

  it("handles every Decimal field it claims to", () => {
    const inputs = Object.fromEntries(DECIMAL_MONEY_FIELDS.map((f) => [f, "1"]));
    const { payload } = decimalMoneyPayload(inputs);

    assert.equal(Object.keys(payload).length, DECIMAL_MONEY_FIELDS.length);
  });
});
