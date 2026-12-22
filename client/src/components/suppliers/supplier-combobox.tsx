"use client";

import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Supplier } from "@/types/supplier";
import { matchesSearch } from "@/lib/utils/search";

interface SupplierComboboxProps {
  suppliers: Supplier[];
  value: string;
  onChange: (id: string) => void;
  // Quick-adds a supplier by name only (the rest of its details are filled in
  // later from the Suppliers page) and returns (at least) the created record's id.
  onCreate: (name: string) => Promise<{ id: string }>;
}

type Row = { kind: "supplier"; id: string; name: string } | { kind: "create" };

export function SupplierCombobox({ suppliers, value, onChange, onCreate }: SupplierComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = suppliers.find((s) => s.id === value);

  const displayValue = open ? query : (selected ? selected.name : "");
  const trimmed = query.trim();
  const filtered = trimmed ? suppliers.filter((s) => matchesSearch(s.name, trimmed)) : suppliers;
  const exactMatch = suppliers.some((s) => s.name.toLowerCase() === trimmed.toLowerCase());

  const rows: Row[] = [
    ...filtered.map((s): Row => ({ kind: "supplier", id: s.id, name: s.name })),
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
      setError(err instanceof Error ? err.message : "Could not add supplier.");
    } finally {
      setCreating(false);
    }
  }

  function selectRow(row: Row) {
    if (row.kind === "supplier") choose(row.id);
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
        placeholder="Select or type to add a supplier"
        className="h-9 w-full"
      />
      {open && (
        <div className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-md border bg-white shadow-lg">
          {rows.length === 0 && (
            <p className="px-3 py-2 text-sm text-muted-foreground">No suppliers yet.</p>
          )}
          {rows.map((row, i) => (
            <button
              key={row.kind === "supplier" ? row.id : "__create__"}
              ref={(el) => { rowRefs.current[i] = el; }}
              type="button"
              disabled={row.kind === "create" && creating}
              className={cn(
                "flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50 disabled:opacity-50",
                i === safeHighlighted && "bg-blue-50",
                row.kind === "supplier" && row.id === value && "font-medium",
                row.kind === "create" && "text-blue-600"
              )}
              onMouseEnter={() => setHighlighted(i)}
              onMouseDown={() => selectRow(row)}
            >
              {row.kind === "create" ? (
                <>
                  <Plus className="h-4 w-4" />
                  {creating ? "Adding..." : `Add "${trimmed}" as new supplier`}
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
