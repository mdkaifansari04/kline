import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="text-2xl heading-tight">Page not found</h1>
      <p className="text-sm text-muted">The page you are looking for does not exist.</p>
      <Button asChild>
        <Link href="/">Back to the store</Link>
      </Button>
    </main>
  );
}
