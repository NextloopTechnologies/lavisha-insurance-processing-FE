import * as React from "react";
import { format, startOfDay } from "date-fns";
import { CalendarIcon } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FIELD_CLASS, Field } from "./Field";

export function DatePicker2({
  date,
  onChange,
  disableFuture = false,
  label,
  required = false,
  className = "",
  disableBefore,
}: {
  label: string;
  required?: boolean;
  date: Date | undefined;
  onChange: (date: Date | undefined) => void;
  disableFuture?: boolean;
  className?: string;
  disableBefore?: Date;
}) {
  const [open, setOpen] = React.useState(false);

  const disabledDates = (day: Date) => {
    if (disableFuture && day > new Date()) return true;
    if (disableBefore && day < startOfDay(disableBefore)) return true;
    return false;
  };

  return (
    <Field label={label} required={required}>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={`${label}: ${date ? format(date, "dd/MM/yyyy") : "not selected"}`}
          className={cn(
            FIELD_CLASS,
            "h-10 justify-start px-3 text-left hover:bg-[#e8f0fb]",
            !date && "font-normal text-gray-500",
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 text-[#3E79D6] shrink-0" />
          {date ? format(date, "dd/MM/yyyy") : <span>dd/mm/yyyy</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(selected) => {
            onChange(selected);
            setOpen(false);
          }}
          disabled={disabledDates}
          defaultMonth={disableBefore ?? date}
          initialFocus
        />
      </PopoverContent>
    </Popover>
    </Field>
  );
}