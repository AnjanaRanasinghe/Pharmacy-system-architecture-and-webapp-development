-- Each stock batch now carries its own selling price, so checkout can charge
-- the price that batch was actually received at instead of the product's
-- single shared shelf price (which gets overwritten on every new purchase).

-- AlterTable
ALTER TABLE "stock_batches" ADD COLUMN "selling_price" DECIMAL(10,2);

-- Backfill: prefer the linked purchase item's selling price (exact, per batch)...
UPDATE "stock_batches" sb
SET "selling_price" = pi."selling_price"
FROM "purchase_items" pi
WHERE sb."purchase_item_id" = pi."id";

-- ...falling back to the product's current shelf price for any batch with no
-- linked purchase item (shouldn't normally happen, but keeps the column total).
UPDATE "stock_batches" sb
SET "selling_price" = p."selling_price"
FROM "products" p
WHERE sb."product_id" = p."id" AND sb."selling_price" IS NULL;

-- AlterTable
ALTER TABLE "stock_batches" ALTER COLUMN "selling_price" SET NOT NULL;
