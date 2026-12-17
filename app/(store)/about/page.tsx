import type { Metadata } from "next";

export const metadata: Metadata = { title: "About this project" };

const stripe = (process.env.PAYMENT_PROVIDER || "razorpay").trim().toLowerCase() === "stripe";

const sections: { id: string; title: string; body: string[] }[] = [
  {
    id: "project",
    title: "What Keyline is",
    body: [
      "Keyline is a demo online store for mechanical keyboards, keycaps, switches and desk accessories. It was built as a college ERP subject project.",
      "It has a storefront for shoppers and a back office for an admin. Nothing here is a real product listing, and nothing is shipped.",
    ],
  },
  {
    id: "erp",
    title: "Back office modules",
    body: [
      "Inventory: every stock change is recorded as a movement with a reason, so the current stock can always be explained.",
      "Sales orders: orders move through a fixed workflow, from pending payment to paid, packed, shipped and delivered.",
      "Customers and reports: a customer list with order totals, a sales dashboard and a CSV export of orders.",
    ],
  },
  {
    id: "stack",
    title: "Tech stack",
    body: [
      `Next.js, TypeScript, Tailwind CSS, Prisma with Postgres, Auth.js and ${stripe ? "Stripe Checkout" : "Razorpay Standard Checkout"} in test mode.`,
    ],
  },
  {
    id: "payments",
    title: "Test payments",
    body: stripe
      ? [
          "Payments run in Stripe test mode. No real money moves.",
          "Pay with the card 4242 4242 4242 4242, any future expiry, any CVC and any name. The card 4000 0000 0000 0002 is declined, to see a failed payment.",
        ]
      : [
          "Payments run in Razorpay Test Mode. No real money moves.",
          "For UPI, enter success@razorpay to succeed or failure@razorpay to fail. For netbanking or a wallet, pick any option and use the Success or Failure button on the mock page. For cards, use the test card numbers from Razorpay's Test Integration docs with any future expiry and any CVV.",
        ],
  },
  {
    id: "orders",
    title: "Orders and shipping",
    body: [
      "Orders are not shipped. The status of an order changes only when an admin moves it along in the back office.",
      "You can see your orders and their status under Your orders once you are signed in.",
    ],
  },
  {
    id: "accounts",
    title: "Demo accounts",
    body: [
      "Customer: demo@keyline.test with password demo12345.",
      "The admin account is created by the seed script from the values in the .env file.",
    ],
  },
];

export default function AboutPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <h1 className="text-2xl heading-tight md:text-3xl">About this project</h1>
      <div className="mt-8 max-w-2xl divide-y divide-border border-y border-border">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-24 py-8" aria-labelledby={`${s.id}-heading`}>
            <h2 id={`${s.id}-heading`} className="text-lg font-semibold">
              {s.title}
            </h2>
            <div className="mt-3 space-y-3 text-base text-muted">
              {s.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
