"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateClaimBilling } from "@/services/claimBilling";
import { updateClaims } from "@/services/claims";
import { StatusType } from "@/types/claims";

/**
 * Asks for the invoice amount when a claim is moved to Invoice Raised.
 *
 * The amount is saved to the billing record first and the status moved second,
 * so a claim is never Invoice Raised without an amount -- the API refuses the
 * status change until the amount is there. The raised date is set to today if
 * none is recorded; it can be corrected on the Invoicing tab.
 *
 * Larisha-only, like the rest of invoicing: the status is only offered to a
 * Larisha user, and the billing route is guarded by CLAIM_BILLING_UPDATE.
 */
export default function InvoiceRaisedPopup({
  open,
  onOpenChange,
  refNumber,
  onRaised,
  setModalProcessingStatus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  refNumber: string;
  onRaised: (status: StatusType) => void;
  setModalProcessingStatus?: (value: "") => void;
}) {
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  const close = () => {
    setModalProcessingStatus?.("");
    onOpenChange(false);
  };

  const handleSubmit = async () => {
    // the client writes amounts as "1,20,000"; accept that, and a rupee sign
    const cleaned = amount.replace(/[,\s₹]/g, "");
    const value = Number(cleaned);
    if (cleaned === "" || !Number.isFinite(value) || value <= 0) {
      toast.error("Enter the invoice amount.");
      return;
    }

    setSaving(true);
    try {
      await updateClaimBilling(refNumber, {
        invoiceAmount: value,
        invoiceRaisedDate: new Date().toISOString(),
      });
      const res = await updateClaims({ status: StatusType.INVOICE_RAISED }, refNumber);
      if (res?.status !== 200) throw new Error("Failed to update status");

      toast.success("Invoice raised.");
      setAmount("");
      close();
      onRaised(StatusType.INVOICE_RAISED);
    } catch (error) {
      const message = (error as any)?.response?.data?.message;
      toast.error(
        message === "Assign User first!"
          ? "Assign this claim to a user before changing its status."
          : "Could not raise the invoice. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => (isOpen ? onOpenChange(true) : close())}>
      {/* the title says it all; no separate description */}
      <DialogContent className="max-w-sm p-6" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Raise Invoice</DialogTitle>
        </DialogHeader>
        <Input
          autoFocus
          inputMode="decimal"
          placeholder="Invoice Amount (₹)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSubmit();
          }}
        />
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="bg-[#3E79D6] text-white"
          >
            {saving ? "Saving..." : "Raise Invoice"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
