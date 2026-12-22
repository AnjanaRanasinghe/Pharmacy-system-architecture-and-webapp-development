import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Truck, Pencil, Trash2, Phone, Mail, MapPin } from "lucide-react";
import { Supplier } from "@/types/supplier";
import { formatCurrency } from "@/lib/utils/currency";

interface SupplierCardProps {
  supplier: Supplier;
  onEdit: (supplier: Supplier) => void;
  onDelete: (id: string) => void;
}

export function SupplierCard({ supplier, onEdit, onDelete }: SupplierCardProps) {
  // Only show a subtitle when it actually adds information — not when contact
  // person was left blank, or just re-typed the supplier's own name.
  const showContactPerson = supplier.contactPerson && supplier.contactPerson !== supplier.name;
  const contactLines = [
    { icon: Phone, value: supplier.phone },
    { icon: Mail, value: supplier.email },
    { icon: MapPin, value: supplier.address },
  ].filter((line) => line.value);

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Truck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{supplier.name}</p>
              {showContactPerson && (
                <p className="truncate text-sm text-muted-foreground">{supplier.contactPerson}</p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 gap-1">
            <Button variant="ghost" size="icon" aria-label="Edit supplier" onClick={() => onEdit(supplier)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Delete supplier" onClick={() => onDelete(supplier.id)}>
              <Trash2 className="h-4 w-4 text-red-500" />
            </Button>
          </div>
        </div>

        {contactLines.length > 0 && (
          <div className="mt-4 space-y-2 text-sm text-muted-foreground">
            {contactLines.map(({ icon: Icon, value }, i) => (
              <p key={i} className="flex items-center gap-2">
                <Icon className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{value}</span>
              </p>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t pt-3 text-sm">
          <span className="text-muted-foreground">Total purchases</span>
          <span className="font-semibold text-green-600">{formatCurrency(supplier.totalPurchases)}</span>
        </div>
      </CardContent>
    </Card>
  );
}