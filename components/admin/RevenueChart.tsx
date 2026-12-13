"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatINR } from "@/lib/money";

export type RevenuePoint = { day: string; label: string; paise: number };

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  const total = data.reduce((n, d) => n + d.paise, 0);
  return (
    <div
      className="h-64 w-full"
      role="img"
      aria-label={`Revenue per day for the last 14 days. Total ${formatINR(total)}.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: "var(--border)" }}
            tick={{ fill: "var(--text-muted)", fontSize: 12 }}
            interval="preserveStartEnd"
            minTickGap={16}
          />
          <YAxis
            width={48}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--text-muted)", fontSize: 12 }}
            tickFormatter={(v: number) => `₹${compact.format(v / 100)}`}
          />
          <Tooltip
            cursor={{ fill: "var(--bg-subtle)" }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as RevenuePoint;
              return (
                <div className="rounded-md border border-border bg-white px-3 py-2 text-xs shadow-sm">
                  <p className="text-muted">{p.day}</p>
                  <p className="font-mono font-medium tabular-nums">{formatINR(p.paise)}</p>
                </div>
              );
            }}
          />
          <Bar dataKey="paise" fill="var(--text)" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
