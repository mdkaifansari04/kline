import type { OrderStatus, Prisma } from "@prisma/client";

export const ALL_STATUSES: OrderStatus[] = ["PENDING_PAYMENT", "PAID", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"];

export type OrderFilters = { status: string; from: string; to: string; q: string };

const one = (v: string | string[] | undefined | null) => (Array.isArray(v) ? v[0] : v) ?? "";
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T00:00:00`).getTime());

export function readOrderFilters(get: (key: string) => string | string[] | undefined | null): OrderFilters {
  const status = one(get("status"));
  const from = one(get("from"));
  const to = one(get("to"));
  return {
    status: (ALL_STATUSES as string[]).includes(status) ? status : "",
    from: isDate(from) ? from : "",
    to: isDate(to) ? to : "",
    q: one(get("q")).trim().slice(0, 100),
  };
}

/** One filter definition shared by the orders table and the CSV export, so the export matches the screen. */
export function orderWhere(f: OrderFilters): Prisma.OrderWhereInput {
  const createdAt: Prisma.DateTimeFilter = {};
  if (f.from) createdAt.gte = new Date(`${f.from}T00:00:00`);
  if (f.to) createdAt.lte = new Date(`${f.to}T23:59:59.999`);
  return {
    ...(f.status ? { status: f.status as OrderStatus } : {}),
    ...(f.from || f.to ? { createdAt } : {}),
    ...(f.q ? { OR: [{ number: { contains: f.q, mode: "insensitive" } }, { user: { email: { contains: f.q, mode: "insensitive" } } }] } : {}),
  };
}

export function orderFilterQuery(f: OrderFilters) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) params.set(k, v);
  return params.toString();
}
