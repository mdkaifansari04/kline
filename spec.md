# spec.md — Keyline: a demo e-commerce store with a small ERP back office

> **How to use this file.** Put it in an empty folder, open Claude Code there and say:
> *"Read spec.md and build the whole app exactly as specified. Work through the Build Order section step by step, run the checks in Acceptance Criteria at the end, and fix anything that fails."*
>
> Everything the builder needs is in this one file. Where this spec is silent, choose the simplest option that fits the rules here. Do not add features that aren't listed.

---

## 1. What we're building

**Keyline** is a small online store that sells mechanical keyboards, keycaps, switches and desk accessories. It has two halves:

1. **Storefront** for shoppers: browse, search, product page, cart, checkout, pay with Razorpay, see order history.
2. **Back office (the ERP part)** for an admin: products, categories, inventory with a stock movement log, orders with a status workflow, customers, and a sales dashboard with CSV export.

It is a **college ERP subject project and a demo store**. Payments run in **Razorpay Test Mode**: the full checkout works end to end, but no real money moves and nothing is shipped. A thin, quiet notice in the footer says: *"Demo store. Payments run in test mode and no orders are shipped."*

The goal is that it **looks and feels like a real, well-made shop**, not a template, not a toy.

### Non-goals (do not build)
- Real shipping, tax calculation, coupons, reviews, wishlists, multi-currency, multiple vendors, email sending, refunds, i18n.
- Social login, password reset emails.
- Any AI features, chat widgets, newsletter popups, cookie banners.

---

## 2. Design direction (read this carefully, it matters as much as the code)

The brief: **clean, modern, professional, simple.** Think of the restraint of Apple's store, Linear, Vercel or a premium hardware brand. It must **not** look old, and it must **not** look like generic "AI-generated" UI.

### 2.1 Hard rules
- **One neutral palette plus exactly one accent colour.** No other decorative colours anywhere.
- **No gradients.** Not on backgrounds, buttons, text or cards.
- **No glassmorphism, no glow, no neon, no blobs, no animated backgrounds, no confetti.**
- **No emoji** in the UI. No stock illustrations of people. No rainbow category chips.
- **No coloured card backgrounds.** Cards are white (or the page background) with a 1px border.
- Shadows: none by default. At most `shadow-sm` on popovers, dropdowns and the cart drawer.
- Motion: only short, functional transitions (150–200 ms, ease-out) on hover, focus, drawer open/close. Respect `prefers-reduced-motion`.
- Copy is short, plain and confident. No exclamation marks, no hype ("Revolutionary!", "Unleash"). Example: "Free shipping on demo orders" is wrong (we don't ship); "Hot-swappable, gasket-mounted, 75% layout" is right.

### 2.2 Colour tokens
Light theme only (no dark mode, to keep scope small). Define these as CSS variables and Tailwind theme colours; use nothing else.

| Token | Value | Use |
|---|---|---|
| `--bg` | `#FFFFFF` | Page background |
| `--bg-subtle` | `#FAFAFA` | Section bands, table header, image tiles |
| `--border` | `#E5E5E5` | All borders and dividers |
| `--text` | `#0A0A0A` | Headings, body text |
| `--text-muted` | `#737373` | Secondary text, labels, meta |
| `--primary` | `#0A0A0A` | Primary buttons (white text on near-black) |
| `--primary-hover` | `#262626` | Primary button hover |
| `--accent` | `#C2410C` | **The only accent.** Used sparingly: focus ring, "Low stock" / "New" badge text, active nav underline, links on hover. Never as a large fill. |
| `--success` | `#15803D` | Status text only (Paid, Delivered) |
| `--danger` | `#B91C1C` | Errors, Failed, Cancelled, destructive buttons |
| `--warning` | `#A16207` | Pending payment status text |

Status badges use a light tint of their own colour (for example `#F0FDF4` background with `--success` text) with a 1px border of the same hue. They are the only place colour tints appear.

### 2.3 Typography
- Font: **Geist Sans** for everything, **Geist Mono** for prices in tables, SKUs and order numbers (`next/font` via the `geist` package).
- Scale (px): 12 / 14 / 16 / 18 / 24 / 32 / 48. Body 16 on storefront, 14 in admin.
- Headings: weight 600, letter-spacing `-0.02em` at 24px and above. Body weight 400, line-height 1.6.
- Prices: weight 500, tabular numbers (`font-variant-numeric: tabular-nums`). Format with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`, e.g. `₹8,499.00`.

### 2.4 Layout and spacing
- 4px spacing grid. Container max width 1200px, side padding 24px (16px on mobile).
- Generous whitespace: section vertical padding 64–96px on the storefront.
- Border radius: 8px on cards, inputs and buttons; 12px on large image tiles; full-round only for avatar and count badges.
- Product grid: 4 columns at ≥1024px, 3 at ≥768px, 2 on mobile, 24px gaps.
- Fully responsive down to 360px wide.

### 2.5 Components (use shadcn/ui, restyled to the tokens above)
- **Buttons:** Primary (near-black fill, white text), Secondary (white, 1px border, text colour), Ghost (text only), Destructive (danger). Height 40px (44px for "Add to cart" and "Pay"). No icon-only buttons without an `aria-label`.
- **Inputs:** 40px tall, 1px border, 8px radius, accent focus ring (2px, offset 2px). Labels above fields, errors below in `--danger` at 14px.
- **Product card:** square image tile on `--bg-subtle`, then name (16px, 500), one-line spec in muted text, price. Whole card is the link. Hover: image scales to 1.02 and border darkens slightly. "Low stock" or "Sold out" as small text badge in the top-left of the image.
- **Tables (admin):** full-width, `--bg-subtle` header row, 1px row dividers, 48px rows, right-aligned numbers in Geist Mono.
- **Icons:** `lucide-react` only, 16–20px, stroke 1.5, in text colour.
- **Empty states:** one muted line of text and one button. No illustrations.
- **Toasts:** `sonner`, bottom-right, neutral style.

### 2.6 Product images
Seed products have no photos. Build a `ProductImage` component: if `imageUrl` is set, render it with `next/image` (`object-cover`); otherwise render a clean placeholder: `--bg-subtle` tile with a centred lucide icon for the category (Keyboard, Grid3x3 for keycaps, ToggleRight for switches, Mouse/Lamp for accessories) in `--text-muted` at 40% opacity, and the product name underneath in 12px muted text. The admin can paste an image URL per product. Allow any `https` image host in `next.config` via `images.remotePatterns`.

### 2.7 Storefront look, page by page
- **Header (sticky, white, 1px bottom border, 64px):** wordmark "Keyline" in 18px semibold on the left; nav links Keyboards, Keycaps, Switches, Accessories; on the right a search icon (opens a search field), account icon, cart icon with item count.
- **Home:** a calm hero (no image carousel): headline "Keyboards, built properly." subline in muted text, one primary button "Shop keyboards" and one secondary "Browse all". Then "Featured" (4 products), a row of four category tiles (bordered, icon + name + count), then "New arrivals" (4 products). Footer below.
- **Footer:** four plain link columns (Shop, Account, About this project, Help), the demo notice, © line. `--bg-subtle` background.

---

## 3. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript (strict)** | One codebase for pages, API routes and server actions; mainstream and fast to build. |
| Styling | **Tailwind CSS v4 + shadcn/ui** | Fast, consistent, easy to lock to a token palette. |
| Database | **SQLite via Prisma (6.2 or newer, which supports enums on SQLite)** | Zero setup for a college lab machine; one file. Switching to Postgres later is a one-line change. |
| Auth | **Auth.js (NextAuth v5) Credentials provider**, bcrypt hashes, JWT sessions | Email + password only; role stored on the user. |
| Validation | **Zod** | Validate every form and API body on the server. |
| Cart state | **Zustand** with `persist` (localStorage) | Guest cart that survives refresh; no DB writes until checkout. |
| Payments | **Razorpay Standard Checkout, Test Mode** (`razorpay` Node SDK + `checkout.js`) | Works for an Indian developer with no business KYC in test mode. See section 6. |
| Charts | **Recharts** (admin dashboard only) | One simple bar chart. |
| Package manager | **npm** | Default, nothing extra to install. |

Node 20 or newer.

---

## 4. Pages and flows

### 4.1 Storefront routes
| Route | What it does |
|---|---|
| `/` | Home (section 2.7) |
| `/products` | All active products. Filters: category (from query `?category=`), in-stock only toggle, sort (Featured, Newest, Price low→high, Price high→low), search `?q=` on name and description. Server-rendered, 12 per page with simple pagination. |
| `/products/[slug]` | Product page: large image left, details right (name, price, short spec line, stock state, quantity stepper 1–10 capped at stock, "Add to cart"), description below, specs table (from `specs` JSON), "You may also like" (4 from same category). Sold-out products show a disabled button "Sold out". |
| `/cart` | Line items with quantity steppers and remove, subtotal, shipping (₹0, labelled "Demo, no shipping"), total, "Checkout" button. The header cart icon also opens a right-side **cart drawer** with the same lines and a "View cart" / "Checkout" pair. |
| `/checkout` | Requires sign-in (redirect to `/login?next=/checkout`). Shipping details form (full name, phone, address line 1, line 2, city, state, PIN code) prefilled from the user's last order, order summary on the right, "Pay ₹X" button. |
| `/checkout/success?order=ID` | "Payment received" heading, order number, summary, links to order detail and continue shopping. Only shows if the order really is `PAID`; otherwise redirect to the order page. |
| `/checkout/failed?order=ID` | "Payment didn't go through" heading, the reason if known, "Try again" (re-opens Razorpay for the same order) and "Back to cart". |
| `/login`, `/register` | Simple centred forms (max width 400px). Register: name, email, password (min 8). |
| `/account/orders` | The signed-in user's orders: number, date, items count, total, status badge. |
| `/account/orders/[id]` | Order detail: items, totals, shipping address, payment reference, status timeline (Placed → Paid → Packed → Shipped → Delivered). Only the owner or an admin can view it. |

### 4.2 Back office routes (`/admin`, role `ADMIN` only; others get a 404)
Layout: 240px left sidebar (Dashboard, Orders, Products, Categories, Inventory, Customers), white content area, page title + primary action top-right.

| Route | What it does |
|---|---|
| `/admin` | Dashboard: four stat cards (Revenue last 30 days, Paid orders last 30 days, Average order value, Products low on stock). A bar chart of revenue per day for the last 14 days. "Recent orders" table (8 rows). "Low stock" table (stock ≤ `lowStockThreshold`). |
| `/admin/orders` | Table with filters by status and date range, search by order number or customer email. Columns: Order #, Date, Customer, Items, Total, Payment, Status. "Export CSV" button (exports the current filtered list). |
| `/admin/orders/[id]` | Full order detail, payment info (Razorpay order id, payment id, method, captured at), status change control that only allows the next valid step (see 5.3) plus Cancel, with an optional note. Every change is written to `OrderEvent`. |
| `/admin/products` | Table: image, name, SKU, category, price, stock, active toggle. Search and category filter. "New product". |
| `/admin/products/new`, `/admin/products/[id]` | Form: name, slug (auto from name, editable), SKU, category, short spec line, description (textarea), price (₹, stored as paise), compare-at price (optional, shows a struck-through price on storefront), image URL, specs (key/value rows), featured toggle, active toggle, low-stock threshold. Initial stock only on create; afterwards stock changes only through Inventory. |
| `/admin/categories` | Simple list with inline create, rename, delete (blocked if products exist). |
| `/admin/inventory` | Table of products with current stock and threshold. "Adjust stock" dialog: quantity (+/−), reason (`RESTOCK`, `CORRECTION`, `DAMAGED`), note. Below: the stock movement log (date, product, change, reason, reference, by whom), filterable by product. Sales and cancellations appear here automatically. |
| `/admin/customers` | Users with role `CUSTOMER`: name, email, joined, orders count, total spent. Clicking opens their orders. |

### 4.3 The main purchase flow
1. Shopper adds items to the cart (client state).
2. Clicks Checkout → signs in if needed → fills shipping details → clicks **Pay**.
3. Browser calls `POST /api/checkout` with cart lines + address.
4. Server **ignores client prices**, loads products, checks each is active and in stock, computes totals in paise, creates an `Order` (`PENDING_PAYMENT`) with `OrderItem` price snapshots, then creates a Razorpay order (`amount` = total in paise, `currency: "INR"`, `receipt` = our order number), saves `razorpayOrderId`, and returns `{ orderId, razorpayOrderId, amount, currency, keyId, prefill }`.
5. Browser loads `https://checkout.razorpay.com/v1/checkout.js` (once, via `next/script`) and opens Razorpay Checkout with those values, `name: "Keyline"`, `theme.color: "#0A0A0A"`, prefill name/email/phone.
6. On success, the `handler` receives `razorpay_payment_id`, `razorpay_order_id`, `razorpay_signature` and posts them to `POST /api/payments/verify`.
7. Server verifies the signature (section 6.4), then in **one database transaction** marks the order `PAID`, records the `Payment`, writes `OrderEvent`, decrements stock and writes `StockMovement(SALE)`. It must be **idempotent**: if the order is already `PAID`, return success without doing anything again.
8. Browser clears the cart and goes to `/checkout/success?order=ID`.
9. If the shopper closes the modal (`modal.ondismiss`) or payment fails (`rzp.on('payment.failed')`), go to `/checkout/failed?order=ID` and keep the order `PENDING_PAYMENT` so "Try again" can reuse the same Razorpay order.
10. Independently, the **webhook** (section 6.5) confirms payment server-to-server, so an order still becomes `PAID` even if the shopper closes the tab right after paying.

---

## 5. Data model (Prisma, SQLite)

All money is stored as **integers in paise** (`Int`). Never use floats for money.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

enum Role { CUSTOMER ADMIN }
enum OrderStatus { PENDING_PAYMENT PAID PACKED SHIPPED DELIVERED CANCELLED }
enum PaymentStatus { CREATED CAPTURED FAILED }
enum StockReason { INITIAL SALE RESTOCK CORRECTION DAMAGED CANCELLATION }

model User {
  id           String   @id @default(cuid())
  name         String
  email        String   @unique
  passwordHash String
  role         Role     @default(CUSTOMER)
  createdAt    DateTime @default(now())
  orders       Order[]
}

model Category {
  id       String    @id @default(cuid())
  name     String    @unique
  slug     String    @unique
  products Product[]
}

model Product {
  id                String   @id @default(cuid())
  name              String
  slug              String   @unique
  sku               String   @unique
  tagline           String           // short spec line, e.g. "75% · Gasket mount · Hot-swap"
  description       String
  specs             String   @default("{}") // JSON object of key → value, stored as string (SQLite)
  pricePaise        Int
  compareAtPaise    Int?
  imageUrl          String?
  stock             Int      @default(0)
  lowStockThreshold Int      @default(5)
  featured          Boolean  @default(false)
  active            Boolean  @default(true)
  categoryId        String
  category          Category @relation(fields: [categoryId], references: [id])
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  orderItems        OrderItem[]
  movements         StockMovement[]
}

model Order {
  id              String      @id @default(cuid())
  number          String      @unique   // human readable, e.g. "KL-1042"
  userId          String
  user            User        @relation(fields: [userId], references: [id])
  status          OrderStatus @default(PENDING_PAYMENT)
  subtotalPaise   Int
  shippingPaise   Int         @default(0)
  totalPaise      Int
  currency        String      @default("INR")
  shipName        String
  shipPhone       String
  shipLine1       String
  shipLine2       String?
  shipCity        String
  shipState       String
  shipPincode     String
  razorpayOrderId String?     @unique
  createdAt       DateTime    @default(now())
  paidAt          DateTime?
  items           OrderItem[]
  payments        Payment[]
  events          OrderEvent[]
}

model OrderItem {
  id         String  @id @default(cuid())
  orderId    String
  order      Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId  String
  product    Product @relation(fields: [productId], references: [id])
  name       String  // snapshot
  sku        String  // snapshot
  unitPaise  Int     // snapshot
  quantity   Int
  linePaise  Int
}

model Payment {
  id                String        @id @default(cuid())
  orderId           String
  order             Order         @relation(fields: [orderId], references: [id])
  provider          String        @default("razorpay")
  razorpayPaymentId String?       @unique
  status            PaymentStatus
  method            String?       // card, upi, netbanking, wallet
  amountPaise       Int
  errorReason       String?
  raw               String?       // JSON of the last provider payload, for debugging
  createdAt         DateTime      @default(now())
}

model OrderEvent {
  id        String   @id @default(cuid())
  orderId   String
  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  fromStatus OrderStatus?
  toStatus  OrderStatus
  note      String?
  actor     String   // "system", "webhook", or the admin's email
  createdAt DateTime @default(now())
}

model StockMovement {
  id        String      @id @default(cuid())
  productId String
  product   Product     @relation(fields: [productId], references: [id])
  change    Int         // +10 restock, -2 sale
  reason    StockReason
  reference String?     // order number for SALE / CANCELLATION
  note      String?
  actor     String
  createdAt DateTime    @default(now())
}

model WebhookEvent {
  id         String   @id          // x-razorpay-event-id header, or sha256 of the raw body if absent
  type       String
  receivedAt DateTime @default(now())
}
```

### 5.1 Order numbers
`KL-` followed by a sequence starting at 1001 (compute as count of orders + 1001 inside the create transaction, retry once on unique conflict).

### 5.2 Stock rules
- `Product.stock` is only changed together with a `StockMovement` row, inside the same transaction.
- Stock is checked when the order is created, and decremented when payment is confirmed. If stock would go below zero at confirmation (two people bought the last unit), still mark the order paid, clamp stock at 0, and add an `OrderEvent` note "Stock short at payment, review" so the admin sees it on the order. This is acceptable for a demo.
- Cancelling a `PAID`/`PACKED` order returns the quantities to stock with `StockMovement(CANCELLATION)`.

### 5.3 Order status workflow
`PENDING_PAYMENT → PAID → PACKED → SHIPPED → DELIVERED`. `CANCELLED` is allowed from `PENDING_PAYMENT`, `PAID` or `PACKED`. No other transitions. `PENDING_PAYMENT → PAID` happens only through payment verification or the webhook, never by hand. Put the rules in one function `canTransition(from, to)` used by both the UI and the server action.

---

## 6. Payments: Razorpay Test Mode

### 6.1 Why Razorpay
- A new Razorpay account gets **Test Mode API keys immediately, before any KYC**; test keys start with `rzp_test_`. No real money moves in Test Mode.
- Stripe is not the default because **new Stripe accounts in India are invite-only**, and the developer's existing Stripe account belongs to another company.
- Patreon is not suitable: it handles creator memberships, not one-off cart checkouts from your own site.

### 6.2 Developer setup (put these steps in the README)
1. Sign up at razorpay.com, stay in **Test Mode** (toggle in the dashboard).
2. Account & Settings → API Keys → Generate Key. Copy the Key ID and Key Secret (the secret is shown only once).
3. Account & Settings → Webhooks → Add webhook: URL `https://<public-url>/api/webhooks/razorpay`, a secret of your choice, events `payment.captured`, `payment.failed`, `order.paid`.
4. Webhooks need a public URL. For local testing, run a tunnel (for example `npx zrok share public 3000` or `cloudflared tunnel --url http://localhost:3000`) and use that URL. The app must still work without webhooks, because the verify endpoint already marks orders paid.

### 6.3 Server endpoints
- `POST /api/checkout` (signed-in users only): described in 4.3 step 4. Uses `new Razorpay({ key_id, key_secret }).orders.create({ amount, currency: "INR", receipt: order.number, notes: { orderId } })`. If the user retries a still-pending order, reuse its existing `razorpayOrderId` instead of creating a new one. Also expose `POST /api/checkout/retry` taking `{ orderId }` that returns the same payload for an existing pending order owned by the user.
- `POST /api/payments/verify` (signed-in users only): body validated with Zod.
- `POST /api/webhooks/razorpay`: public, no auth, signature checked.

### 6.4 Payment signature check (verify endpoint)
```ts
import crypto from "node:crypto";

const expected = crypto
  .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
  .update(`${order.razorpayOrderId}|${razorpay_payment_id}`) // use the order id stored in OUR db
  .digest("hex");

const ok =
  expected.length === razorpay_signature.length &&
  crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature));
```
If it fails, return 400, record a `Payment` with status `FAILED` and reason "signature mismatch", and do not mark the order paid. If it passes, fetch the payment with `razorpay.payments.fetch(id)` to read `method` and `status`, then run the paid transaction from 4.3 step 7.

### 6.5 Webhook handler
- Read the **raw body as text** (`await req.text()`) before parsing. Compute HMAC-SHA256 of the raw body with `RAZORPAY_WEBHOOK_SECRET` and compare it (timing-safe) with the `X-Razorpay-Signature` header. Reject with 400 if it doesn't match.
- Deduplicate: use the `x-razorpay-event-id` request header as the `WebhookEvent.id` (if the header is missing, use a SHA-256 of the raw body); if that id already exists, return 200 and stop. Dedupe is a safety net only: "mark paid" is idempotent anyway.
- `order.paid` or `payment.captured`: find our order by `razorpay_order_id` in the payload and run the same idempotent "mark paid" function as the verify endpoint (actor `webhook`).
- `payment.failed`: record a `Payment` with status `FAILED` and `errorReason` from `error_description`; leave the order `PENDING_PAYMENT`.
- Any other event: return 200 and ignore. Events can arrive in any order, so the handler must never move an order backwards.
- Always respond within a couple of seconds with 200 once the signature is valid.

### 6.6 Testing payments (put this table in the README)
| Method | How to test in Test Mode |
|---|---|
| UPI | Enter `success@razorpay` to succeed, `failure@razorpay` to fail |
| Netbanking / wallet | Pick any bank or wallet; a mock page offers Success and Failure buttons |
| Cards | Use the test card numbers listed in Razorpay's "Test Integration" docs, any future expiry, any CVV |

### 6.7 Switching to Stripe (alternative, only if the developer has a usable Stripe account)
Keep payment code behind a small interface in `lib/payments/` (`createProviderOrder`, `verifyClientPayment`, `handleWebhook`) so a `stripe.ts` implementation using Stripe Checkout Sessions in test mode (`sk_test_...`, webhook `checkout.session.completed`) can replace `razorpay.ts` by changing `PAYMENT_PROVIDER=stripe`. Implement **only Razorpay** now; just keep the seam.

---

## 7. Auth and security
- Passwords hashed with `bcryptjs` (cost 10). Never log passwords, secrets or full payment payloads to the console.
- `middleware.ts` protects `/checkout`, `/account/*` (signed in) and `/admin/*` (role `ADMIN`). Check the role again inside every admin server action and API route; never trust the middleware alone.
- Every mutation validates input with Zod on the server.
- Prices, totals and stock are always computed on the server.
- Users can only read their own orders.
- Secrets live only in `.env` (git-ignored). `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` must never reach the browser. The Key ID is sent to the browser from `/api/checkout`.

---

## 8. Environment variables

`.env.example` (commit this; the real `.env` is git-ignored):
```
DATABASE_URL="file:./dev.db"
AUTH_SECRET=""                      # generate with: npx auth secret
APP_URL="http://localhost:3000"

RAZORPAY_KEY_ID="rzp_test_xxxxxxxx"
RAZORPAY_KEY_SECRET=""
RAZORPAY_WEBHOOK_SECRET=""          # same value you typed in the Razorpay webhook settings
PAYMENT_PROVIDER="razorpay"

SEED_ADMIN_EMAIL="admin@keyline.test"
SEED_ADMIN_PASSWORD="admin12345"
```
On startup, if a Razorpay variable is missing, the checkout page shows a clear inline message ("Payments aren't configured. Add Razorpay test keys to .env.") instead of crashing.

---

## 9. Seed data (`prisma/seed.ts`, run with `npm run db:seed`)
- Admin user from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
- Customer user `demo@keyline.test` / `demo12345` with 6 past orders spread over the last 14 days (mix of `PAID`, `PACKED`, `SHIPPED`, `DELIVERED`, one `CANCELLED`) so the dashboard and chart have data. Past orders get fake payment ids prefixed `pay_seed_`.
- 4 categories: Keyboards, Keycaps, Switches, Accessories.
- 16 products (4 per category), realistic but invented brand-free names, prices in INR, a `tagline`, a 2–3 sentence description and 4–6 specs each. Examples:
  - Keyboards: "Keyline 75 Wireless" ₹12,499, "Keyline 65 Aluminium" ₹9,999, "Keyline TKL Classic" ₹7,499, "Keyline 60 Compact" ₹5,999
  - Keycaps: "PBT Graphite Set" ₹3,299, "Cherry Profile Cream Set" ₹2,899, "Low Profile Slate Set" ₹2,499, "Artisan Escape Key" ₹899
  - Switches: "Linear Silent 35-pack" ₹1,799, "Tactile Crisp 35-pack" ₹1,899, "Clicky Blue 35-pack" ₹1,499, "Switch Tester 12" ₹699
  - Accessories: "Felt Desk Mat 90×40" ₹1,499, "Coiled USB-C Cable" ₹1,299, "Walnut Wrist Rest" ₹1,999, "Keycap and Switch Puller" ₹299
- Mark 4 products `featured`. Set two products low on stock (3 left) and one sold out (0).
- Write an `INITIAL` stock movement for every product.
- The seed must be re-runnable: clear tables first.

---

## 10. Project structure
```
app/
  (store)/            layout with header/footer; page.tsx, products/, cart/, checkout/, account/
  (auth)/login, (auth)/register
  admin/              layout with sidebar; page.tsx, orders/, products/, categories/, inventory/, customers/
  api/checkout/route.ts, api/checkout/retry/route.ts
  api/payments/verify/route.ts
  api/webhooks/razorpay/route.ts
  api/admin/orders/export/route.ts   (CSV)
components/           ui/ (shadcn), store/, admin/, ProductImage.tsx, StatusBadge.tsx, Price.tsx
lib/                  db.ts, auth.ts, money.ts, orders.ts (canTransition, markOrderPaid), stock.ts,
                      payments/index.ts, payments/razorpay.ts, validators.ts
prisma/schema.prisma, prisma/seed.ts
middleware.ts
```

---

## 11. Build order (follow in sequence)
1. Create the Next.js app (TypeScript, Tailwind, App Router, ESLint), add shadcn/ui, set the colour tokens and fonts from section 2 first.
2. Prisma schema, migrate, seed. Confirm data loads.
3. Auth (register, login, logout, roles, middleware).
4. Storefront: header/footer, home, product list with filters, product page, cart drawer and cart page.
5. Checkout form, `/api/checkout`, Razorpay modal, verify endpoint, success and failed pages, order history.
6. Webhook endpoint with signature check and dedupe.
7. Admin: layout, products, categories, inventory with movements, orders with workflow, customers, dashboard, CSV export.
8. Polish pass against section 2 (spacing, empty states, loading skeletons, mobile layout, focus states).
9. README.
10. Run every check in section 12 and fix failures.

---

## 12. Acceptance criteria
The build is done when all of these are true:

**Setup**
- [ ] `npm install && npx prisma migrate dev && npm run db:seed && npm run dev` gives a working app at `localhost:3000` with no console errors.
- [ ] `npm run build` and `npm run lint` pass with no errors; `tsc --noEmit` passes.

**Storefront**
- [ ] Home, product list, filters, sort, search and pagination work and are server-rendered.
- [ ] Product page shows stock state; sold-out products can't be added; quantity can't exceed stock.
- [ ] Cart survives a page refresh; drawer and cart page stay in sync.
- [ ] Checkout requires sign-in and returns the user to checkout after login.

**Payments (Test Mode)**
- [ ] Paying with UPI `success@razorpay` marks the order `PAID`, decrements stock, writes a `SALE` movement, clears the cart and shows the success page.
- [ ] Paying with `failure@razorpay` or closing the modal leaves the order `PENDING_PAYMENT`, shows the failed page, and "Try again" reopens Razorpay for the same order and can then succeed.
- [ ] Changing the price in the browser (devtools) does not change the amount charged.
- [ ] Calling `/api/payments/verify` with a wrong signature returns 400 and does not mark the order paid.
- [ ] Calling verify twice, or receiving the webhook after verify, does not decrement stock twice.
- [ ] A webhook with a bad `X-Razorpay-Signature` is rejected with 400.

**Back office**
- [ ] Non-admins get a 404 on every `/admin` route and every admin API.
- [ ] Admin can create, edit, deactivate products; inactive products disappear from the storefront.
- [ ] Stock changes only through the Inventory adjust dialog or sales/cancellations, and every change appears in the movement log.
- [ ] Order status can only move along the allowed workflow; each change is logged with actor and time; cancelling a paid order restores stock.
- [ ] Dashboard numbers match the seeded and newly paid orders; the 14-day chart renders.
- [ ] CSV export downloads the filtered orders with columns: number, date, customer email, items, total (₹), status, payment id.

**Design**
- [ ] Only the colours in section 2.2 are used (search the codebase for stray hex values and Tailwind colour classes like `blue-`, `purple-`, `pink-`, `indigo-`, `gradient`).
- [ ] No gradients, emoji, glow effects or decorative illustrations anywhere.
- [ ] Every page looks right at 360px, 768px and 1280px widths.
- [ ] Every interactive element has a visible focus state and is reachable by keyboard; images have alt text; colour contrast meets WCAG AA.

---

## 13. README (generate `README.md` with these sections)
1. **Keyline**: one paragraph on what it is, and that it's a demo store with Razorpay Test Mode.
2. **Features**: storefront list and back office (ERP) modules: Inventory, Sales Orders, Customers, Reports.
3. **Tech stack** table.
4. **Run locally**
   ```bash
   npm install
   cp .env.example .env        # then fill in AUTH_SECRET and the Razorpay test keys
   npx prisma migrate dev
   npm run db:seed
   npm run dev
   ```
   Admin login and demo customer login from the seed.
5. **Razorpay test setup**: the steps from 6.2 and the test table from 6.6.
6. **Payment flow diagram**: a short numbered list of 4.3.
7. **ERP modules explained**: one short paragraph each on inventory and stock movements, order workflow, and reports, written so it can be used in a viva.
8. **Project structure**: the tree from section 10.

`package.json` scripts: `dev`, `build`, `start`, `lint`, `db:migrate` (`prisma migrate dev`), `db:seed` (`tsx prisma/seed.ts`), `db:reset` (`prisma migrate reset --force` then seed).
