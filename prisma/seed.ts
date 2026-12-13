import { PrismaClient, type OrderStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { existsSync } from "node:fs";
import path from "node:path";

try {
  process.loadEnvFile();
} catch {
  // .env is optional: defaults below are used.
}

const db = new PrismaClient();

/** Photos live in public/products/<slug>.jpg. A product without one shows the placeholder. */
function photoFor(slug: string) {
  for (const ext of ["jpg", "jpeg", "png", "webp"]) {
    if (existsSync(path.join(process.cwd(), "public", "products", `${slug}.${ext}`))) return `/products/${slug}.${ext}`;
  }
  return null;
}

type SeedProduct = {
  name: string;
  slug: string;
  sku: string;
  tagline: string;
  description: string;
  specs: Record<string, string>;
  price: number; // rupees
  compareAt?: number;
  stock: number;
  featured?: boolean;
};

const catalog: Record<string, SeedProduct[]> = {
  Keyboards: [
    {
      name: "Keyline 75 Wireless",
      slug: "keyline-75-wireless",
      sku: "KB-75W-001",
      tagline: "75% · Gasket mount · Hot-swap · Tri-mode wireless",
      description:
        "A compact 75% board with a gasket-mounted plate and a soft, even typing feel. It connects over Bluetooth, 2.4 GHz or USB-C, and the hot-swap sockets take any 3-pin or 5-pin switch.",
      specs: {
        Layout: "75%, 84 keys",
        Mounting: "Gasket",
        Connectivity: "Bluetooth 5.1, 2.4 GHz, USB-C",
        Battery: "4000 mAh",
        Case: "CNC aluminium",
        Weight: "1.4 kg",
      },
      price: 12499,
      compareAt: 13999,
      stock: 18,
      featured: true,
    },
    {
      name: "Keyline 65 Aluminium",
      slug: "keyline-65-aluminium",
      sku: "KB-65A-002",
      tagline: "65% · Aluminium case · Hot-swap · Wired",
      description:
        "A 65% layout in a solid aluminium case, with arrow keys kept and the function row dropped. Pre-lubed stabilisers and a foam-damped plate keep the sound low and clean.",
      specs: {
        Layout: "65%, 68 keys",
        Mounting: "Top mount",
        Connectivity: "USB-C",
        Case: "Anodised aluminium",
        Plate: "Polycarbonate",
        Weight: "1.1 kg",
      },
      price: 9999,
      stock: 12,
      featured: true,
    },
    {
      name: "Keyline TKL Classic",
      slug: "keyline-tkl-classic",
      sku: "KB-TKL-003",
      tagline: "Tenkeyless · Tray mount · PBT keycaps",
      description:
        "A straightforward tenkeyless board with a full function row and navigation cluster. It ships with doubleshot PBT keycaps and linear switches, ready to use out of the box.",
      specs: {
        Layout: "TKL, 87 keys",
        Mounting: "Tray mount",
        Connectivity: "USB-C",
        Keycaps: "Doubleshot PBT",
        Switches: "Linear, 45 g",
      },
      price: 7499,
      stock: 3,
    },
    {
      name: "Keyline 60 Compact",
      slug: "keyline-60-compact",
      sku: "KB-60C-004",
      tagline: "60% · Polycarbonate case · Hot-swap",
      description:
        "The smallest board in the range: 61 keys, with arrows and navigation on a function layer. The polycarbonate case keeps it light enough to carry every day.",
      specs: {
        Layout: "60%, 61 keys",
        Mounting: "Tray mount",
        Connectivity: "USB-C",
        Case: "Polycarbonate",
        Weight: "620 g",
      },
      price: 5999,
      stock: 22,
    },
  ],
  Keycaps: [
    {
      name: "PBT Graphite Set",
      slug: "pbt-graphite-set",
      sku: "KC-GRA-001",
      tagline: "Cherry profile · Doubleshot PBT · 142 keys",
      description:
        "A dark grey doubleshot PBT set with crisp legends that will not fade. The 142 keys cover 60% to full-size layouts, including split spacebars.",
      specs: {
        Profile: "Cherry",
        Material: "Doubleshot PBT",
        Keys: "142",
        Thickness: "1.5 mm",
        Compatibility: "MX-style stems",
      },
      price: 3299,
      stock: 25,
      featured: true,
    },
    {
      name: "Cherry Profile Cream Set",
      slug: "cherry-profile-cream-set",
      sku: "KC-CRM-002",
      tagline: "Cherry profile · Dye-sub PBT · 135 keys",
      description:
        "Warm cream keycaps with dye-sublimated legends in a muted charcoal. The textured PBT surface resists shine after long use.",
      specs: {
        Profile: "Cherry",
        Material: "Dye-sub PBT",
        Keys: "135",
        Thickness: "1.4 mm",
        Compatibility: "MX-style stems",
      },
      price: 2899,
      stock: 14,
    },
    {
      name: "Low Profile Slate Set",
      slug: "low-profile-slate-set",
      sku: "KC-SLT-003",
      tagline: "Low profile · PBT · 118 keys",
      description:
        "A flat, uniform low-profile set in slate grey. It suits compact builds where a shorter key height and shorter travel are preferred.",
      specs: {
        Profile: "Low profile, uniform",
        Material: "PBT",
        Keys: "118",
        Compatibility: "MX-style stems",
      },
      price: 2499,
      stock: 0,
    },
    {
      name: "Artisan Escape Key",
      slug: "artisan-escape-key",
      sku: "KC-ART-004",
      tagline: "Single key · Machined aluminium · 1u",
      description:
        "A single machined aluminium keycap for the escape position. Bead-blasted and anodised, with a shallow dish that matches Cherry row one.",
      specs: {
        Size: "1u",
        Material: "Anodised aluminium",
        Profile: "Cherry row 1",
        Compatibility: "MX-style stems",
      },
      price: 899,
      stock: 40,
    },
  ],
  Switches: [
    {
      name: "Linear Silent 35-pack",
      slug: "linear-silent-35-pack",
      sku: "SW-LIN-001",
      tagline: "Linear · 45 g · Factory lubed · Silenced",
      description:
        "Smooth linear switches with dampened stems that soften both the bottom-out and the return. Factory lubed, so they can be installed without further work.",
      specs: {
        Type: "Linear, silent",
        Actuation: "45 g",
        Travel: "3.7 mm",
        Pins: "5-pin",
        Quantity: "35",
      },
      price: 1799,
      stock: 30,
      featured: true,
    },
    {
      name: "Tactile Crisp 35-pack",
      slug: "tactile-crisp-35-pack",
      sku: "SW-TAC-002",
      tagline: "Tactile · 55 g · Sharp bump · 5-pin",
      description:
        "A tactile switch with a pronounced bump right at the top of the keystroke. Long springs give a firm, even return.",
      specs: {
        Type: "Tactile",
        Actuation: "55 g",
        Travel: "3.5 mm",
        Pins: "5-pin",
        Quantity: "35",
      },
      price: 1899,
      stock: 3,
    },
    {
      name: "Clicky Blue 35-pack",
      slug: "clicky-blue-35-pack",
      sku: "SW-CLK-003",
      tagline: "Clicky · 50 g · Click jacket · 3-pin",
      description:
        "A traditional clicky switch with an audible click on every press. Best kept for rooms where nobody else is working.",
      specs: {
        Type: "Clicky",
        Actuation: "50 g",
        Travel: "4.0 mm",
        Pins: "3-pin",
        Quantity: "35",
      },
      price: 1499,
      stock: 27,
    },
    {
      name: "Switch Tester 12",
      slug: "switch-tester-12",
      sku: "SW-TST-004",
      tagline: "12 switches · Acrylic base · Clear keycaps",
      description:
        "Twelve different switches on an acrylic base, so you can compare linear, tactile and clicky options before buying a full set.",
      specs: {
        Switches: "12, mixed types",
        Base: "Acrylic",
        Keycaps: "Clear, included",
        Size: "80 × 60 mm",
      },
      price: 699,
      stock: 35,
    },
  ],
  Accessories: [
    {
      name: "Felt Desk Mat 90×40",
      slug: "felt-desk-mat-90x40",
      sku: "AC-MAT-001",
      tagline: "90 × 40 cm · Wool felt · Cork base",
      description:
        "A wool felt desk mat with a non-slip cork base. It covers a keyboard and mouse area and takes some of the sharpness out of the typing sound.",
      specs: {
        Size: "90 × 40 cm",
        Thickness: "4 mm",
        Top: "Wool felt",
        Base: "Cork",
        Colour: "Charcoal",
      },
      price: 1499,
      stock: 20,
    },
    {
      name: "Coiled USB-C Cable",
      slug: "coiled-usb-c-cable",
      sku: "AC-CBL-002",
      tagline: "1.5 m · Braided · Detachable aviator connector",
      description:
        "A braided USB-C to USB-A cable with a coiled section and a detachable metal connector, so the board can be unplugged at the desk.",
      specs: {
        Length: "1.5 m",
        Connectors: "USB-C to USB-A",
        Sleeve: "Braided nylon",
        Coil: "15 cm",
      },
      price: 1299,
      stock: 33,
    },
    {
      name: "Walnut Wrist Rest",
      slug: "walnut-wrist-rest",
      sku: "AC-WRS-003",
      tagline: "Solid walnut · 75% and TKL sizes · Oiled finish",
      description:
        "A wrist rest cut from a single piece of walnut and finished with oil. Rubber feet keep it in place, and the low angle suits most keyboard heights.",
      specs: {
        Material: "Solid walnut",
        Finish: "Natural oil",
        Length: "32 cm",
        Height: "18 mm",
        Feet: "Rubber",
      },
      price: 1999,
      stock: 9,
    },
    {
      name: "Keyline Wireless Mouse",
      slug: "keyline-wireless-mouse",
      sku: "AC-MSE-005",
      tagline: "Wireless · 2.4 GHz and Bluetooth · 1600 DPI",
      description:
        "A quiet, medium-sized mouse for everyday work. It pairs over a 2.4 GHz receiver or Bluetooth and runs for months on a single AA battery.",
      specs: {
        Connectivity: "2.4 GHz, Bluetooth 5.0",
        Sensor: "Optical, up to 1600 DPI",
        Buttons: "3, silent clicks",
        Battery: "1 × AA",
        Weight: "84 g",
      },
      price: 1599,
      stock: 24,
    },
    {
      name: "Lightweight Gaming Mouse",
      slug: "lightweight-gaming-mouse",
      sku: "AC-MSE-006",
      tagline: "Wired · 59 g · 26,000 DPI sensor",
      description:
        "A light, symmetrical mouse with a flexible paracord-style cable and PTFE feet. The high-resolution sensor tracks cleanly on cloth and hard pads.",
      specs: {
        Connectivity: "USB-C, wired",
        Sensor: "Optical, up to 26,000 DPI",
        "Polling rate": "1000 Hz",
        Buttons: "6",
        Weight: "59 g",
      },
      price: 3499,
      compareAt: 3999,
      stock: 15,
    },
    {
      name: "Keycap and Switch Puller",
      slug: "keycap-and-switch-puller",
      sku: "AC-PLR-004",
      tagline: "2-in-1 · Stainless steel · Wire keycap puller",
      description:
        "A two-ended tool: a wire keycap puller on one side and a switch puller on the other. Stainless steel, so it will not bend under stubborn switches.",
      specs: {
        Material: "Stainless steel",
        Ends: "Keycap puller, switch puller",
        Length: "11 cm",
        Weight: "38 g",
      },
      price: 299,
      stock: 60,
    },
  ],
};

type SeedOrder = {
  daysAgo: number;
  status: OrderStatus;
  lines: [slug: string, quantity: number][];
  method: string;
};

// Six past orders for the demo customer, spread over the last 14 days.
const pastOrders: SeedOrder[] = [
  { daysAgo: 13, status: "DELIVERED", lines: [["keyline-75-wireless", 1], ["pbt-graphite-set", 1]], method: "upi" },
  { daysAgo: 10, status: "DELIVERED", lines: [["linear-silent-35-pack", 2], ["keycap-and-switch-puller", 1]], method: "card" },
  { daysAgo: 8, status: "CANCELLED", lines: [["walnut-wrist-rest", 1]], method: "upi" },
  { daysAgo: 6, status: "SHIPPED", lines: [["keyline-65-aluminium", 1], ["coiled-usb-c-cable", 1]], method: "netbanking" },
  { daysAgo: 3, status: "PACKED", lines: [["felt-desk-mat-90x40", 1], ["cherry-profile-cream-set", 1]], method: "upi" },
  { daysAgo: 1, status: "PAID", lines: [["keyline-60-compact", 1], ["switch-tester-12", 1]], method: "card" },
];

const FLOW: OrderStatus[] = ["PENDING_PAYMENT", "PAID", "PACKED", "SHIPPED", "DELIVERED"];

function daysAgo(n: number, plusHours = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(11 + plusHours, 20, 0, 0);
  return d > new Date() ? new Date() : d;
}

/** True when DATABASE_URL points at this machine. */
function isLocalDatabase() {
  try {
    const host = new URL(process.env.DATABASE_URL ?? "").hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
  } catch {
    return false;
  }
}

/**
 * The seed wipes every table. Against a hosted database (Neon, production) it only runs when
 * SEED_ALLOW_REMOTE=true is set, and only with a real admin password, never the default one.
 */
function guardRemoteSeed() {
  if (isLocalDatabase()) return;
  if (process.env.SEED_ALLOW_REMOTE !== "true") {
    console.error(
      "Refusing to seed: DATABASE_URL is not a local database and the seed deletes all data.\n" +
        "If you really want to reset it, run again with SEED_ALLOW_REMOTE=true.",
    );
    process.exit(1);
  }
  const pw = process.env.SEED_ADMIN_PASSWORD ?? "";
  if (pw.length < 12 || pw === "admin12345") {
    console.error("Refusing to seed a hosted database: set SEED_ADMIN_PASSWORD to a strong password (12+ characters).");
    process.exit(1);
  }
}

async function main() {
  guardRemoteSeed();

  // Re-runnable: clear everything first, children before parents.
  await db.webhookEvent.deleteMany();
  await db.stockMovement.deleteMany();
  await db.orderEvent.deleteMany();
  await db.payment.deleteMany();
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.product.deleteMany();
  await db.category.deleteMany();
  await db.user.deleteMany();

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@keyline.test").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "admin12345";

  await db.user.create({
    data: { name: "Store Admin", email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 10), role: "ADMIN" },
  });
  const customer = await db.user.create({
    data: {
      name: "Demo Customer",
      email: "demo@keyline.test",
      passwordHash: await bcrypt.hash("demo12345", 10),
      role: "CUSTOMER",
      createdAt: daysAgo(20),
    },
  });

  // Units sold by seeded orders that are still "out" (not cancelled), so INITIAL stock = current stock + sold.
  const sold = new Map<string, number>();
  for (const o of pastOrders) {
    if (o.status === "CANCELLED") continue;
    for (const [slug, qty] of o.lines) sold.set(slug, (sold.get(slug) || 0) + qty);
  }

  const created = new Date();
  created.setDate(created.getDate() - 30);
  let offset = 0;
  const bySlug = new Map<string, { id: string; name: string; sku: string; pricePaise: number }>();

  for (const [categoryName, products] of Object.entries(catalog)) {
    const category = await db.category.create({
      data: { name: categoryName, slug: categoryName.toLowerCase() },
    });
    for (const p of products) {
      const initial = p.stock + (sold.get(p.slug) || 0);
      // Stagger createdAt so "Newest" has a stable order.
      const createdAt = new Date(created.getTime() + offset++ * 36 * 60 * 60 * 1000);
      const product = await db.product.create({
        data: {
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          tagline: p.tagline,
          description: p.description,
          specs: JSON.stringify(p.specs),
          pricePaise: p.price * 100,
          compareAtPaise: p.compareAt ? p.compareAt * 100 : null,
          imageUrl: photoFor(p.slug),
          stock: initial,
          featured: Boolean(p.featured),
          categoryId: category.id,
          createdAt,
        },
      });
      await db.stockMovement.create({
        data: {
          productId: product.id,
          change: initial,
          reason: "INITIAL",
          note: "Opening stock",
          actor: "system",
          createdAt,
        },
      });
      bySlug.set(p.slug, { id: product.id, name: p.name, sku: p.sku, pricePaise: p.price * 100 });
    }
  }

  let seq = 1001;
  for (const o of pastOrders) {
    const number = `KL-${seq++}`;
    const placedAt = daysAgo(o.daysAgo);
    const paidAt = new Date(placedAt.getTime() + 2 * 60 * 1000);
    const items = o.lines.map(([slug, quantity]) => {
      const p = bySlug.get(slug)!;
      return { productId: p.id, name: p.name, sku: p.sku, unitPaise: p.pricePaise, quantity, linePaise: p.pricePaise * quantity };
    });
    const subtotal = items.reduce((sum, i) => sum + i.linePaise, 0);

    const order = await db.order.create({
      data: {
        number,
        userId: customer.id,
        status: o.status,
        subtotalPaise: subtotal,
        shippingPaise: 0,
        totalPaise: subtotal,
        shipName: "Demo Customer",
        shipPhone: "9876543210",
        shipLine1: "14, Lake View Road",
        shipLine2: "Near City Library",
        shipCity: "Bengaluru",
        shipState: "Karnataka",
        shipPincode: "560001",
        razorpayOrderId: `order_seed_${number}`,
        createdAt: placedAt,
        paidAt,
        items: { create: items },
        payments: {
          create: {
            razorpayPaymentId: `pay_seed_${number}`,
            status: "CAPTURED",
            method: o.method,
            amountPaise: subtotal,
            createdAt: paidAt,
          },
        },
      },
    });

    // Status history: every seeded order was paid; then it moved forward or was cancelled.
    const path: OrderStatus[] =
      o.status === "CANCELLED" ? ["PENDING_PAYMENT", "PAID", "CANCELLED"] : FLOW.slice(0, FLOW.indexOf(o.status) + 1);
    for (let i = 1; i < path.length; i++) {
      const at = i === 1 ? paidAt : new Date(paidAt.getTime() + (i - 1) * 20 * 60 * 60 * 1000);
      await db.orderEvent.create({
        data: {
          orderId: order.id,
          fromStatus: path[i - 1],
          toStatus: path[i],
          actor: i === 1 ? "system" : adminEmail,
          note: path[i] === "CANCELLED" ? "Customer asked to cancel" : null,
          createdAt: at > new Date() ? new Date() : at,
        },
      });
    }

    // Stock: sales take stock; the cancelled order gives it back.
    for (const item of items) {
      const kept = o.status !== "CANCELLED";
      if (kept) {
        await db.product.update({ where: { id: item.productId }, data: { stock: { decrement: item.quantity } } });
      }
      await db.stockMovement.create({
        data: { productId: item.productId, change: -item.quantity, reason: "SALE", reference: number, actor: "system", createdAt: paidAt },
      });
      if (!kept) {
        await db.stockMovement.create({
          data: {
            productId: item.productId,
            change: item.quantity,
            reason: "CANCELLATION",
            reference: number,
            actor: adminEmail,
            createdAt: new Date(paidAt.getTime() + 20 * 60 * 60 * 1000),
          },
        });
      }
    }
  }

  // The cancelled order sold then returned its units, so INITIAL must include them for the log to add up.
  for (const o of pastOrders.filter((x) => x.status === "CANCELLED")) {
    for (const [slug] of o.lines) {
      const p = bySlug.get(slug)!;
      const sum = await db.stockMovement.aggregate({ where: { productId: p.id }, _sum: { change: true } });
      const product = await db.product.findUniqueOrThrow({ where: { id: p.id } });
      if ((sum._sum.change || 0) !== product.stock) throw new Error(`Stock log mismatch for ${slug}`);
    }
  }

  const counts = {
    users: await db.user.count(),
    categories: await db.category.count(),
    products: await db.product.count(),
    orders: await db.order.count(),
    movements: await db.stockMovement.count(),
  };
  console.log("Seeded:", counts);
  // Only echo the password for a local database; never print a hosted admin password.
  console.log(`Admin:    ${adminEmail}${isLocalDatabase() ? ` / ${adminPassword}` : ""}`);
  console.log("Customer: demo@keyline.test / demo12345");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
