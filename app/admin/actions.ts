"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupeesToPaise } from "@/lib/money";
import { changeOrderStatus } from "@/lib/orders";
import { applyStockChange } from "@/lib/stock";
import { slugify } from "@/lib/utils";
import { categorySchema, productSchema, statusChangeSchema, stockAdjustSchema } from "@/lib/validators";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

function issuesToFields(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

const refresh = () => revalidatePath("/", "layout");

// ---------- Products ----------

export type ProductFormValues = {
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  tagline: string;
  description: string;
  price: string; // rupees, as typed
  compareAt: string;
  imageUrl: string;
  specs: [string, string][];
  featured: boolean;
  active: boolean;
  lowStockThreshold: string;
  initialStock: string;
};

export async function saveProductAction(id: string | null, values: ProductFormValues): Promise<ActionResult> {
  const admin = await requireAdmin();

  const fieldErrors: Record<string, string> = {};
  const pricePaise = rupeesToPaise(String(values.price ?? ""));
  if (pricePaise === null) fieldErrors.price = "Enter a price in rupees, for example 8499 or 8499.50";
  const compareRaw = String(values.compareAt ?? "").trim();
  const compareAtPaise = compareRaw ? rupeesToPaise(compareRaw) : null;
  if (compareRaw && compareAtPaise === null) fieldErrors.compareAt = "Enter a price in rupees";
  if (pricePaise !== null && compareAtPaise !== null && compareAtPaise <= pricePaise) {
    fieldErrors.compareAt = "The compare-at price must be higher than the price";
  }
  const threshold = Number(String(values.lowStockThreshold ?? "").trim());
  const initial = Number(String(values.initialStock ?? "0").trim() || "0");

  const parsed = productSchema.safeParse({
    name: values.name,
    slug: values.slug,
    sku: values.sku,
    categoryId: values.categoryId,
    tagline: values.tagline,
    description: values.description,
    pricePaise: pricePaise ?? 0,
    compareAtPaise: fieldErrors.compareAt ? null : compareAtPaise,
    imageUrl: String(values.imageUrl ?? "").trim() || null,
    specs: Array.isArray(values.specs) ? values.specs.filter(([k, v]) => String(k).trim() || String(v).trim()) : [],
    featured: Boolean(values.featured),
    active: Boolean(values.active),
    lowStockThreshold: threshold,
    initialStock: id ? undefined : initial,
  });
  if (!parsed.success) {
    const zodFields = issuesToFields(parsed.error.issues);
    if (zodFields.pricePaise) zodFields.price = zodFields.price ?? zodFields.pricePaise;
    if (zodFields.specs) zodFields.specs = "Fill in both the name and the value of every spec row";
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: { ...zodFields, ...fieldErrors } };
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, error: "Check the highlighted fields.", fieldErrors };

  const d = parsed.data;
  const specKeys = d.specs.map(([k]) => k.toLowerCase());
  if (new Set(specKeys).size !== specKeys.length) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: { specs: "Each spec name can be used once" } };
  }
  const data = {
    name: d.name,
    slug: d.slug,
    sku: d.sku,
    categoryId: d.categoryId,
    tagline: d.tagline,
    description: d.description,
    pricePaise: d.pricePaise,
    compareAtPaise: d.compareAtPaise,
    imageUrl: d.imageUrl,
    specs: JSON.stringify(Object.fromEntries(d.specs)),
    featured: d.featured,
    active: d.active,
    lowStockThreshold: d.lowStockThreshold,
  };

  try {
    let productId = id;
    if (id) {
      // Stock is deliberately not editable here: it only changes through Inventory.
      await db.product.update({ where: { id }, data });
    } else {
      const created = await db.$transaction(async (tx) => {
        const product = await tx.product.create({ data: { ...data, stock: d.initialStock ?? 0 } });
        await tx.stockMovement.create({
          data: {
            productId: product.id,
            change: d.initialStock ?? 0,
            reason: "INITIAL",
            note: "Opening stock",
            actor: admin.email ?? "admin",
          },
        });
        return product;
      });
      productId = created.id;
    }
    refresh();
    return { ok: true, id: productId ?? undefined };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002") {
        const target = String((err.meta as { target?: unknown })?.target ?? "");
        const field = target.includes("sku") ? "sku" : "slug";
        return { ok: false, error: "Check the highlighted fields.", fieldErrors: { [field]: `This ${field === "sku" ? "SKU" : "slug"} is already in use` } };
      }
      if (err.code === "P2003" || err.code === "P2025") return { ok: false, error: "The product or its category no longer exists." };
    }
    throw err;
  }
}

export async function toggleProductActiveAction(id: string): Promise<void> {
  await requireAdmin();
  const product = await db.product.findUnique({ where: { id }, select: { active: true } });
  if (!product) return;
  await db.product.update({ where: { id }, data: { active: !product.active } });
  refresh();
}

// ---------- Categories ----------

export async function createCategoryAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = categorySchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a name" };
  const slug = slugify(parsed.data.name);
  if (!slug) return { ok: false, error: "Use letters or numbers in the name" };
  try {
    await db.category.create({ data: { name: parsed.data.name, slug } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, error: "A category with this name already exists" };
    }
    throw err;
  }
  refresh();
  return { ok: true };
}

export async function renameCategoryAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const parsed = categorySchema.safeParse({ name: formData.get("name") });
  if (!id || !parsed.success) return { ok: false, error: parsed.success ? "Category not found" : (parsed.error.issues[0]?.message ?? "Enter a name") };
  try {
    // The slug stays the same so existing links keep working.
    await db.category.update({ where: { id }, data: { name: parsed.data.name } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002") return { ok: false, error: "A category with this name already exists" };
      if (err.code === "P2025") return { ok: false, error: "Category not found" };
    }
    throw err;
  }
  refresh();
  return { ok: true };
}

export async function deleteCategoryAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const count = await db.product.count({ where: { categoryId: id } });
  if (count > 0) {
    return { ok: false, error: `This category has ${count} ${count === 1 ? "product" : "products"}. Move or remove them first.` };
  }
  await db.category.deleteMany({ where: { id } });
  refresh();
  return { ok: true };
}

// ---------- Inventory ----------

export async function adjustStockAction(input: { productId: string; change: number; reason: string; note: string }): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = stockAdjustSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: issuesToFields(parsed.error.issues) };
  const { productId, change, reason, note } = parsed.data;

  if (reason === "RESTOCK" && change < 0) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: { change: "A restock adds stock. Use a positive quantity" } };
  }
  if (reason === "DAMAGED" && change > 0) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: { change: "Damaged stock is removed. Use a negative quantity" } };
  }

  const result = await db.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: productId }, select: { stock: true } });
    if (!product) return { ok: false, error: "Product not found." } as const;
    if (product.stock + change < 0) {
      return {
        ok: false,
        error: "Check the highlighted fields.",
        fieldErrors: { change: `Only ${product.stock} in stock. Stock can't go below 0` },
      } as const;
    }
    await applyStockChange(tx, { productId, change, reason, note, actor: admin.email ?? "admin" });
    return { ok: true } as const;
  });
  if (result.ok) refresh();
  return result;
}

// ---------- Orders ----------

export async function changeOrderStatusAction(input: { orderId: string; toStatus: string; note: string }): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = statusChangeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "This status change is not allowed." };
  const result = await changeOrderStatus({
    orderId: parsed.data.orderId,
    toStatus: parsed.data.toStatus,
    note: parsed.data.note,
    actor: admin.email ?? "admin",
  });
  if (result.ok) refresh();
  return result;
}
