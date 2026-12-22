"use client";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, LabelList, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CategoryDistributionEntry } from "@/types/dashboard";

// A pie/donut stops being readable past a handful of slices — this pharmacy's
// real category list runs to 50+, almost all slivers. Ranked horizontal bars
// read exactly (one shared baseline) instead of forcing the eye to compare
// wedge angles, and folding the long tail into "Other" keeps the list short
// enough to label every row directly.
const MAX_ROWS = 6;
const BAR_COLOR = "#3b82f6";
const OTHER_COLOR = "#cbd5e1";
const Y_AXIS_WIDTH = 150;

interface Row {
  name: string;
  value: number;
  isOther?: boolean;
}

function buildRows(data: CategoryDistributionEntry[]): Row[] {
  if (data.length <= MAX_ROWS + 1) return data;
  const top = data.slice(0, MAX_ROWS);
  const rest = data.slice(MAX_ROWS);
  const otherValue = Math.round(rest.reduce((sum, d) => sum + d.value, 0) * 100) / 100;
  return [...top, { name: "Other", value: otherValue, isOther: true }];
}

function truncate(name: string, max = 20) {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

function CategoryTick({ x, y, payload }: { x: number; y: number; payload: { value: string } }) {
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fontSize={12} fill="var(--muted-foreground)">
      {truncate(payload.value)}
      <title>{payload.value}</title>
    </text>
  );
}

export function CategoryDistributionChart({ data }: { data: CategoryDistributionEntry[] }) {
  const rows = buildRows(data);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-semibold">Medicine Categories Distribution</CardTitle>
        <Link href="/categories" className="text-xs font-medium text-blue-600 hover:underline">
          View all
        </Link>
      </CardHeader>
      <CardContent className="h-[280px]">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No medicines yet.</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 36, left: 4, bottom: 4 }}>
              <XAxis type="number" hide domain={[0, "dataMax"]} />
              <YAxis
                type="category"
                dataKey="name"
                width={Y_AXIS_WIDTH}
                tickLine={false}
                axisLine={false}
                tick={CategoryTick as never}
              />
              <Tooltip
                cursor={{ fill: "var(--muted)" }}
                formatter={((value: unknown) => [`${value}%`, "Share of medicines"]) as never}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
                {rows.map((row) => (
                  <Cell key={row.name} fill={row.isOther ? OTHER_COLOR : BAR_COLOR} />
                ))}
                <LabelList dataKey="value" position="right" formatter={((v: unknown) => `${v}%`) as never} fontSize={12} fill="var(--foreground)" />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
