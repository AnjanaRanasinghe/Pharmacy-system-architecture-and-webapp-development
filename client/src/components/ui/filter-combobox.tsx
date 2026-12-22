"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { matchesSearch } from "@/lib/utils/search";

export interface FilterComboboxOption {
  value: string;
  label: string;
}

interface FilterComboboxProps {
  icon: React.ElementType;
  options: FilterComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  // Shown both as the empty-state placeholder and as the always-present
  // "clear this filter" row at the top of the dropdown.
  allLabel: string;
  className?: string;
}

// A typeable "ALL" filter field — type directly in the same box (like any
// plain text filter), a dropdown of matches appears underneath. Used in place
// of a plain Select wherever a filter bar needs to pick one of many values
// (category, brand, cashier, supplier...) instead of a short fixed set.
export function FilterCombobox({ icon: Icon, options, value, onChange, allLabel, className }: FilterComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selected = options.find((o) => o.value === value);
  // While not actively typing, show the selected label — the live query only
  // takes over the box's displayed text once the user starts typing in it.
  const displayValue = open ? query : (selected ? selected.label : "");

  const trimmed = query.trim();
  const filteredOptions = trimmed ? options.filter((o) => matchesSearch(o.label, trimmed)) : options;
  const rows: FilterComboboxOption[] = [{ value: "ALL", label: allLabel }, ...filteredOptions];
  const safeHighlighted = Math.min(highlighted, rows.length - 1);

  // Keeps the highlighted row in view as ↑/↓ move it past either edge of the
  // scrollable list — without this, the row keeps moving but the list never
  // follows it, so navigation looks like it's doing nothing.
  useEffect(() => {
    if (open) rowRefs.current[safeHighlighted]?.scrollIntoView({ block: "nearest" });
  }, [open, safeHighlighted]);

  function choose(row: FilterComboboxOption) {
    onChange(row.value);
    setQuery("");
    setOpen(false);
    setHighlighted(0);
  }

  function handleFocus() {
    setQuery("");
    setOpen(true);
    setHighlighted(0);
  }

  function handleBlur() {
    // Deferred so a click on a dropdown row (which also blurs the input) still
    // registers before the list disappears.
    setTimeout(() => { setOpen(false); setQuery(""); }, 150);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlighted((i) => Math.min(i + 1, rows.length - 1)); return; }
    if (e.key === "ArrowUp") { e.preventDefault(); setHighlighted((i) => Math.max(i - 1, 0)); return; }
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); setQuery(""); inputRef.current?.blur(); return; }
    if (e.key === "Enter") { e.preventDefault(); choose(rows[safeHighlighted]); return; }
  }

  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-blue-400" />
      <Input
        ref={inputRef}
        value={displayValue}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setHighlighted(0); }}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={allLabel}
        className={cn(
          "h-9 w-40 rounded-lg border-blue-100 bg-white pl-8 pr-7 shadow-sm focus-visible:border-blue-400 focus-visible:ring-blue-200",
          className
        )}
      />
      {value !== "ALL" && (
        <button
          type="button"
          onClick={() => onChange("ALL")}
          aria-label={`Clear ${allLabel.toLowerCase()} filter`}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      {open && (
        <div className="absolute z-30 mt-1 max-h-64 w-full min-w-[12rem] overflow-y-auto rounded-md border bg-white shadow-lg">
          {rows.map((row, i) => (
            <button
              key={row.value}
              ref={(el) => { rowRefs.current[i] = el; }}
              type="button"
              className={cn(
                "block w-full px-3 py-2 text-left text-sm hover:bg-gray-50",
                i === safeHighlighted && "bg-blue-50",
                row.value === value && "font-medium"
              )}
              onMouseEnter={() => setHighlighted(i)}
              onMouseDown={() => choose(row)}
            >
              {row.label}
            </button>
          ))}
          {rows.length === 1 && trimmed && (
            <p className="px-3 py-2 text-sm text-muted-foreground">No matches.</p>
          )}
        </div>
      )}
    </div>
  );
}
