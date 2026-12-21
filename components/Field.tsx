"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** The fill and border every form field shares. */
export const FIELD_CLASS =
  "w-full rounded-md border border-[#C5D5EC] bg-[#F2F7FC] text-sm font-semibold text-black shadow-none outline-none transition-colors focus-visible:border-[#3E79D6] focus-visible:ring-2 focus-visible:ring-[#3E79D6]/20 aria-invalid:border-red-500";

/** A field with its name set into the top border, so it stays visible once the field is filled. */
export function Field({
  label,
  htmlFor,
  required = false,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string | null;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("relative w-full min-w-0 text-left", className)}>
      {children}
      <label
        htmlFor={htmlFor}
        className="pointer-events-none absolute -top-2 left-2.5 z-[1] max-w-[calc(100%-1.25rem)] truncate bg-[linear-gradient(to_bottom,#fff_50%,#F2F7FC_50%)] px-1 text-xs font-medium leading-4 text-[#44618F]"
      >
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {(error || hint) && (
        <p id={htmlFor && `${htmlFor}-note`} className={cn("mt-1 px-1 text-xs", error ? "text-red-600" : "text-gray-500")}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

type FieldProps = {
  label: string;
  error?: string | null;
  hint?: string;
  /** on the outer box; `className` goes on the input itself */
  fieldClassName?: string;
};
type IconType = React.ComponentType<{ className?: string }>;

export function TextField({
  label,
  error,
  hint,
  fieldClassName,
  className,
  Icon,
  end,
  required,
  value,
  ...props
}: FieldProps & { Icon?: IconType; end?: React.ReactNode } & React.ComponentProps<"input">) {
  const id = React.useId();
  return (
    <Field label={label} htmlFor={id} required={required} error={error} hint={hint} className={fieldClassName}>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3E79D6]" />}
        <input
          id={id}
          value={value ?? ""}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-note` : undefined}
          className={cn(FIELD_CLASS, "h-10 px-3", Icon && "pl-9", end && "pr-10", "read-only:text-gray-600", className)}
          {...props}
        />
        {end && <div className="absolute inset-y-0 right-3 flex items-center">{end}</div>}
      </div>
    </Field>
  );
}

export function TextAreaField({
  label,
  error,
  hint,
  fieldClassName,
  className,
  required,
  value,
  ...props
}: FieldProps & React.ComponentProps<"textarea">) {
  const id = React.useId();
  return (
    <Field label={label} htmlFor={id} required={required} error={error} hint={hint} className={fieldClassName}>
      <textarea
        id={id}
        value={value ?? ""}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        className={cn(FIELD_CLASS, "block min-h-[100px] px-3 pb-2 pt-3", className)}
        {...props}
      />
    </Field>
  );
}
