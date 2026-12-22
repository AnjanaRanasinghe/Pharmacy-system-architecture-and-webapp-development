import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon, ArrowUp, ArrowDown } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string;
  trend: string;
  trendDirection: "up" | "down" | "neutral";
  icon: LucideIcon;
  iconBg: string;
  // When set, the whole card links there (e.g. the dashboard tiles jumping to
  // the relevant Medicines/Reports view).
  href?: string;
}

export function StatCard({ label, value, trend, trendDirection, icon: Icon, iconBg, href }: StatCardProps) {
  const card = (
    <Card className={cn(href && "transition-colors hover:bg-blue-50/40 hover:shadow-md hover:ring-blue-200")}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <p className="text-sm text-muted-foreground">{label}</p>
          <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg text-white", iconBg)}>
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-2 text-2xl font-semibold">{value}</p>
        {trendDirection === "neutral" ? (
          <p className="mt-1 text-xs text-muted-foreground">{trend}</p>
        ) : (
          <p className={cn("mt-1 flex items-center gap-1 text-xs", trendDirection === "up" ? "text-green-600" : "text-red-500")}>
            {trendDirection === "up" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
            {trend}
          </p>
        )}
      </CardContent>
    </Card>
  );

  return href ? <Link href={href} className="block">{card}</Link> : card;
}
