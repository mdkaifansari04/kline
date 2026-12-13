"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  max,
  onChange,
  label,
  size = "default",
}: {
  value: number;
  max: number;
  onChange: (next: number) => void;
  label: string;
  size?: "default" | "sm";
}) {
  const h = size === "sm" ? "h-8" : "h-11";
  const w = size === "sm" ? "w-8" : "w-11";
  const btn = cn(
    "inline-flex items-center justify-center text-text transition-colors duration-150 hover:bg-subtle disabled:opacity-40 disabled:hover:bg-white",
    h,
    w,
  );
  return (
    <div className={cn("inline-flex items-center rounded-md border border-border bg-white", h)} role="group" aria-label={label}>
      <button type="button" className={cn(btn, "rounded-l-md")} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        <Minus className="size-4" strokeWidth={1.5} />
      </button>
      <span className="min-w-8 px-1 text-center text-sm font-medium tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={cn(btn, "rounded-r-md")} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <Plus className="size-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
