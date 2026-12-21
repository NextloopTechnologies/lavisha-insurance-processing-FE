"use client";

import { IndianRupee } from "lucide-react";
import { TextField } from "./Field";
import { AmountField, AmountInputs, amountProblems } from "@/lib/claimMoney";

/** One field per amount, each saying at once what is wrong with it. */
export default function AmountFields({
  labels,
  values,
  claim,
  onChange,
  required = [],
}: {
  labels: Partial<Record<AmountField, string>>;
  values: AmountInputs;
  /** the claim as it is stored; its own amounts are not questioned again */
  claim: any;
  onChange: (field: AmountField, value: string) => void;
  required?: AmountField[];
}) {
  const problems = amountProblems(values, claim, labels);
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
      error={problems[field]}
    />
  ));
}
