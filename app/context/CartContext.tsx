"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { calculatePriceTotal, normalizeProductPrice } from "@/lib/price";

export type CartItem = {
  id: string | number;
  name: string;
  price: string;
  cover: string;
  category: string;
  slug: string;
  quantity: number;
};

type CartContextType = {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">) => void;
  removeFromCart: (id: string | number) => void;
  updateQty: (id: string | number, qty: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  totalPriceValid: boolean;
};

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("shinebride_cart");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCart(parsed.filter((item): item is CartItem =>
            item &&
            (typeof item.id === "string" || typeof item.id === "number") &&
            typeof item.name === "string" &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0
          ).map((item) => ({
            ...item,
            price: normalizeProductPrice(item.price) ?? String(item.price ?? ""),
          })));
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem("shinebride_cart", JSON.stringify(cart));
  }, [cart]);

  const addToCart = (item: Omit<CartItem, "quantity">) => {
    const canonicalItem = {
      ...item,
      price: normalizeProductPrice(item.price) ?? String(item.price ?? ""),
    };
    setCart((prev) => {
      const exists = prev.find((i) => i.id === canonicalItem.id);
      if (exists) {
        if (exists.quantity >= 99) return prev;
        return prev.map((i) => i.id === canonicalItem.id
          ? { ...canonicalItem, quantity: i.quantity + 1 }
          : i);
      }
      return [...prev, { ...canonicalItem, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string | number) => setCart((prev) => prev.filter((i) => i.id !== id));

  const updateQty = (id: string | number, qty: number) => {
    if (qty < 1) { removeFromCart(id); return; }
    if (qty > 99 || !Number.isInteger(qty)) return;
    setCart((prev) => prev.map((i) => i.id === id ? { ...i, quantity: qty } : i));
  };

  const clearCart = () => setCart([]);

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);
  const calculatedTotal = calculatePriceTotal(cart);
  const totalPriceValid = calculatedTotal !== null;
  const totalPrice = calculatedTotal ?? 0;

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQty, clearCart, totalItems, totalPrice, totalPriceValid }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
