"use client";

import Link from "next/link";
import { useCart } from "@/app/context/CartContext";
import { normalizeImageSrc } from "@/lib/image";
import OptimizedImage from "@/components/OptimizedImage";
import { formatProductPrice } from "@/lib/price";

export default function CartPage() {
  const { cart, removeFromCart, updateQty, clearCart, totalItems, totalPrice, totalPriceValid } = useCart();
  const hasInvalidTotal = !totalPriceValid;

  if (cart.length === 0) {
    return (
      <main className="shine-page-shell flex min-h-screen items-center justify-center bg-[var(--shine-ivory)] px-6">
        <div className="text-center">
          <div className="mb-6 text-7xl">🛒</div>
          <h1 className="mb-3 text-2xl text-[var(--shine-brown-dark)]">سبد خرید خالی است</h1>
          <p className="mb-8 text-sm text-[var(--shine-gray-soft)]">هنوز محصولی اضافه نکردید</p>
          <Link
            href="/products"
            className="inline-flex rounded-full bg-[var(--shine-gold)] px-8 py-3 text-sm text-[var(--shine-white-warm)] shadow-lg shadow-[var(--shine-gold)]/30 transition hover:-translate-y-0.5 hover:bg-[var(--shine-gold-light)]"
          >
            مشاهده محصولات
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="shine-page-shell min-h-screen bg-[var(--shine-ivory)] px-4 py-12 md:px-8 md:py-20">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 flex items-center justify-between">
          <div>
            <p className="mb-1 text-xs uppercase tracking-[4px] text-[var(--shine-gold)]">سبد خرید</p>
            <h1 className="text-3xl text-[var(--shine-brown-dark)]">{totalItems} محصول</h1>
          </div>
          <button onClick={clearCart} className="rounded-full border border-[var(--shine-gold)]/30 px-4 py-2 text-xs text-[var(--shine-brown-dark)] transition hover:text-[var(--shine-gold)] hover:bg-[var(--shine-gold)]/10">
            پاک کردن همه
          </button>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-4 md:col-span-2">
            {cart.map((item) => (
              <div key={item.id} className="flex gap-4 rounded-2xl border border-[var(--shine-gold)]/10 bg-[var(--shine-white-warm)] p-4 shadow-soft">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                  <OptimizedImage
                    src={normalizeImageSrc(item.cover || "/images/logo.png")}
                    alt={item.name}
                    fill
                    className="object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-[var(--shine-brown-dark)]">{item.name}</p>
                  <p className="mt-0.5 text-xs text-[var(--shine-gray-soft)]">{item.category}</p>
                      <p className="mt-1 text-sm font-bold text-[var(--shine-gold)]">{formatProductPrice(item.price)} تومان</p>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      onClick={() => updateQty(item.id, item.quantity - 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--shine-gold)]/30 text-sm text-[var(--shine-brown-dark)] transition hover:border-[var(--shine-gold)] hover:text-[var(--shine-gold)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-sm">{item.quantity}</span>
                    <button
                      onClick={() => updateQty(item.id, item.quantity + 1)}
                      disabled={item.quantity >= 99}
                      aria-label="افزایش تعداد"
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--shine-gold)]/30 text-sm text-[var(--shine-brown-dark)] transition hover:border-[var(--shine-gold)] hover:text-[var(--shine-gold)]"
                    >
                      +
                    </button>
                  </div>
                </div>

                <button onClick={() => removeFromCart(item.id)} className="self-start p-1 text-[var(--shine-gray-soft)] transition hover:text-red-400">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
            ))}
          </div>

          <div className="sticky top-24 h-fit rounded-2xl border border-[var(--shine-gold)]/10 bg-[var(--shine-white-warm)] p-6 shadow-soft">
            <h2 className="mb-6 text-lg text-[var(--shine-brown-dark)]">خلاصه سفارش</h2>

            <div className="mb-4 space-y-3 border-b border-[var(--shine-gold)]/10 pb-4 text-sm text-[var(--shine-brown-dark)]">
              <div className="flex justify-between">
                <span>تعداد محصولات</span>
                <span className="text-[var(--shine-brown-dark)]">{totalItems} عدد</span>
              </div>
              <div className="flex justify-between">
                <span>هزینه ارسال</span>
                <span className="text-[var(--shine-brown-dark)]">پس کرایه</span>
              </div>
            </div>

            <div className="mb-6 flex justify-between font-bold text-[var(--shine-brown-dark)]">
              <span>جمع کل</span>
              <bdi className="text-sm font-bold text-[var(--shine-gold)]">
                {hasInvalidTotal ? "نیازمند بررسی مبلغ" : `${formatProductPrice(totalPrice)} تومان`}
              </bdi>
            </div>
            {hasInvalidTotal && (
              <p role="status" className="mb-4 rounded-xl border border-amber-300/40 bg-amber-50 p-3 text-xs leading-6 text-amber-800">
                قیمت یا تعداد یک یا چند قلم معتبر نیست و جمع کل قابل محاسبه نیست؛ محصولات را بررسی کنید.
              </p>
            )}

            <Link
              href="/checkout"
              className="mt-2.5 block w-full rounded-full bg-[var(--shine-gold)] py-3.5 text-center text-sm font-bold text-white shadow-lg shadow-[var(--shine-gold)]/20 transition hover:-translate-y-0.5 hover:bg-[var(--shine-gold-light)]"
            >
              ادامه برای پرداخت کارت‌به‌کارت
            </Link>

            <a
              href="https://wa.me/989011322245"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 block w-full rounded-full border border-emerald-500/30 py-3.5 text-center text-sm text-emerald-700 transition hover:bg-emerald-50"
            >
              یا ثبت سفارش از واتساپ
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
