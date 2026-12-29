"use client";

import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CategoryCombobox } from "@/components/categories/category-combobox";
import { useCategories } from "@/hooks/use-categories";
import { productsApi } from "@/lib/api/products";
import { Product } from "@/types/product";
import { useFieldChainNav } from "@/hooks/use-field-chain-nav";

interface BatchPriceContext {
  batchId: string;
  batchNumber: string;
  purchasePrice: number;
  sellingPrice: number;
}

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData: Product | null;
  // When set, this row's "Selling price" edits this specific batch's own price
  // (checkout charges per-batch now) instead of the product's shared shelf price.
  batchContext?: BatchPriceContext | null;
  onSaved: (product: Product) => void;
}

// Editing only — a product can't exist without a stock batch (cost, expiry, quantity
// all live there), so new medicines are only ever created via a Purchase Order, which
// creates the product and its first batch together. This dialog just lets you correct
// an existing product's details afterwards.
export function ProductFormDialog({ open, onOpenChange, initialData, batchContext, onSaved }: ProductFormDialogProps) {
  const { categories, quickAddCategory } = useCategories();

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [barcode, setBarcode] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [reorderLevel, setReorderLevel] = useState("20");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // 0 name, 1 brand, 2 barcode, 3 category, 4 sellingPrice, 5 reorderLevel, 6 submit button.
  const { registerRef, handleKeyDown } = useFieldChainNav(7, [[0], [1], [2], [3], [4, 5]]);

  useEffect(() => {
    if (!open || !initialData) return;
    setName(initialData.name);
    setBrand(initialData.brand);
    setBarcode(initialData.barcode || "");
    setCategoryId(initialData.categoryId);
    setSellingPrice(String(batchContext ? batchContext.sellingPrice : initialData.sellingPrice));
    setReorderLevel(String(initialData.reorderLevel ?? 20));
    setError(null);
  }, [open, initialData, batchContext]);

  async function handleSubmit() {
    if (!initialData) return;
    if (!name.trim() || !categoryId || !sellingPrice) {
      setError("Name, category, and selling price are required.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        brand: brand.trim() || "Generic",
        barcode: barcode.trim() || undefined,
        categoryId,
        // The product's own shelf price only changes here when there's no specific
        // batch in play — otherwise it's left as-is and the batch call below is
        // what actually applies the edited price.
        sellingPrice: batchContext ? initialData.sellingPrice : Number(sellingPrice),
        reorderLevel: Number(reorderLevel) || 20,
      };
      const saved = await productsApi.update(initialData.id, payload);
      if (batchContext) {
        await productsApi.updateBatchPrice(batchContext.batchId, {
          purchasePrice: batchContext.purchasePrice,
          sellingPrice: Number(sellingPrice),
        });
      }
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save product.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit medicine</DialogTitle>
          <DialogDescription>
            {batchContext
              ? `Update this product's details — selling price below is for batch ${batchContext.batchNumber} only.`
              : "Update this product's details"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Product name</Label>
            <Input ref={registerRef(0)} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={handleKeyDown(0)} placeholder="e.g. Paracetamol 500mg" />
          </div>
          <div className="space-y-1.5">
            <Label>Brand</Label>
            <Input ref={registerRef(1)} value={brand} onChange={(e) => setBrand(e.target.value)} onKeyDown={handleKeyDown(1)} placeholder="Leave blank if generic" />
          </div>
          <div className="space-y-1.5">
            <Label>Barcode</Label>
            <Input ref={registerRef(2)} value={barcode} onChange={(e) => setBarcode(e.target.value)} onKeyDown={handleKeyDown(2)}
              placeholder="Leave blank to auto-generate an internal code" />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <CategoryCombobox
              categories={categories} value={categoryId} onChange={setCategoryId} onCreate={quickAddCategory}
              registerRef={registerRef(3)} onChainKeyDown={handleKeyDown(3)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Selling price (Rs.)</Label>
              <Input ref={registerRef(4)} type="number" step="0.01" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} onKeyDown={handleKeyDown(4)} />
            </div>
            <div className="space-y-1.5">
              <Label>Reorder level</Label>
              <Input ref={registerRef(5)} type="number" min={0} value={reorderLevel} onChange={(e) => setReorderLevel(e.target.value)} onKeyDown={handleKeyDown(5)} />
            </div>
          </div>
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
          <Button ref={registerRef(6)} onClick={handleSubmit} onKeyDown={handleKeyDown(6)} disabled={submitting}>
            {submitting ? "Saving..." : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
