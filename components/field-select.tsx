"use client";

import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Radix forbids an item whose value is "", so a blank option such as "all months" goes in as this and comes back as "".
const BLANK = "__blank__";

// The app's one dropdown, over GodUI's Select. `id` or `labelledBy` ties it to its label, and `name` submits the value
// with the form it sits in, as a native select did.
export function FieldSelect({ options, value, defaultValue = "", onValueChange, name, id, labelledBy, placeholder }: {
  options: readonly { value: string; label: string }[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  id?: string;
  labelledBy?: string;
  placeholder?: string;
}) {
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;
  const blank = options.some((option) => option.value === "");
  return (
    <>
      <Select
        value={blank && current === "" ? BLANK : current}
        onValueChange={(next) => {
          const real = next === BLANK ? "" : next;
          setOwn(real);
          onValueChange?.(real);
        }}
      >
        <SelectTrigger id={id} aria-labelledby={labelledBy}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value === "" ? BLANK : option.value}>{option.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {name !== undefined && <input type="hidden" name={name} value={current} />}
    </>
  );
}
