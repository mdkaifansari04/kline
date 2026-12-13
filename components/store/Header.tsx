import { Suspense } from "react";
import Link from "next/link";
import { User } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { CartButton } from "./CartDrawer";
import { HeaderNav } from "./HeaderNav";
import { HeaderSearch } from "./HeaderSearch";

export async function Header() {
  const [session, categories] = await Promise.all([
    auth(),
    db.category.findMany({ orderBy: { name: "asc" }, select: { name: true, slug: true } }),
  ]);
  // Fixed shop order, then anything an admin added later.
  const order = ["keyboards", "keycaps", "switches", "accessories"];
  categories.sort((a, b) => {
    const ia = order.indexOf(a.slug);
    const ib = order.indexOf(b.slug);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.name.localeCompare(b.name);
  });
  const user = session?.user;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white">
      <div className="container-page relative flex h-16 items-center gap-8">
        <Link href="/" className="rounded-md text-lg font-semibold heading-tight">
          Keyline
        </Link>
        <Suspense fallback={null}>
          <HeaderNav categories={categories} className="hidden h-16 md:block" />
        </Suspense>
        <div className="ml-auto flex items-center gap-1">
          {user?.role === "ADMIN" ? (
            <Link href="/admin" className="mr-2 hidden rounded-md text-sm text-muted transition-colors duration-150 hover:text-accent sm:block">
              Back office
            </Link>
          ) : null}
          <HeaderSearch />
          <Link
            href={user ? "/account/orders" : "/login"}
            aria-label={user ? "Your account" : "Sign in"}
            className="inline-flex size-10 items-center justify-center rounded-md transition-colors duration-150 hover:bg-subtle"
          >
            <User className="size-5" strokeWidth={1.5} />
          </Link>
          <CartButton />
        </div>
      </div>
      <div className="border-t border-border md:hidden">
        <div className="container-page overflow-x-auto">
          <Suspense fallback={<div className="h-11" />}>
            <HeaderNav categories={categories} className="h-11" />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
