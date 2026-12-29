import { prisma } from "../../config/db";
import { AppError } from "../../common/errors/app-error";
import { matchesSearch } from "../../common/utils/normalize-search";

interface ProductInput {
  name: string;
  brand: string;
  barcode?: string;
  categoryId: string;
  defaultSupplierId?: string;
  sellingPrice: number;
  reorderLevel?: number;
  description?: string;
}

export function generateInternalBarcode() {
  // Timestamp alone can collide when several new products are created within the
  // same millisecond (e.g. multiple new brands in one purchase order submission).
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `INT-${Date.now()}-${random}`;
}

export const productsService = {
  async search(query?: string) {
    if (!query) {
      return prisma.product.findMany({
        where: { isActive: true },
        include: { category: true },
        orderBy: { name: "asc" },
        take: 20,
      });
    }

    // A plain SQL `contains` is punctuation-sensitive (searching "co amox"
    // wouldn't find "CO-AMOXICLAV"), so this fetches active products and
    // matches in-memory instead — plenty fast at a single shop's catalog size.
    const products = await prisma.product.findMany({
      where: { isActive: true },
      include: { category: true },
      orderBy: { name: "asc" },
    });
    return products
      .filter((p) => matchesSearch(p.name, query) || matchesSearch(p.brand, query) || (p.barcode && matchesSearch(p.barcode, query)))
      .slice(0, 20);
  },

  findByBarcode(barcode: string) {
    return prisma.product.findFirst({ where: { barcode, isActive: true } });
  },

  async create(data: ProductInput) {
    try {
      return await prisma.product.create({
        data: { ...data, barcode: data.barcode?.trim() || generateInternalBarcode() },
      });
    } catch (err: any) {
      if (err.code === "P2002") throw new AppError("That barcode is already in use by another product.");
      throw err;
    }
  },

  async listWithStock() {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    include: {
      category: true,
      stockBatches: { where: { quantityOnHand: { gt: 0 } }, orderBy: { expiryDate: "asc" } },
    },
    orderBy: { name: "asc" },
  });

  return products.map((p) => {
    const totalQuantity = p.stockBatches.reduce((sum, b) => sum + b.quantityOnHand, 0);
    const earliestBatch = p.stockBatches[0];
    return {
      id: p.id,
      name: p.name,
      brand: p.brand,
      barcode: p.barcode,
      category: p.category.name,
      categoryId: p.categoryId,
      // Reference/shelf price only — checkout always charges the specific
      // batch's own sellingPrice (see batches[] below and sales.service.ts).
      sellingPrice: earliestBatch ? Number(earliestBatch.sellingPrice) : Number(p.sellingPrice),
      purchasePrice: earliestBatch ? Number(earliestBatch.purchasePrice) : null,
      reorderLevel: p.reorderLevel,
      totalQuantity,
      batchCount: p.stockBatches.length,
      primaryBatchNumber: earliestBatch?.batchNumber ?? null,
      nearestExpiry: earliestBatch?.expiryDate ?? null,
      batches: p.stockBatches.map((b) => ({
        batchId: b.id,
        productId: p.id,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        quantityOnHand: b.quantityOnHand,
        purchasePrice: Number(b.purchasePrice),
        sellingPrice: Number(b.sellingPrice),
      })),
    };
  });
},

  async updateBatch(batchId: string, data: { batchNumber: string; expiryDate: string; sellingPrice: number }) {
    const batch = await prisma.stockBatch.findUnique({ where: { id: batchId } });
    if (!batch) throw new AppError("Batch not found", 404);
    // Purchase price and quantity are never edited here — they reflect what was
    // actually received, not something to retroactively change after the fact.
    return prisma.stockBatch.update({
      where: { id: batchId },
      data: { batchNumber: data.batchNumber.trim(), expiryDate: new Date(data.expiryDate), sellingPrice: data.sellingPrice },
    });
  },

  async update(id: string, data: ProductInput) {
    try {
      return await prisma.product.update({
        where: { id },
        data: { ...data, barcode: data.barcode?.trim() || undefined },
      });
    } catch (err: any) {
      if (err.code === "P2002") throw new AppError("That barcode is already in use by another product.");
      throw err;
    }
  },

  async remove(id: string) {
    try {
      await prisma.product.delete({ where: { id } });
      return { archived: false };
    } catch (err: any) {
      if (err.code === "P2003") {
        // Has stock batches or transaction history — archive instead of destroying data
        await prisma.product.update({ where: { id }, data: { isActive: false } });
        return { archived: true };
      }
      throw err;
    }
  },
};

