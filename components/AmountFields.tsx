"use client";

import { IndianRupee } from "lucide-react";
import { TextField } from "./Field";
import { AmountField, AmountInputs, amountProblem, tdsProblem } from "@/lib/claimMoney";

/** One field per amount, each saying at once what is wrong with it. */
export default function AmountFields({
  labels,
  values,
  onChange,
  required = [],
}: {
  labels: Partial<Record<AmountField, string>>;
  values: AmountInputs;
  onChange: (field: AmountField, value: string) => void;
  required?: AmountField[];
}) {
  return (Object.entries(labels) as [AmountField, string][]).map(([field, label]) => (
    <TextField
      key={field}
      label={label}
      Icon={IndianRupee}
      inputMode="decimal"
      autoComplete="off"
      required={required.includes(field)}
      value={values[field]}
      onChange={(e) => onChange(field, e.target.value)}
      error={field === "tds" ? tdsProblem(values.settlementAmount, values.tds) : amountProblem(values[field])}
    />
  ));
}
