"use client";
import React from "react";
import SearchSelect from "./SearchSelect";

/** A searchable dropdown over a plain list of names. */
const SelectComponent = ({
  value,
  onValueChange,
  selectOption,
  label,
  Icon,
}: {
  value?: string;
  onValueChange: (value: string) => void;
  selectOption: string[];
  label: string;
  Icon?: React.ComponentType<{ className?: string }>;
}) => (
  <SearchSelect
    label={label}
    value={value}
    onChange={onValueChange}
    options={selectOption.map((name) => ({ id: name, name }))}
    // older and uploaded claims can hold a name that is not in the list
    selectedName={value || undefined}
    Icon={Icon}
  />
);

export default SelectComponent;
