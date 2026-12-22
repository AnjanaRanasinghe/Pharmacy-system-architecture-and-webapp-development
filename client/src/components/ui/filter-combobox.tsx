"use client";

import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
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
  // Shown both as the trigger's default text and as the always-present
  // "clear this filter" option at the top of the list.
  allLabel: string;
  searchPlaceholder?: string;
  className?: string;
}

// A typeable "ALL" filter dropdown — search by typing, or browse the list.
// Used in place of a plain Select wherever a filter bar needs to pick one of
// many values (category, brand, cashier, supplier...) instead of a short
// fixed set.
export function FilterCombobox({ icon: Icon, options, value, onChange, allLabel, searchPlaceholder, className }: FilterComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((o) => o.value === value);

  const trimmed = query.trim();
  const filtered = trimmed ? options.filter((o) => matchesSearch(o.label, trimmed)) : options;

  function reset() {
    setQuery("");
  }

  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <PopoverTrigger
        className={cn(
          "flex h-9 items-center gap-1.5 rounded-lg border border-blue-100 bg-white px-2.5 shadow-sm",
          "text-sm outline-none transition-colors",
          "focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-200",
          className
        )}
      >
        <Icon className="h-3.5 w-3.5 shrink-0 text-blue-400" />
        <span className="max-w-[9rem] truncate">{selected ? selected.label : allLabel}</span>
        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder={searchPlaceholder ?? "Search..."} value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandGroup>
              <CommandItem value="ALL" onSelect={() => { onChange("ALL"); setOpen(false); reset(); }}>
                <Check className={cn("mr-2 h-4 w-4", value === "ALL" ? "opacity-100" : "opacity-0")} />
                {allLabel}
              </CommandItem>
              {filtered.map((o) => (
                <CommandItem key={o.value} value={o.value} onSelect={() => { onChange(o.value); setOpen(false); reset(); }}>
                  <Check className={cn("mr-2 h-4 w-4", value === o.value ? "opacity-100" : "opacity-0")} />
                  {o.label}
                </CommandItem>
              ))}
            </CommandGroup>
            {filtered.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">No matches.</p>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
