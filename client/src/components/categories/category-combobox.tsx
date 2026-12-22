"use client";

import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Category } from "@/types/category";
import { matchesSearch } from "@/lib/utils/search";

interface CategoryComboboxProps {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
  // Quick-adds a category by name only (description can be filled in later from
  // the Categories page) and returns (at least) the created record's id.
  onCreate: (name: string) => Promise<{ id: string }>;
  // Lets a dialog's field-chain reach this field like any other: it's called
  // for a key this combobox doesn't itself need (every key while the dropdown
  // is closed — ↑/↓ open it instead of stepping the highlighted row, Enter/←/→
  // move to the next field rather than picking a row).
  registerRef?: (el: HTMLInputElement | null) => void;
  onChainKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

type Row = { kind: "category"; id: string; name: string } | { kind: "create" };

export function CategoryCombobox({ categories, value, onChange, onCreate, registerRef, onChainKeyDown }: CategoryComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = categories.find((c) => c.id === value);

  const displayValue = open ? query : (selected ? selected.name : "");
  const trimmed = query.trim();
  const filtered = trimmed ? categories.filter((c) => matchesSearch(c.name, trimmed)) : categories;
  const exactMatch = categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase());

  const rows: Row[] = [
    ...filtered.map((c): Row => ({ kind: "category", id: c.id, name: c.name })),
    ...(trimmed && !exactMatch ? [{ kind: "create" } as Row] : []),
  ];
  const safeHighlighted = Math.min(highlighted, Math.max(rows.length - 1, 0));

  // Keeps the highlighted row in view as ↑/↓ move it past either edge of the
  // scrollable list — without this, the row keeps moving but the list never
  // follows it, so navigation looks like it's doing nothing.
  useEffect(() => {
    if (open) rowRefs.current[safeHighlighted]?.scrollIntoView({ block: "nearest" });
  }, [open, safeHighlighted]);

  function reset() {
    setQuery("");
    setError(null);
    setHighlighted(0);
  }

  function handleFocus() {
    setQuery("");
    setError(null);
    setOpen(true);
    setHighlighted(0);
  }

  function handleBlur() {
    setTimeout(() => { setOpen(false); reset(); }, 150);
  }

  function choose(id: string) {
    onChange(id);
    setOpen(false);
    reset();
  }

  async function handleCreate() {
    if (!trimmed || creating) return;
    setCreating(true);
    setError(null);
    try {
      const created = await onCreate(trimmed);
      onChange(created.id);
      setOpen(false);
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add category.");
    } finally {
      setCreating(false);
    }
  }

  function selectRow(row: Row) {
    if (row.kind === "category") choose(row.id);
    else handleCreate();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // While the dropdown is open, its own list navigation owns every one of these
    // keys. Once it's closed (nothing left to browse), hand the key back to the
    // dialog's field chain — that's what lets ↓ reach this field from the one
    // above it, and ↓/Enter leave it for the next field below once a value's picked.
    if (open) {
      if (e.key === "ArrowDown") { e.preventDefault(); setHighlighted((i) => Math.min(i + 1, rows.length - 1)); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); setHighlighted((i) => Math.max(i - 1, 0)); return; }
      if (e.key === "Escape") { e.preventDefault(); setOpen(false); reset(); inputRef.current?.blur(); return; }
      if (e.key === "Enter") { e.preventDefault(); if (rows[safeHighlighted]) selectRow(rows[safeHighlighted]); return; }
    }
    onChainKeyDown?.(e);
  }

  return (
    <div className="relative">
      <Input
        ref={(el) => { inputRef.current = el; registerRef?.(el); }}
        value={displayValue}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setHighlighted(0); }}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder="Select or type to add a category"
        className="h-9 w-full"
      />
      {open && (
        <div className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-md border bg-white shadow-lg">
          {rows.length === 0 && (
            <p className="px-3 py-2 text-sm text-muted-foreground">No categories yet.</p>
          )}
          {rows.map((row, i) => (
            <button
              key={row.kind === "category" ? row.id : "__create__"}
              ref={(el) => { rowRefs.current[i] = el; }}
              type="button"
              disabled={row.kind === "create" && creating}
              className={cn(
                "flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50 disabled:opacity-50",
                i === safeHighlighted && "bg-blue-50",
                row.kind === "category" && row.id === value && "font-medium",
                row.kind === "create" && "text-blue-600"
              )}
              onMouseEnter={() => setHighlighted(i)}
              onMouseDown={() => selectRow(row)}
            >
              {row.kind === "create" ? (
                <>
                  <Plus className="h-4 w-4" />
                  {creating ? "Adding..." : `Add "${trimmed}" as new category`}
                </>
              ) : (
                row.name
              )}
            </button>
          ))}
        </div>
      )}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
