"use client";

import { useState } from "react";
import { useCart } from "@/app/context/CartContext";

type Props = {
  product: {
    id: string | number;
    name: string;
    price: string;
    cover: string;
    category: string;
    slug: string;
  };
};

export default function AddToCart({ product }: Props) {
  const { addToCart, cart } = useCart();
  const [added, setAdded] = useState(false);
  const cartItem = cart.find((i) => i.id === product.id);
  const inCart = Boolean(cartItem);
  const limitReached = (cartItem?.quantity || 0) >= 99;

  const handle = () => {
    if (limitReached) return;
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <button
      onClick={handle}
      disabled={limitReached}
      className={`mt-8 w-full rounded-full py-4 text-base font-semibold shadow-lg transition-all duration-300 ${
        added
          ? "bg-green-500 shadow-green-200 text-white"
          : "bg-[var(--shine-gold)] shadow-[var(--shine-gold)]/30 text-[var(--shine-white-warm)] hover:shadow-[var(--shine-gold)]/45 hover:-translate-y-0.5 hover:bg-[var(--shine-gold-light)]"
      }`}
    >
      {limitReached ? "حداکثر تعداد مجاز (۹۹)" : added ? "✓ به سبد اضافه شد" : inCart ? "افزودن مجدد به سبد" : "افزودن به سبد خرید"}
    </button>
  );
}
