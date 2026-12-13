import type { Metadata } from "next";
import { CartPageContent } from "@/components/store/CartPage";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <h1 className="mb-8 text-2xl heading-tight md:text-3xl">Cart</h1>
      <CartPageContent />
    </div>
  );
}
