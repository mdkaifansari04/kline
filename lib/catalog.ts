import { db } from "./db";

export const cardSelect = {
  id: true,
  slug: true,
  name: true,
  tagline: true,
  pricePaise: true,
  compareAtPaise: true,
  imageUrl: true,
  stock: true,
  lowStockThreshold: true,
  createdAt: true,
  category: { select: { slug: true, name: true } },
} as const;

const SHOP_ORDER = ["keyboards", "keycaps", "switches", "accessories"];

export async function getCategories() {
  const categories = await db.category.findMany({
    select: { id: true, name: true, slug: true, _count: { select: { products: { where: { active: true } } } } },
  });
  return categories.sort((a, b) => {
    const ia = SHOP_ORDER.indexOf(a.slug);
    const ib = SHOP_ORDER.indexOf(b.slug);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.name.localeCompare(b.name);
  });
}
