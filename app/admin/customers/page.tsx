import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/PageHeader";
import { EmptyRow, Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { SALE_STATUSES } from "@/lib/orders";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  await requireAdmin();
  const customers = await db.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, createdAt: true, orders: { select: { status: true, totalPaise: true } } },
  });

  return (
    <>
      <PageHeader
        title="Customers"
        description={`${customers.length} ${customers.length === 1 ? "customer" : "customers"}. Total spent counts paid orders that were not cancelled.`}
      />
      <Table>
        <THead>
          <Tr>
            <Th>Name</Th>
            <Th>Email</Th>
            <Th>Joined</Th>
            <Th numeric>Orders</Th>
            <Th numeric>Total spent</Th>
          </Tr>
        </THead>
        <TBody>
          {customers.length === 0 ? <EmptyRow colSpan={5}>No customers yet.</EmptyRow> : null}
          {customers.map((c) => {
            const spent = c.orders.filter((o) => SALE_STATUSES.includes(o.status)).reduce((n, o) => n + o.totalPaise, 0);
            return (
              <Tr key={c.id}>
                <Td>
                  <Link
                    href={`/admin/orders?q=${encodeURIComponent(c.email)}`}
                    className="rounded-md font-medium underline-offset-4 hover:text-accent hover:underline"
                    aria-label={`Orders of ${c.name}`}
                  >
                    {c.name}
                  </Link>
                </Td>
                <Td>{c.email}</Td>
                <Td className="whitespace-nowrap text-muted">{formatDate(c.createdAt)}</Td>
                <Td numeric>{c.orders.length}</Td>
                <Td numeric>{formatINR(spent)}</Td>
              </Tr>
            );
          })}
        </TBody>
      </Table>
    </>
  );
}
