import { Suspense } from "react";
import NewInvoiceContent from "./NewInvoiceContent";

export default function NewInvoicePage() {
  return (
    <Suspense>
      <NewInvoiceContent />
    </Suspense>
  );
}
