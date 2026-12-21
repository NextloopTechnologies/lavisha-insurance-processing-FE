"use client";

import * as React from "react";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { FIELD_CLASS, Field } from "./Field";

export type SearchOption = { id: string; name: string };

/** A dropdown with a search box, for long lists such as hospitals and staff. */
export default function SearchSelect({
  label,
  value,
  onChange,
  options,
  Icon,
  selectedName,
  emptyText = "Select",
  allLabel,
  action,
  required = false,
  disabled = false,
  bare = false,
  className,
}: {
  label: string;
  value?: string | null;
  onChange: (id: string) => void;
  options: SearchOption[];
  Icon?: React.ComponentType<{ className?: string }>;
  /** shown when the chosen id is not among the options, e.g. a staff member who has left */
  selectedName?: string;
  emptyText?: string;
  /** adds a first choice with an empty id, e.g. "All Hospitals" */
  allLabel?: string;
  action?: { label: string; onClick: () => void };
  required?: boolean;
  disabled?: boolean;
  /** no label in the border, for use inside a table */
  bare?: boolean;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [active, setActive] = React.useState(0);
  const listId = React.useId();
  const listRef = React.useRef<HTMLDivElement>(null);

  const all = allLabel ? [{ id: "", name: allLabel }, ...options] : options;
  const term = search.trim().toLowerCase();
  const shown = term ? all.filter((o) => o.name?.toLowerCase().includes(term)) : all;
  const selected = all.find((o) => o.id === (value ?? ""))?.name ?? selectedName;

  const toggle = (next: boolean) => {
    setOpen(next);
    if (next) {
      setSearch("");
      setActive(Math.max(0, all.findIndex((o) => o.id === (value ?? ""))));
    }
  };
  const choose = (id: string) => {
    setOpen(false);
    if (id !== (value ?? "")) onChange(id);
  };

  React.useEffect(() => {
    if (open) listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) => Math.min(Math.max(i + step, 0), shown.length - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (shown[active]) choose(shown[active].id);
    }
  };

  const control = (
    <Popover open={open} onOpenChange={toggle}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={`${label}: ${selected ?? "not selected"}`}
          disabled={disabled}
          className={cn(
            FIELD_CLASS,
            "flex h-10 items-center gap-2 px-3 disabled:cursor-not-allowed disabled:opacity-60",
            bare && "h-9 border-input bg-white font-normal",
            className
          )}
        >
          {Icon && <Icon className="h-4 w-4 shrink-0 text-[#3E79D6]" />}
          <span className={cn("min-w-0 flex-1 truncate text-left", !selected && "font-normal text-gray-500")}>
            {selected ?? emptyText}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-[240px] p-0">
        <div className="flex items-center gap-2 border-b px-3">
          <Search className="h-4 w-4 shrink-0 text-[#3E79D6]" />
          <input
            autoFocus
            aria-label={`Search ${label}`}
            placeholder="Search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            className="h-10 w-full bg-transparent text-sm outline-none"
          />
        </div>
        {action && (
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              action.onClick();
            }}
            className="flex w-full items-center gap-2 border-b px-3 py-2 text-sm hover:bg-gray-100"
          >
            <Plus className="h-4 w-4 text-[#3E79D6]" />
            {action.label}
          </button>
        )}
        {/* a dialog behind this list blocks scrolling outside itself, so keep these events here */}
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          className="max-h-64 overflow-y-auto p-1"
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          {shown.map((option, index) => (
            <div
              key={option.id}
              role="option"
              aria-selected={option.id === (value ?? "")}
              data-active={index === active}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(option.id)}
              className={cn("flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm", index === active && "bg-accent")}
            >
              <span className="min-w-0 flex-1 break-words">{option.name}</span>
              {option.id === (value ?? "") && <Check className="h-4 w-4 shrink-0" />}
            </div>
          ))}
          {!shown.length && <p className="px-2 py-2 text-sm text-gray-500">No results found</p>}
        </div>
      </PopoverContent>
    </Popover>
  );

  return bare ? control : <Field label={label} required={required}>{control}</Field>;
}
