"use client";

import { Fragment, useMemo, useState } from "react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { StatusBadge } from "./status-badge";
import { ProductInventoryRow } from "@/types/product";
import { formatNumber } from "@/lib/utils/currency";
import { formatShortDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils";
import { AlertTriangle, Barcode, ChevronDown, ChevronRight, Pencil, Trash2 } from "lucide-react";

export interface BatchEditContext {
  batchId: string;
  batchNumber: string;
  expiryDate: string;
  purchasePrice: number;
  sellingPrice: number;
}

interface MedicineTableProps {
  medicines: ProductInventoryRow[];
  onEdit: (medicine: ProductInventoryRow, batch?: BatchEditContext) => void;
  onDelete: (id: string) => void;
}

interface SubRow {
  key: string;
  productId: string;
  barcode: string;
  batchNumber: string | null;
  expiryDate: string | null;
  quantityOnHand: number | null;
  purchasePrice: number | null;
  sellingPrice: number | null;
}

interface GroupedMedicine {
  key: string;
  name: string;
  brand: string;
  category: string;
  reorderLevel: number;
  totalQuantity: number;
  purchasePrice: number | null;
  sellingPrice: number;
  nearestExpiry: string | null;
  subRows: SubRow[];
  // Present only when the group resolves to exactly one real product (the
  // common case) — lets the parent row keep its own edit/delete actions,
  // same as before grouping existed.
  soleProduct: ProductInventoryRow | null;
}

function groupMedicines(rows: ProductInventoryRow[]): GroupedMedicine[] {
  const groups = new Map<string, ProductInventoryRow[]>();
  for (const row of rows) {
    const key = `${row.name.trim().toLowerCase()}|${row.brand.trim().toLowerCase()}`;
    const list = groups.get(key);
    if (list) list.push(row);
    else groups.set(key, [row]);
  }

  return Array.from(groups.values()).map((products) => {
    const key = `${products[0].name.trim().toLowerCase()}|${products[0].brand.trim().toLowerCase()}`;

    const realBatches: SubRow[] = products
      .flatMap((p) => p.batches.map((b) => ({ ...b, barcode: p.barcode })))
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
      .map((b) => ({
        key: b.batchId,
        productId: b.productId,
        barcode: b.barcode,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        quantityOnHand: b.quantityOnHand,
        purchasePrice: b.purchasePrice,
        sellingPrice: b.sellingPrice,
      }));

    // Any underlying product with zero stock contributes no real batch rows —
    // give it a placeholder row so it stays visible/actionable in the table.
    const outOfStockPlaceholders: SubRow[] = products
      .filter((p) => p.batches.length === 0)
      .map((p) => ({
        key: `${p.id}-empty`,
        productId: p.id,
        barcode: p.barcode,
        batchNumber: null,
        expiryDate: null,
        quantityOnHand: null,
        purchasePrice: null,
        sellingPrice: null,
      }));

    const subRows = [...realBatches, ...outOfStockPlaceholders];
    const earliest = realBatches[0] ?? null;
    const totalQuantity = products.reduce((sum, p) => sum + p.totalQuantity, 0);

    return {
      key,
      name: products[0].name,
      brand: products[0].brand,
      category: products[0].category,
      reorderLevel: Math.max(...products.map((p) => p.reorderLevel)),
      totalQuantity,
      purchasePrice: earliest ? earliest.purchasePrice : null,
      sellingPrice: earliest ? (earliest.sellingPrice ?? products[0].sellingPrice) : products[0].sellingPrice,
      nearestExpiry: earliest ? earliest.expiryDate : null,
      subRows,
      soleProduct: products.length === 1 ? products[0] : null,
    };
  });
}

export function MedicineTable({ medicines, onEdit, onDelete }: MedicineTableProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const grouped = useMemo(() => groupMedicines(medicines), [medicines]);
  const byProductId = useMemo(() => new Map(medicines.map((m) => [m.id, m])), [medicines]);

  function toggle(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <TooltipProvider>
      <Table containerClassName="max-h-[65vh]">
        <TableHeader className="sticky top-0 z-10">
          <TableRow className="border-blue-100 bg-blue-50 hover:bg-blue-50">
            <TableHead className="font-semibold text-blue-700">Medicine name</TableHead>
            <TableHead className="font-semibold text-blue-700">Category</TableHead>
            <TableHead className="font-semibold text-blue-700">Brand</TableHead>
            <TableHead className="font-semibold text-blue-700">Batch</TableHead>
            <TableHead className="text-right font-semibold text-blue-700">Purchase price (Rs)</TableHead>
            <TableHead className="text-right font-semibold text-blue-700">Selling price (Rs)</TableHead>
            <TableHead className="text-right font-semibold text-blue-700">Quantity</TableHead>
            <TableHead className="text-right font-semibold text-blue-700">Low stock at</TableHead>
            <TableHead className="text-right font-semibold text-blue-700">Nearest expiry</TableHead>
            <TableHead className="font-semibold text-blue-700">Status</TableHead>
            <TableHead className="text-right font-semibold text-blue-700">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {grouped.map((g) => {
            const lowStock = g.totalQuantity <= g.reorderLevel;
            const isExpandable = g.subRows.length > 1;
            const isOpen = isExpandable && expanded.has(g.key);

            return (
              <Fragment key={g.key}>
                <TableRow>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-1">
                      {isExpandable ? (
                        <button
                          type="button"
                          onClick={() => toggle(g.key)}
                          aria-label={isOpen ? "Collapse batches" : "Expand batches"}
                          className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-gray-100 hover:text-foreground"
                        >
                          {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                        </button>
                      ) : (
                        <span className="inline-block w-[1.125rem]" />
                      )}
                      {g.name}
                      {lowStock && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />}
                    </span>
                  </TableCell>
                  <TableCell><Badge variant="outline">{g.category}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{g.brand}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {g.subRows.length === 0
                      ? "No stock"
                      : g.subRows.length === 1
                        ? (g.subRows[0].batchNumber ?? "No stock")
                        : `${g.subRows.length} batches`}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {g.purchasePrice !== null ? formatNumber(g.purchasePrice) : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(g.sellingPrice)}</TableCell>
                  <TableCell className={cn("text-right tabular-nums", lowStock && "font-medium text-orange-500")}>
                    {g.totalQuantity}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{g.reorderLevel}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {g.nearestExpiry ? formatShortDate(g.nearestExpiry) : "—"}
                  </TableCell>
                  <TableCell><StatusBadge lowStock={lowStock} /></TableCell>
                  <TableCell>
                    {!isExpandable && g.soleProduct && (
                      <RowActions
                        product={g.soleProduct}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        batch={
                          g.subRows.length === 1 && g.subRows[0].batchNumber !== null
                            ? { ...g.subRows[0], batchId: g.subRows[0].key }
                            : undefined
                        }
                      />
                    )}
                  </TableCell>
                </TableRow>

                {isOpen && g.subRows.map((b) => {
                  const product = byProductId.get(b.productId);
                  return (
                    <TableRow key={b.key} className="bg-muted/30 hover:bg-muted/40">
                      <TableCell className="pl-10 text-muted-foreground">{product?.name ?? g.name}</TableCell>
                      <TableCell className="text-muted-foreground">{product?.category ?? g.category}</TableCell>
                      <TableCell className="text-muted-foreground">{product?.brand ?? g.brand}</TableCell>
                      <TableCell className="text-muted-foreground">{b.batchNumber ?? "No stock"}</TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {b.purchasePrice !== null ? formatNumber(b.purchasePrice) : "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {b.sellingPrice !== null ? formatNumber(b.sellingPrice) : "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {b.quantityOnHand ?? "—"}
                      </TableCell>
                      <TableCell />
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {b.expiryDate ? formatShortDate(b.expiryDate) : "—"}
                      </TableCell>
                      <TableCell />
                      <TableCell>
                        {product && (
                          <RowActions
                            product={product}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            barcode={b.barcode}
                            batch={b.batchNumber !== null ? { ...b, batchId: b.key } : undefined}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
    </TooltipProvider>
  );
}

function RowActions({
  product, onEdit, onDelete, barcode, batch,
}: {
  product: ProductInventoryRow;
  onEdit: (medicine: ProductInventoryRow, batch?: BatchEditContext) => void;
  onDelete: (id: string) => void;
  barcode?: string;
  batch?: {
    batchId: string;
    batchNumber: string | null;
    expiryDate: string | null;
    purchasePrice: number | null;
    sellingPrice: number | null;
  };
}) {
  const batchContext: BatchEditContext | undefined =
    batch && batch.batchNumber !== null
      ? {
          batchId: batch.batchId,
          batchNumber: batch.batchNumber,
          expiryDate: batch.expiryDate ?? "",
          purchasePrice: batch.purchasePrice ?? 0,
          sellingPrice: batch.sellingPrice ?? 0,
        }
      : undefined;

  return (
    <div className="flex justify-end gap-1">
      <Tooltip>
        <TooltipTrigger
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
          aria-label="View barcode">
          <Barcode className="h-4 w-4" />
        </TooltipTrigger>
        <TooltipContent>{barcode ?? product.barcode}</TooltipContent>
      </Tooltip>
      <Button variant="ghost" size="icon" aria-label="Edit medicine" onClick={() => onEdit(product, batchContext)}>
        <Pencil className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" aria-label="Delete medicine" onClick={() => onDelete(product.id)}>
        <Trash2 className="h-4 w-4 text-red-500" />
      </Button>
    </div>
  );
}
