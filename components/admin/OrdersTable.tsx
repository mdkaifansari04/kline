import Link from "next/link";
import type { OrderStatus, PaymentStatus } from "@prisma/client";
import { PaymentBadge, StatusBadge } from "@/components/StatusBadge";
import { EmptyRow, Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";

export type OrderRow = {
  id: string;
  number: string;
  createdAt: Date;
  status: OrderStatus;
  totalPaise: number;
  user: { email: string; name: string };
  items: { quantity: number }[];
  payments: { status: PaymentStatus }[];
};

/** The best payment state to show for an order: captured wins, then the latest attempt. */
export function paymentState(payments: { status: PaymentStatus }[]): PaymentStatus | null {
  if (payments.some((p) => p.status === "CAPTURED")) return "CAPTURED";
  return payments[0]?.status ?? null;
}

export function OrdersTable({ orders, empty }: { orders: OrderRow[]; empty: string }) {
  return (
    <Table>
      <THead>
        <Tr>
          <Th>Order #</Th>
          <Th>Date</Th>
          <Th>Customer</Th>
          <Th numeric>Items</Th>
          <Th numeric>Total</Th>
          <Th>Payment</Th>
          <Th>Status</Th>
        </Tr>
      </THead>
      <TBody>
        {orders.length === 0 ? <EmptyRow colSpan={7}>{empty}</EmptyRow> : null}
        {orders.map((o) => (
          <Tr key={o.id}>
            <Td>
              <Link href={`/admin/orders/${o.id}`} className="rounded-md font-mono font-medium underline-offset-4 hover:text-accent hover:underline">
                {o.number}
              </Link>
            </Td>
            <Td className="whitespace-nowrap text-muted">{formatDate(o.createdAt)}</Td>
            <Td>{o.user.email}</Td>
            <Td numeric>{o.items.reduce((n, i) => n + i.quantity, 0)}</Td>
            <Td numeric>{formatINR(o.totalPaise)}</Td>
            <Td>
              <PaymentBadge status={paymentState(o.payments)} />
            </Td>
            <Td>
              <StatusBadge status={o.status} />
            </Td>
          </Tr>
        ))}
      </TBody>
    </Table>
  );
}

export const orderRowInclude = {
  user: { select: { email: true, name: true } },
  items: { select: { quantity: true } },
  payments: { select: { status: true }, orderBy: { createdAt: "desc" as const } },
};
