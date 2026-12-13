"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { adjustStockAction } from "@/app/admin/actions";

const REASONS = [
  { value: "RESTOCK", label: "Restock", hint: "New units received. Use a positive quantity." },
  { value: "CORRECTION", label: "Correction", hint: "Fix a counting mistake. Positive or negative." },
  { value: "DAMAGED", label: "Damaged", hint: "Units written off. Use a negative quantity." },
] as const;

export function AdjustStock({ productId, name, stock }: { productId: string; name: string; stock: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [change, setChange] = useState("");
  const [reason, setReason] = useState<(typeof REASONS)[number]["value"]>("RESTOCK");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const parsed = /^[+-]?\d+$/.test(change.trim()) ? Number(change.trim()) : null;
  const after = parsed === null ? null : stock + parsed;

  function reset() {
    setChange("");
    setReason("RESTOCK");
    setNote("");
    setErrors({});
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (parsed === null) {
      setErrors({ change: "Enter a whole number, for example 10 or -2" });
      return;
    }
    startTransition(async () => {
      const res = await adjustStockAction({ productId, change: parsed, reason, note });
      if (res.ok) {
        toast("Stock updated", { description: `${name}: ${parsed > 0 ? "+" : ""}${parsed}` });
        setOpen(false);
        reset();
        router.refresh();
      } else {
        setErrors(res.fieldErrors ?? {});
        if (!res.fieldErrors) toast(res.error);
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) reset();
      }}
    >
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-label={`Adjust stock for ${name}`}>
        Adjust stock
      </Button>
      <DialogContent title="Adjust stock" description={`${name}. Current stock: ${stock}`}>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Field label="Reason" htmlFor="adjust-reason" hint={REASONS.find((r) => r.value === reason)?.hint}>
            <Select id="adjust-reason" value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}>
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Quantity (+ or −)"
            htmlFor="adjust-change"
            error={errors.change}
            hint={after !== null ? `Stock after this change: ${after}` : "For example 10 to add, -2 to remove"}
          >
            <Input
              id="adjust-change"
              value={change}
              onChange={(e) => setChange(e.target.value)}
              inputMode="numeric"
              className="font-mono"
              aria-invalid={Boolean(errors.change)}
              autoFocus
            />
          </Field>
          <Field label="Note (optional)" htmlFor="adjust-note" error={errors.note}>
            <Textarea id="adjust-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className="min-h-20" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving" : "Save adjustment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
