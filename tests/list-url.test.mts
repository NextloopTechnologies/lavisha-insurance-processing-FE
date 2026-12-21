import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { dateFrom, listFrom, pageFrom, withParams } from "@/lib/listParams";

describe("list filters in the URL", () => {
  it("sets and clears values and keeps the others", () => {
    assert.equal(withParams("?status=SETTLED&page=3", { page: 4 }), "status=SETTLED&page=4");
    assert.equal(withParams("?status=SETTLED&page=3", { status: "", page: null }), "");
  });
  it("ignores dates and statuses that are not real", () => {
    assert.equal(dateFrom("2026-01-05"), "2026-01-05");
    for (const bad of [null, "", "2026-1-5", "2026-02-31", "2026-13-01", "today"]) assert.equal(dateFrom(bad), "", String(bad));
    assert.deepEqual(listFrom("SETTLED,NOPE,PENDING", ["PENDING", "SETTLED"]), ["SETTLED", "PENDING"]);
    assert.deepEqual(listFrom(null, ["PENDING"]), []);
  });
  it("treats a bad page number as page 1", () => {
    for (const bad of [null, "", "0", "-2", "1.5", "abc"]) assert.equal(pageFrom(bad), 1);
    assert.equal(pageFrom("7"), 7);
  });
});
