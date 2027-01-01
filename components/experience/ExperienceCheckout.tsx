"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useCart } from "@/app/context/CartContext";
import { canSubmitProductToOrderApi } from "./ExperienceCatalog";
import { formatProductPrice } from "@/lib/price";
import styles from "./experience.module.css";

const CARD_NUMBER = "5047061132814746";

type Success = { orderId: string | number; totalPrice: number };

export default function ExperienceCheckout() {
  const { cart, totalPrice, totalPriceValid, clearCart } = useCart();
  const [copyMessage, setCopyMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<Success | null>(null);
  const [error, setError] = useState("");

  async function copyCardNumber() {
    try {
      await navigator.clipboard.writeText(CARD_NUMBER);
      setCopyMessage("شماره کارت کپی شد.");
    } catch {
      setCopyMessage("کپی انجام نشد؛ شماره کارت را به‌صورت دستی وارد کنید.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (cart.length === 0) {
      setError("سبد خرید خالی است.");
      return;
    }
    if (!totalPriceValid) {
      setError("قیمت یا جمع کل سبد معتبر نیست؛ محصولات را بررسی کنید و دوباره تلاش کنید.");
      return;
    }
    const invalidItem = cart.find((item) => !canSubmitProductToOrderApi(item));
    if (invalidItem) {
      setError(`شناسه یا قالب قیمت محصول «${invalidItem.name}» با سامانه ثبت سفارش فعلی سازگار نیست. لطفاً محصول را از سبد حذف کنید و برای راهنمایی با پشتیبانی تماس بگیرید.`);
      return;
    }

    const form = event.currentTarget;
    const receipt = new FormData(form).get("receipt");
    if (!(receipt instanceof File) || receipt.size < 1 || receipt.size > 5 * 1024 * 1024) {
      setError("لطفاً تصویر رسید معتبر با حجم کمتر از ۵ مگابایت انتخاب کنید.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(receipt.type)) {
      setError("فرمت رسید باید JPG، PNG یا WEBP باشد.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData(form);
      formData.set("items", JSON.stringify(cart.map(({ id, slug, quantity }) => ({ id, slug, quantity }))));
      const response = await fetch("/api/orders", { method: "POST", body: formData });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || `ثبت سفارش ناموفق بود (خطای ${response.status}). لطفاً دوباره تلاش کنید.`);
      }

      clearCart();
      setSuccess({ orderId: data.orderId, totalPrice: Number(data.totalPrice) || totalPrice });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "ثبت سفارش ناموفق بود.");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <main className={styles.contentPage} id="top">
        <section className={styles.checkoutSuccess} role="status">
          <span aria-hidden="true">✓</span>
          <p className={styles.eyebrow}><span /> SHINEBRIDE</p>
          <h1>سفارش شما ثبت شد</h1>
          <p>شماره سفارش: <bdi>{String(success.orderId)}</bdi></p>
          <p>وضعیت پرداخت: در انتظار بررسی رسید</p>
          <p>مبلغ ثبت‌شده: <bdi>{formatProductPrice(success.totalPrice)} تومان</bdi></p>
          <Link href="/experience/products" className={styles.primaryButton}>بازگشت به محصولات <span aria-hidden="true">←</span></Link>
        </section>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className={styles.contentPage} id="top">
        <section className={styles.emptyCart}>
          <p className={styles.eyebrow}><span /> SHINEBRIDE</p>
          <h1>سبد خرید خالی است</h1>
          <Link href="/experience/products" className={styles.primaryButton}>مشاهده محصولات <span aria-hidden="true">←</span></Link>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.contentPage} id="top">
      <section className={styles.pageHeroCompact}>
        <p className={styles.eyebrow}><span /> SHINEBRIDE</p>
        <h1>تسویه‌حساب</h1>
        <p>اطلاعات ارسال و تصویر رسید را ثبت کنید.</p>
      </section>

      <div className={styles.checkoutLayout}>
        <form onSubmit={handleSubmit} className={styles.checkoutForm}>
          <div className={styles.formSection}>
            <p className={styles.eyebrow}><span /> مرحله اول</p>
            <h2>اطلاعات ارسال</h2>
            <div className={styles.formGrid}>
              <label>نام و نام خانوادگی<input name="customerName" required minLength={3} maxLength={160} autoComplete="name" /></label>
              <label>شماره موبایل<input name="phone" required inputMode="numeric" pattern="09[0-9]{9}" dir="ltr" placeholder="09123456789" autoComplete="tel" /></label>
              <label>استان<input name="province" required maxLength={100} autoComplete="address-level1" /></label>
              <label>شهر<input name="city" required maxLength={100} autoComplete="address-level2" /></label>
              <label className={styles.formWide}>آدرس کامل<textarea name="address" required rows={3} maxLength={2000} autoComplete="street-address" /></label>
              <label className={styles.formWide}>کد پستی<input name="postalCode" required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} dir="ltr" autoComplete="postal-code" /></label>
            </div>
          </div>

          <div className={styles.formSection}>
            <p className={styles.eyebrow}><span /> مرحله دوم</p>
            <h2>پرداخت کارت‌به‌کارت</h2>
            <div className={styles.bankCard}>
              <span>شماره کارت مقصد</span>
              <bdi dir="ltr">5047 0611 3281 4746</bdi>
              <p><span>صاحب کارت:</span> المیرا ثابت نعمتی زاده</p>
              <button type="button" onClick={copyCardNumber}>کپی شماره کارت</button>
              {copyMessage && <span className={styles.formNotice} role="status">{copyMessage}</span>}
            </div>
            <label className={styles.receiptField}>تصویر رسید پرداخت
              <input name="receipt" required accept="image/jpeg,image/png,image/webp" type="file" />
              <small>JPG، PNG یا WEBP · حداکثر ۵ مگابایت</small>
            </label>
          </div>

          {error && <p className={styles.formError} role="alert">{error}</p>}
          <button type="submit" disabled={submitting} className={styles.checkoutSubmit}>{submitting ? "در حال ثبت سفارش..." : "ثبت سفارش و ارسال رسید"}</button>
          <p className={styles.checkoutDisclaimer}>قیمت و موجودی هر محصول پیش از ثبت نهایی توسط فروشگاه بررسی می‌شود.</p>
        </form>

        <aside className={styles.orderSummary}>
          <p className={styles.eyebrow}><span /> جمع‌بندی</p>
          <h2>سفارش شما</h2>
          <div className={styles.checkoutItems}>
            {cart.map((item) => <div key={`${typeof item.id}-${item.id}`}><span>{item.name} × {item.quantity.toLocaleString("fa-IR")}</span><bdi>{formatProductPrice(item.price)} تومان</bdi></div>)}
          </div>
          <div className={styles.summaryRow}><span>هزینه ارسال</span><span>پس‌کرایه</span></div>
          <div className={styles.summaryTotal}><span>مبلغ قابل پرداخت</span><bdi>{totalPriceValid ? `${formatProductPrice(totalPrice)} تومان` : "نیازمند بررسی قیمت"}</bdi></div>
          {!totalPriceValid && <p className={styles.formNotice}>قیمت یا جمع کل سبد با قالب صحیح و امن قابل محاسبه نیست؛ پیش از ثبت سفارش قیمت‌ها را اصلاح کنید.</p>}
          <Link href="/experience/cart" className={styles.quietLink}>بازگشت به سبد خرید <span aria-hidden="true">←</span></Link>
        </aside>
      </div>
    </main>
  );
}
