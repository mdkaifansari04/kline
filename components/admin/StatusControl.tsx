"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { changeOrderStatusAction } from "@/app/admin/actions";
import { manualNextStatuses, STATUS_LABEL } from "@/lib/orders";

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  PACKED: "Mark as packed",
  SHIPPED: "Mark as shipped",
  DELIVERED: "Mark as delivered",
  CANCELLED: "Cancel order",
};

/** Offers only the next valid step (and Cancel where allowed). The server checks the same rules again. */
export function StatusControl({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [pending, startTransition] = useTransition();
  const options = manualNextStatuses(status);
  const restoresStock = status === "PAID" || status === "PACKED";

  if (options.length === 0) {
    return (
      <p className="text-muted">
        {status === "PENDING_PAYMENT"
          ? "Waiting for payment. The order becomes paid only when the payment is confirmed."
          : `This order is ${STATUS_LABEL[status].toLowerCase()}. No further changes are possible.`}
      </p>
    );
  }

  function change(toStatus: OrderStatus) {
    startTransition(async () => {
      const res = await changeOrderStatusAction({ orderId, toStatus, note });
      if (res.ok) {
        toast(`Order moved to ${STATUS_LABEL[toStatus].toLowerCase()}`);
        setNote("");
        setConfirmCancel(false);
        router.refresh();
      } else {
        toast(res.error);
      }
    });
  }

  return (
    <div className="space-y-3">
      {status === "PENDING_PAYMENT" ? (
        <p className="text-muted">Waiting for payment. It can be cancelled, but only a confirmed payment can mark it paid.</p>
      ) : null}
      <Field label="Note (optional)" htmlFor="status-note">
        <Textarea id="status-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className="min-h-20" placeholder="Shown in the order history" />
      </Field>
      <div className="flex flex-wrap gap-2">
        {options
          .filter((s) => s !== "CANCELLED")
          .map((s) => (
            <Button key={s} onClick={() => change(s)} disabled={pending}>
              {ACTION_LABEL[s]}
            </Button>
          ))}
        {options.includes("CANCELLED") ? (
          <Dialog open={confirmCancel} onOpenChange={setConfirmCancel}>
            <Button variant="secondary" className="text-danger" onClick={() => setConfirmCancel(true)} disabled={pending}>
              Cancel order
            </Button>
            <DialogContent
              title="Cancel this order?"
              description={
                restoresStock
                  ? "The items go back into stock and the order can't be reopened. No refund is made: this is a demo store."
                  : "The order can't be reopened."
              }
            >
              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="secondary">Keep order</Button>
                </DialogClose>
                <Button variant="destructive" onClick={() => change("CANCELLED")} disabled={pending}>
                  {pending ? "Cancelling" : "Cancel order"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        ) : null}
      </div>
    </div>
  );
}
