import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { orderWhere, readOrderFilters } from "@/lib/admin-queries";

function cell(value: string | number) {
  let s = String(value);
  // Stop spreadsheet apps from treating a cell as a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: Request) {
  // Admin APIs answer 404 to everyone else, the same as admin pages.
  if (!(await isAdmin())) return new NextResponse("Not found", { status: 404 });

  const url = new URL(req.url);
  const filters = readOrderFilters((k) => url.searchParams.get(k));
  const orders = await db.order.findMany({
    where: orderWhere(filters),
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { email: true } },
      items: { select: { quantity: true } },
      payments: { where: { status: "CAPTURED" }, select: { razorpayPaymentId: true }, take: 1 },
    },
  });

  const rows = [
    ["number", "date", "customer email", "items", "total (₹)", "status", "payment id"],
    ...orders.map((o) => [
      o.number,
      o.createdAt.toISOString(),
      o.user.email,
      o.items.reduce((n, i) => n + i.quantity, 0),
      (o.totalPaise / 100).toFixed(2),
      o.status,
      o.payments[0]?.razorpayPaymentId ?? "",
    ]),
  ];
  // BOM so Excel reads the rupee sign in the header correctly.
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="keyline-orders-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
