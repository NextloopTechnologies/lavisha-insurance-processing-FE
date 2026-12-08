import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { claimExportRows } from "@/lib/exportExcel";

const claim = {
  refNumber: "CLM-00021",
  status: "SETTLED",
  createdAt: "2026-07-11T00:00:00.000Z",
  updatedAt: "2026-12-08T04:48:00.000Z",
  totalBill: "45217",
  settlementAmount: "40795",
  totalApproval: "40795",
  deduction: "836",
  tds: "589",
  grossAmount: "5890",
  netAmount: "5301",
  coPay: "4422",
  settlementDate: "2026-08-18T00:00:00.000Z",
  updatedSettlementDate: "2026-11-27T00:00:00.000Z",
  transactionId: "AXISCN1441408148",
  patient: { name: "Rahul Sing", hospital: { name: "helios bharti" } },
};

describe("claims Excel export", () => {
  it("has the settlement amounts and payment dates, as numbers and dates", () => {
    const [row] = claimExportRows([claim]);
    assert.equal(row["Approved / Settled Amount"], 40795);
    assert.equal(row["Deduction"], 836);
    assert.equal(row["TDS"], 589);
    assert.equal(row["Net Amount"], 5301);
    assert.equal(row["Payment Date"], "2026/08/18");
    assert.equal(row["Payment Updated Date"], "2026/11/27");
    assert.equal(row["Final Amount"], 45217); // the bill
  });

  it("falls back to the approval amount, and leaves missing values blank", () => {
    const [row] = claimExportRows([
      { ...claim, settlementAmount: undefined, deduction: null, tds: "", settlementDate: undefined, updatedSettlementDate: undefined } as never,
    ]);
    assert.equal(row["Approved / Settled Amount"], 40795);
    assert.equal(row["Deduction"], "");
    assert.equal(row["TDS"], "");
    assert.equal(row["Payment Date"], "");
  });
});
