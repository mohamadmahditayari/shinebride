"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/app/context/CartContext";
import { formatProductPrice } from "@/lib/price";

const CARD_NUMBER = "5047061132814746";

export default function CheckoutPage() {
  const { cart, totalPrice, totalPriceValid, clearCart } = useCart();
  const hasInvalidPrice = !totalPriceValid;
  const [copyMessage, setCopyMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ orderId: string | number; totalPrice: number } | null>(null);
  const [error, setError] = useState("");

  async function copyCardNumber() {
    try {
      await navigator.clipboard.writeText(CARD_NUMBER);
      setCopyMessage("شماره کارت با موفقیت کپی شد");
    } catch {
      setCopyMessage("کپی انجام نشد، شماره کارت را دستی کپی کنید");
    }
  }

  if (success) {
    return (
      <main className="shine-page-shell min-h-screen bg-[var(--shine-ivory)] px-4 py-16">
        <div className="mx-auto max-w-xl rounded-3xl border border-[var(--shine-gold)]/20 bg-[var(--shine-white-warm)] p-8 text-center shadow-soft">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl">✓</div>
          <h1 className="text-2xl font-bold text-[var(--shine-brown-dark)]">سفارش شما ثبت شد</h1>
          <p className="mt-4 text-sm text-[var(--shine-gray-soft)]">
            شماره سفارش: <bdi className="font-bold text-[var(--shine-brown-dark)]">{String(success.orderId)}</bdi>
          </p>
          <p className="mt-2 text-sm text-[var(--shine-gray-soft)]">
            وضعیت: <span className="font-bold text-amber-700">در انتظار بررسی پرداخت</span>
          </p>
          <p className="mt-2 text-sm text-[var(--shine-gray-soft)]">
            مبلغ ثبت‌شده: <bdi className="font-bold text-[var(--shine-brown-dark)]">{formatProductPrice(success.totalPrice)} تومان</bdi>
          </p>
          <Link href="/products" className="mt-7 inline-flex rounded-full bg-[var(--shine-gold)] px-8 py-3 text-sm font-bold text-white">
            بازگشت به محصولات
          </Link>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="shine-page-shell flex min-h-screen items-center justify-center bg-[var(--shine-ivory)] px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[var(--shine-brown-dark)]">سبد خرید خالی است</h1>
          <Link href="/products" className="mt-6 inline-flex rounded-full bg-[var(--shine-gold)] px-8 py-3 text-sm font-bold text-white">
            مشاهده محصولات
          </Link>
        </div>
      </main>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!totalPriceValid) {
      setError("قیمت یا تعداد یک یا چند قلم معتبر نیست؛ سبد خرید را بررسی و اصلاح کنید.");
      return;
    }
    setSubmitting(true);

    try {
      const form = event.currentTarget;
      const formData = new FormData(form);
      formData.set("items", JSON.stringify(cart.map((item) => ({ id: item.id, slug: item.slug, quantity: item.quantity }))));

      const response = await fetch("/api/orders", {
        method: "POST",
        body: formData,
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || `ثبت سفارش ناموفق بود (خطای ${response.status}). لطفاً دوباره تلاش کنید.`);
      }

      clearCart();
      setSuccess({ orderId: data.orderId, totalPrice: data.totalPrice });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "ثبت سفارش ناموفق بود.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="shine-page-shell min-h-screen bg-[var(--shine-ivory)] px-4 py-10 md:px-8 md:py-16">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 text-center">
          <p className="mb-2 text-xs tracking-[4px] text-[var(--shine-gold)]">SHINEBRIDE</p>
          <h1 className="text-3xl font-bold text-[var(--shine-brown-dark)]">تسویه و پرداخت کارت‌به‌کارت</h1>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <form onSubmit={handleSubmit} className="rounded-3xl border border-[var(--shine-gold)]/15 bg-[var(--shine-white-warm)] p-5 shadow-soft md:p-8">
            <h2 className="mb-6 text-xl font-bold text-[var(--shine-brown-dark)]">اطلاعات ارسال</h2>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium text-[var(--shine-brown-dark)]">
                نام و نام خانوادگی
                <input name="customerName" required minLength={3} className="mt-2 w-full rounded-xl border border-[var(--shine-gold)]/20 bg-white px-4 py-3 outline-none focus:border-[var(--shine-gold)]" />
              </label>
              <label className="text-sm font-medium text-[var(--shine-brown-dark)]">
                شماره موبایل
                <input name="phone" required inputMode="numeric" pattern="09[0-9]{9}" dir="ltr" placeholder="09123456789" className="mt-2 w-full rounded-xl border border-[var(--shine-gold)]/20 bg-white px-4 py-3 text-left outline-none focus:border-[var(--shine-gold)]" />
              </label>
              <label className="text-sm font-medium text-[var(--shine-brown-dark)]">
                استان
                <input name="province" required className="mt-2 w-full rounded-xl border border-[var(--shine-gold)]/20 bg-white px-4 py-3 outline-none focus:border-[var(--shine-gold)]" />
              </label>
              <label className="text-sm font-medium text-[var(--shine-brown-dark)]">
                شهر
                <input name="city" required className="mt-2 w-full rounded-xl border border-[var(--shine-gold)]/20 bg-white px-4 py-3 outline-none focus:border-[var(--shine-gold)]" />
              </label>
              <label className="text-sm font-medium text-[var(--shine-brown-dark)] md:col-span-2">
                آدرس کامل
                <textarea name="address" required rows={3} className="mt-2 w-full rounded-xl border border-[var(--shine-gold)]/20 bg-white px-4 py-3 outline-none focus:border-[var(--shine-gold)]" />
              </label>
              <label className="text-sm font-medium text-[var(--shine-brown-dark)] md:col-span-2">
                کد پستی
                <input name="postalCode" required inputMode="numeric" pattern="[0-9]{10}" dir="ltr" maxLength={10} className="mt-2 w-full rounded-xl border border-[var(--shine-gold)]/20 bg-white px-4 py-3 text-left outline-none focus:border-[var(--shine-gold)]" />
              </label>
            </div>

            <div className="mt-7 border-t border-[var(--shine-gold)]/15 pt-6">
              <h2 className="mb-4 text-xl font-bold text-[var(--shine-brown-dark)]">اطلاعات کارت مقصد</h2>
              <div className="rounded-2xl border border-[var(--shine-gold)]/20 bg-gradient-to-br from-white to-[var(--shine-ivory)] p-5">
                <p className="text-xs text-[var(--shine-gray-soft)]">شماره کارت</p>
                <bdi dir="ltr" className="mt-1 block text-xl font-bold tracking-[2px] text-[var(--shine-brown-dark)]">5047 0611 3281 4746</bdi>
                <p className="mt-4 text-sm"><span className="text-[var(--shine-gray-soft)]">صاحب کارت:</span> <b className="text-[var(--shine-brown-dark)]">المیرا ثابت نعمتی زاده</b></p>

                <button type="button" onClick={copyCardNumber} className="mt-5 min-h-12 w-full rounded-xl border border-[var(--shine-gold)]/35 bg-[var(--shine-white-warm)] px-5 py-3 text-sm font-bold text-[var(--shine-brown-dark)] shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--shine-gold)] hover:bg-[var(--shine-gold)]/10 active:translate-y-0 md:w-auto">
                  کپی شماره کارت
                </button>
                {copyMessage && <p className="mt-3 text-sm font-medium text-[var(--shine-brown-dark)]" role="status">{copyMessage}</p>}
              </div>

              <label className="mt-5 block text-sm font-medium text-[var(--shine-brown-dark)]">
                تصویر رسید پرداخت
                <input name="receipt" required accept="image/jpeg,image/png,image/webp" type="file" className="mt-2 block w-full rounded-xl border border-[var(--shine-gold)]/20 bg-white px-3 py-3 text-sm file:ml-3 file:rounded-lg file:border-0 file:bg-[var(--shine-gold)] file:px-4 file:py-2 file:text-white" />
              </label>
            </div>

            {error && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

            <button type="submit" disabled={submitting} className="mt-6 w-full rounded-full bg-[var(--shine-gold)] py-4 text-base font-bold text-white shadow-lg shadow-[var(--shine-gold)]/20 disabled:opacity-60">
              {submitting ? "در حال ثبت سفارش..." : "ثبت سفارش و ارسال رسید"}
            </button>
          </form>

          <aside className="h-fit rounded-3xl border border-[var(--shine-gold)]/15 bg-[var(--shine-white-warm)] p-5 shadow-soft md:p-7 lg:sticky lg:top-24">
            <h2 className="text-lg font-bold text-[var(--shine-brown-dark)]">خلاصه سفارش</h2>
            <div className="mt-5 space-y-3">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 border-b border-[var(--shine-gold)]/10 pb-3 text-sm">
                  <span className="text-[var(--shine-brown-dark)]">{item.name} × {item.quantity}</span>
                  <span className="whitespace-nowrap font-bold text-[var(--shine-gold)]">{formatProductPrice(item.price)} تومان</span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between rounded-2xl bg-[var(--shine-ivory)] p-4">
              <span className="font-bold text-[var(--shine-brown-dark)]">مبلغ قابل پرداخت</span>
              <bdi className="text-xl font-black text-[var(--shine-gold)]">
                {hasInvalidPrice ? "نیازمند بررسی قیمت" : `${formatProductPrice(totalPrice)} تومان`}
              </bdi>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
