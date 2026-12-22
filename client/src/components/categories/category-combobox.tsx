"use client";

import { useRef, useState } from "react";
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
}

type Row = { kind: "category"; id: string; name: string } | { kind: "create" };

export function CategoryCombobox({ categories, value, onChange, onCreate }: CategoryComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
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
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlighted((i) => Math.min(i + 1, rows.length - 1)); return; }
    if (e.key === "ArrowUp") { e.preventDefault(); setHighlighted((i) => Math.max(i - 1, 0)); return; }
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); reset(); inputRef.current?.blur(); return; }
    if (e.key === "Enter") { e.preventDefault(); if (rows[safeHighlighted]) selectRow(rows[safeHighlighted]); return; }
  }

  return (
    <div className="relative">
      <Input
        ref={inputRef}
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
