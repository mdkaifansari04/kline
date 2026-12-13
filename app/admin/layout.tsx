import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SidebarNav } from "@/components/admin/Sidebar";
import { logoutAction } from "@/app/(auth)/actions";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Back office", template: "%s · Keyline back office" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-dvh text-sm lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-border bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between px-4 lg:px-6">
          <Link href="/admin" className="rounded-md text-lg font-semibold heading-tight">
            Keyline <span className="text-sm font-normal text-muted">Back office</span>
          </Link>
          <Link href="/" className="rounded-md text-sm text-muted hover:text-accent lg:hidden">
            View store
          </Link>
        </div>
        <div className="overflow-x-auto px-2 pb-2 lg:flex-1 lg:px-3">
          <SidebarNav />
        </div>
        <div className="hidden space-y-3 border-t border-border p-4 lg:block">
          <p className="truncate text-xs text-muted" title={admin.email ?? ""}>
            {admin.email}
          </p>
          <div className="flex gap-2">
            <Button asChild variant="secondary" size="sm" className="flex-1">
              <Link href="/">View store</Link>
            </Button>
            <form action={logoutAction} className="flex-1">
              <Button type="submit" variant="secondary" size="sm" className="w-full">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </main>
    </div>
  );
}
