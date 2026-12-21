import { Suspense } from "react";
import InvoicesContent from "./InvoicesContent";

export default function InvoicesPage() {
  return (
    <Suspense>
      <InvoicesContent />
    </Suspense>
  );
}
