import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DISCHARGE_AMOUNTS, SETTLEMENT_AMOUNTS, amountProblem, amountProblems, changedAmounts, dischargeInputs, formatAmount, grossAmount,
  settlementInputs, tdsProblem,
} from "@/lib/claimMoney";
import { gstRateProblem, invoiceTotals } from "@/lib/invoiceTotals";

describe("typed amounts", () => {
  it("accepts blanks, separators and a rupee sign", () => {
    for (const v of ["", null, undefined, "0", "1,20,000", "\u20B9 500.50", "12."]) assert.equal(amountProblem(v), null, String(v));
  });
  it("refuses negatives, text and more than 2 decimals", () => {
    for (const v of ["-5", "abc", "12abc", "1.2.3", "1e5", ".", "10.123", "99999999999"]) assert.ok(amountProblem(v), v);
  });
  it("gross is settled plus TDS, without rounding noise", () => {
    assert.equal(grossAmount("9000", "1000"), "10000");
    assert.equal(grossAmount("0.1", "0.2"), "0.3");
    assert.equal(grossAmount("9,000", ""), "9000");
    assert.equal(grossAmount("", "100"), "");
  });
  it("TDS may be exactly 10% of gross and no more", () => {
    assert.equal(tdsProblem("9000", "1000"), null);
    assert.ok(tdsProblem("9000", "1000.01"));
    assert.ok(tdsProblem("", "100"));
    assert.equal(tdsProblem("", ""), null);
    assert.equal(tdsProblem("9000", "0"), null);
  });
});

describe("claim amounts in the forms", () => {
  it("settlement starts from what discharge recorded, with the settled amount blank", () => {
    const claim = { status: "SETTLEMENT_INITIATED", totalBill: "50000", totalApproval: "45000", discount: "100", settlementAmount: null };
    const inputs = settlementInputs(claim);
    assert.equal(inputs.totalApproval, "45000");
    assert.equal(inputs.discount, "100");
    assert.equal(inputs.settlementAmount, "");
  });
  it("an already settled claim starts from the settled amount it holds, so an edit elsewhere cannot change it", () => {
    assert.equal(settlementInputs({ status: "SETTLED", settlementAmount: "45000", netAmount: "40000" }).settlementAmount, "45000");
    assert.equal(settlementInputs({ status: "SETTLED", netAmount: "40000" }).settlementAmount, "40000");
  });
  it("questions only the amounts that were changed", () => {
    const old = { status: "SETTLED", totalBill: "as per bill", settlementAmount: "9000", tds: "2000" };
    const inputs = settlementInputs(old);
    assert.deepEqual(amountProblems(inputs, old, SETTLEMENT_AMOUNTS), {});
    assert.deepEqual(changedAmounts(inputs, old, SETTLEMENT_AMOUNTS), {});
    assert.deepEqual(Object.keys(amountProblems({ ...inputs, discount: "x" }, old, SETTLEMENT_AMOUNTS)), ["discount"]);
    assert.deepEqual(Object.keys(amountProblems({ ...inputs, settlementAmount: "9500" }, old, SETTLEMENT_AMOUNTS)), ["tds"]);
  });
  it("sends only what changed, in the API's types", () => {
    const claim = { totalBill: "50,000", totalApproval: "45000", discount: "100", coPay: "20" };
    const inputs = { ...dischargeInputs(claim), totalApproval: "46,000", discount: "150.5", coPay: "" };
    assert.deepEqual(changedAmounts(inputs, claim, DISCHARGE_AMOUNTS), { totalApproval: "46000", discount: 150.5, coPay: null });
    assert.deepEqual(changedAmounts(dischargeInputs(claim), claim, SETTLEMENT_AMOUNTS), {});
  });
  it("formats amounts the Indian way and leaves old free text alone", () => {
    assert.equal(formatAmount("1234567.5"), "\u20B9 12,34,567.5");
    assert.equal(formatAmount("as per bill"), "as per bill");
    assert.equal(formatAmount(null), "—");
  });
});

describe("invoice totals", () => {
  it("adds GST on the typed amount", () => {
    assert.deepEqual(invoiceTotals("1,25,000", "18"), { amount: 125000, gst: 22500, total: 147500 });
    assert.deepEqual(invoiceTotals("999.99", "18"), { amount: 999.99, gst: 180, total: 1179.99 });
    assert.deepEqual(invoiceTotals("bad", "18"), { amount: 0, gst: 0, total: 0 });
  });
  it("checks the rate", () => {
    for (const ok of ["0", "18", "12.5", "100"]) assert.equal(gstRateProblem(ok), null);
    for (const bad of ["", "-1", "101", "x"]) assert.ok(gstRateProblem(bad), bad);
  });
});
