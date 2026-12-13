# Keyline

Keyline is a small online store for mechanical keyboards, keycaps, switches and desk accessories, with a back office that covers the core of an ERP: inventory, sales orders, customers and reports. It is a college ERP subject project and a **demo store**. Payments run in **Razorpay Test Mode**, so the full checkout works end to end, but no real money moves and nothing is shipped.

## Features

**Storefront**

- Home page with featured products, categories and new arrivals
- Product list with category filter, in-stock toggle, sorting, search and pagination, all server-rendered
- Product page with stock state, quantity stepper capped at stock, specifications and related products
- Cart that survives a refresh, as a page and as a drawer that stay in sync
- Checkout with Razorpay Standard Checkout (Test Mode), success and failed pages, and "Try again" for the same order
- Accounts with email and password, order history and an order detail page with a status timeline

**Back office (ERP modules)**

- **Inventory**: current stock per product, an "Adjust stock" dialog (restock, correction, damaged) and a stock movement log
- **Sales Orders**: filterable order list, order detail with payment information, and a fixed status workflow with a history of every change
- **Customers**: customer list with order count and total spent
- **Reports**: dashboard with revenue, paid orders, average order value, low-stock products and a 14-day revenue chart, plus CSV export of orders
- Products and categories: create, edit, deactivate, feature

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) + TypeScript (strict) |
| Styling | Tailwind CSS v4 + shadcn/ui-style components, locked to one neutral palette and one accent |
| Database | PostgreSQL via Prisma 6 (Neon in production) |
| Auth | Auth.js (NextAuth v5) Credentials provider, bcrypt hashes, JWT sessions |
| Validation | Zod |
| Cart state | Zustand with `persist` (localStorage) |
| Payments | Razorpay Standard Checkout, Test Mode (`razorpay` Node SDK + `checkout.js`) |
| Charts | Recharts |
| Package manager | npm, Node 20.12 or newer |

## Run locally

You need a Postgres database. Any local Postgres works (for example `brew install postgresql@16`, then `createdb keyline`), or a free Neon branch.

```bash
npm install
cp .env.example .env        # set DATABASE_URL and DIRECT_URL, then AUTH_SECRET and the Razorpay test keys
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open http://localhost:3000.

| Account | Email | Password |
|---|---|---|
| Admin (back office at `/admin`) | `admin@keyline.test` | `admin12345` |
| Demo customer | `demo@keyline.test` | `demo12345` |

The admin login comes from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`. Generate `AUTH_SECRET` with `npx auth secret`.

Until the Razorpay keys are set, everything works except paying: the checkout page shows "Payments aren't configured. Add Razorpay test keys to .env." and the Pay button is disabled.

Other scripts: `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`, `npm run db:migrate`, `npm run db:deploy` (apply migrations without prompting), `npm run db:seed` (clears and reloads the demo data), `npm run db:reset`.

## Deploy to Vercel

The app runs on Vercel as-is. The database is Postgres on Neon.

1. **Database.** Create a Neon project (or add Neon from the Vercel Marketplace, which fills in the variables for you). Copy two connection strings:
   - `DATABASE_URL`: the **pooled** one (host contains `-pooler`), with `?sslmode=require&pgbouncer=true` at the end.
   - `DIRECT_URL`: the **direct** one, with `?sslmode=require`. Migrations use this.
2. **Project.** Import the GitHub repo in Vercel. The framework is detected as Next.js. The `vercel-build` script runs `prisma generate`, applies pending migrations (`prisma migrate deploy`) and builds.
3. **Environment variables** (Project → Settings → Environment Variables): `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` (a new one, from `npx auth secret`), `APP_URL` (your production URL), `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `PAYMENT_PROVIDER=razorpay`.
4. **Demo data (once).** From your machine, point the seed at Neon. The seed wipes every table, so for a hosted database it refuses to run unless you opt in and use a strong admin password:
   ```bash
   DATABASE_URL="<neon direct url>" SEED_ALLOW_REMOTE=true SEED_ADMIN_PASSWORD="<strong password>" npm run db:seed
   ```
5. **Webhook.** In Razorpay (Test Mode) → Webhooks, set the URL to `https://<your-domain>/api/webhooks/razorpay` with the events `payment.captured`, `payment.failed`, `order.paid`. No tunnel is needed once deployed.

Never run `npm run db:seed` against production after real orders exist: it deletes them.

## Razorpay test setup

1. Sign up at razorpay.com and stay in **Test Mode** (toggle in the dashboard).
2. Account & Settings → API Keys → Generate Key. Copy the Key ID and Key Secret (the secret is shown only once) into `.env` as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Test keys start with `rzp_test_`. Restart `npm run dev` after changing `.env`.
3. Account & Settings → Webhooks → Add webhook: URL `https://<public-url>/api/webhooks/razorpay`, a secret of your choice, events `payment.captured`, `payment.failed`, `order.paid`. Put the same secret in `.env` as `RAZORPAY_WEBHOOK_SECRET`.
4. Webhooks need a public URL. For local testing, run a tunnel (for example `npx zrok share public 3000` or `cloudflared tunnel --url http://localhost:3000`) and use that URL. The app still works without webhooks, because the verify endpoint already marks orders paid.

### Testing payments

| Method | How to test in Test Mode |
|---|---|
| UPI | Enter `success@razorpay` to succeed, `failure@razorpay` to fail |
| Netbanking / wallet | Pick any bank or wallet; a mock page offers Success and Failure buttons |
| Cards | Use the test card numbers listed in Razorpay's "Test Integration" docs, any future expiry, any CVV |

## Payment flow

1. The shopper adds items to the cart. The cart lives in the browser only.
2. At checkout the shopper signs in if needed, fills in the shipping details and clicks **Pay**.
3. The browser calls `POST /api/checkout` with product ids, quantities and the address.
4. The server ignores any client prices. It loads the products, checks each is active and in stock, computes the totals in paise, creates an `Order` with status `PENDING_PAYMENT` and price snapshots, creates a Razorpay order for the same amount and returns the ids and the public Key ID.
5. The browser opens Razorpay Checkout with those values.
6. On success Razorpay gives the browser a payment id, order id and signature, which it posts to `POST /api/payments/verify`.
7. The server checks the HMAC-SHA256 signature against the Razorpay order id stored in its own database. If it is valid, one database transaction marks the order `PAID`, records the `Payment`, writes an `OrderEvent`, decrements stock and writes a `SALE` stock movement. The step is idempotent: a second call changes nothing.
8. The browser clears the cart and shows `/checkout/success`.
9. If the shopper closes the payment window or the payment fails, the order stays `PENDING_PAYMENT` and `/checkout/failed` offers "Try again", which reuses the same Razorpay order.
10. Independently, Razorpay calls `POST /api/webhooks/razorpay`. The server checks the signature over the raw body, drops duplicate events and runs the same idempotent "mark paid" step, so an order is still marked paid if the shopper closes the tab right after paying.

## ERP modules explained

**Inventory and stock movements.** The stock figure on a product is never edited directly. Every change goes through one function that updates `Product.stock` and writes a `StockMovement` row in the same database transaction, with the quantity, a reason (`INITIAL`, `SALE`, `RESTOCK`, `CORRECTION`, `DAMAGED`, `CANCELLATION`), a reference such as the order number, and who did it. Because the two writes happen together, the sum of a product's movements always equals its current stock, and the log explains how the stock reached its present value. This is the same idea as a stock ledger in a full ERP. Stock is checked when an order is placed and taken when the payment is confirmed; each product has a low-stock threshold that drives the "Low stock" list.

**Order workflow.** A sales order moves through fixed states: `PENDING_PAYMENT → PAID → PACKED → SHIPPED → DELIVERED`. It can be cancelled from `PENDING_PAYMENT`, `PAID` or `PACKED`, and no other move is allowed. The rules live in one function, `canTransition(from, to)`, used by both the screen and the server, so the buttons an admin sees are the moves the server will accept. `PENDING_PAYMENT → PAID` is never done by hand: only a verified payment or a signed webhook can do it. Every change is recorded as an `OrderEvent` with the old state, the new state, the actor and the time, which gives an audit trail. Cancelling a paid or packed order returns its quantities to stock with `CANCELLATION` movements.

**Reports.** The dashboard reads directly from the transaction data, so it needs no separate reporting tables. A sale is an order that was paid and not cancelled afterwards. From those orders it shows revenue and order count for the last 30 days, the average order value (revenue divided by orders) and a bar chart of revenue per day for the last 14 days. It also lists products at or below their low-stock threshold. The orders screen can be filtered by status, date range and search, and "Export CSV" downloads exactly the filtered list for use in a spreadsheet.

## Project structure

```
app/
  (store)/            layout with header/footer; page.tsx, products/, cart/, checkout/, account/, about/
  (auth)/login, (auth)/register, (auth)/actions.ts
  admin/              layout with sidebar; page.tsx, orders/, products/, categories/, inventory/, customers/, actions.ts
  api/checkout/route.ts, api/checkout/retry/route.ts
  api/payments/verify/route.ts
  api/webhooks/razorpay/route.ts
  api/admin/orders/export/route.ts   (CSV)
components/           ui/ (shadcn-style), store/, admin/, ProductImage.tsx, StatusBadge.tsx, Price.tsx
lib/                  db.ts, auth.ts, auth.config.ts, money.ts, orders.ts (canTransition, markOrderPaid), stock.ts,
                      checkout.ts, payments/index.ts, payments/razorpay.ts, validators.ts
prisma/schema.prisma, prisma/seed.ts
middleware.ts
spec.md               the specification this app was built from
```

Payment code sits behind a small interface in `lib/payments/` (`createProviderOrder`, `verifyClientPayment`, `handleWebhook`). Only Razorpay is implemented; another provider can be added there and selected with `PAYMENT_PROVIDER`.
