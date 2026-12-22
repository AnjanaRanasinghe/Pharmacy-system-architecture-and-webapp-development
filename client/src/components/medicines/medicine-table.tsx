"use client";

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
import { AlertTriangle, Barcode, Pencil, Trash2 } from "lucide-react";

interface MedicineTableProps {
  medicines: ProductInventoryRow[];
  onEdit: (medicine: ProductInventoryRow) => void;
  onDelete: (id: string) => void;
}

export function MedicineTable({ medicines, onEdit, onDelete }: MedicineTableProps) {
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
          {medicines.map((m) => {
            const lowStock = m.totalQuantity <= m.reorderLevel;
            return (
              <TableRow key={m.id}>
                <TableCell className="font-medium">
                  <span className="flex items-center gap-1.5">
                    {m.name}
                    {lowStock && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                  </span>
                </TableCell>
                <TableCell><Badge variant="outline">{m.category}</Badge></TableCell>
                <TableCell className="text-muted-foreground">{m.brand}</TableCell>
                <TableCell className="text-muted-foreground">
                  {m.batchCount === 0 ? "No stock" : m.batchCount === 1 ? m.primaryBatchNumber : `${m.batchCount} batches`}
                </TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">
                  {m.purchasePrice !== null ? formatNumber(m.purchasePrice) : "—"}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(m.sellingPrice)}</TableCell>
                <TableCell className={cn("text-right tabular-nums", lowStock && "font-medium text-orange-500")}>
                  {m.totalQuantity}
                </TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{m.reorderLevel}</TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">
                  {m.nearestExpiry ? formatShortDate(m.nearestExpiry) : "—"}
                </TableCell>
                <TableCell><StatusBadge lowStock={lowStock} /></TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Tooltip>
                      <TooltipTrigger
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
                        aria-label="View barcode">
                        <Barcode className="h-4 w-4" />
                      </TooltipTrigger>
                      <TooltipContent>{m.barcode}</TooltipContent>
                    </Tooltip>
                    <Button variant="ghost" size="icon" aria-label="Edit medicine" onClick={() => onEdit(m)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Delete medicine" onClick={() => onDelete(m.id)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TooltipProvider>
  );
}