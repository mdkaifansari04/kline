import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  password: z.string().min(8, "Use at least 8 characters").max(100),
});

export const addressSchema = z.object({
  shipName: z.string().trim().min(2, "Enter the full name").max(80),
  shipPhone: z
    .string()
    .trim()
    .regex(/^[+]?[0-9 ]{10,14}$/, "Enter a valid phone number"),
  shipLine1: z.string().trim().min(3, "Enter the address").max(120),
  shipLine2: z.string().trim().max(120).optional().default(""),
  shipCity: z.string().trim().min(2, "Enter the city").max(60),
  shipState: z.string().trim().min(2, "Enter the state").max(60),
  shipPincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a 6-digit PIN code"),
});
export type AddressInput = z.infer<typeof addressSchema>;

export const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1, "Your cart is empty")
    .max(50),
  address: addressSchema,
});

export const retrySchema = z.object({ orderId: z.string().min(1) });

export const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_signature: z.string().min(1).max(200),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
  sku: z.string().trim().min(2, "Enter a SKU").max(40),
  categoryId: z.string().min(1, "Choose a category"),
  tagline: z.string().trim().min(2, "Enter a short spec line").max(120),
  description: z.string().trim().min(10, "Write a short description").max(2000),
  pricePaise: z.number().int().min(100, "Enter a price").max(100_000_000),
  compareAtPaise: z.number().int().min(100).max(100_000_000).nullable(),
  // An https link, or a photo bundled with the site under /products/.
  imageUrl: z
    .string()
    .trim()
    .refine(
      (v) => /^\/products\/[a-z0-9._-]+\.(jpe?g|png|webp)$/i.test(v) || /^https:\/\/[^\s]+$/i.test(v),
      "Use an https image URL or a /products/ image path",
    )
    .nullable(),
  specs: z.array(z.tuple([z.string().trim().min(1).max(60), z.string().trim().min(1).max(200)])).max(20),
  featured: z.boolean(),
  active: z.boolean(),
  lowStockThreshold: z.number().int().min(0).max(10_000),
  initialStock: z.number().int().min(0).max(100_000).optional(),
});
export type ProductInput = z.infer<typeof productSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(40),
});

export const stockAdjustSchema = z.object({
  productId: z.string().min(1),
  change: z
    .number()
    .int("Use a whole number")
    .min(-100_000)
    .max(100_000)
    .refine((n) => n !== 0, "Enter a quantity other than 0"),
  reason: z.enum(["RESTOCK", "CORRECTION", "DAMAGED"]),
  note: z.string().trim().max(200).optional().default(""),
});

export const statusChangeSchema = z.object({
  orderId: z.string().min(1),
  toStatus: z.enum(["PACKED", "SHIPPED", "DELIVERED", "CANCELLED"]),
  note: z.string().trim().max(300).optional().default(""),
});
