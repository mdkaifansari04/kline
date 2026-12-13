import Link from "next/link";

const columns: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Shop",
    links: [
      { label: "Keyboards", href: "/products?category=keyboards" },
      { label: "Keycaps", href: "/products?category=keycaps" },
      { label: "Switches", href: "/products?category=switches" },
      { label: "Accessories", href: "/products?category=accessories" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/register" },
      { label: "Your orders", href: "/account/orders" },
      { label: "Cart", href: "/cart" },
    ],
  },
  {
    title: "About this project",
    links: [
      { label: "What Keyline is", href: "/about#project" },
      { label: "Back office modules", href: "/about#erp" },
      { label: "Tech stack", href: "/about#stack" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Test payments", href: "/about#payments" },
      { label: "Orders and shipping", href: "/about#orders" },
      { label: "Demo accounts", href: "/about#accounts" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-subtle">
      <div className="container-page py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-sm font-medium">{col.title}</h2>
              <ul className="mt-3 space-y-2">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="text-sm text-muted transition-colors duration-150 hover:text-accent">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>Demo store. Payments run in test mode and no orders are shipped.</p>
          <p>© {new Date().getFullYear()} Keyline</p>
        </div>
      </div>
    </footer>
  );
}
