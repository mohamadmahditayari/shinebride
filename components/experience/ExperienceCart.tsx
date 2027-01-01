"use client";

import Link from "next/link";
import OptimizedImage from "@/components/OptimizedImage";
import { useCart } from "@/app/context/CartContext";
import { formatProductPrice } from "@/lib/price";
import { canSubmitProductToOrderApi } from "./ExperienceCatalog";
import { useState } from "react";
import styles from "./experience.module.css";

export default function ExperienceCart() {
  const { cart, removeFromCart, updateQty, clearCart, totalItems, totalPrice, totalPriceValid } = useCart();
  const [confirmClear, setConfirmClear] = useState(false);
  const hasInvalidTotal = !totalPriceValid;
  const hasUnsupportedItems = cart.some((item) => !canSubmitProductToOrderApi(item));

  if (cart.length === 0) {
    return (
      <main className={styles.contentPage} id="top">
        <section className={styles.emptyCart}>
          <span className={styles.emptyCartIcon} aria-hidden="true">✧</span>
          <p className={styles.eyebrow}><span /> ShineBride</p>
          <h1>سبد خرید شما خالی است</h1>
          <p>برای شروع، محصولات مجموعه را ببینید.</p>
          <Link href="/experience/products" className={styles.primaryButton}>مشاهده محصولات <span aria-hidden="true">←</span></Link>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.contentPage} id="top">
      <section className={styles.pageHeroCompact}>
        <p className={styles.eyebrow}><span /> SHINEBRIDE</p>
        <h1>سبد خرید</h1>
        <p>{totalItems.toLocaleString("fa-IR")} محصول در سبد شماست</p>
      </section>

      <div className={styles.cartLayout}>
        <section className={styles.cartItems} aria-label="محصولات سبد خرید">
          <div className={styles.cartToolbar}>
            <Link href="/experience/products" className={styles.quietLink}>ادامه خرید <span aria-hidden="true">←</span></Link>
            <button type="button" className={styles.clearCartButton} onClick={() => setConfirmClear(true)}>پاک‌کردن سبد</button>
          </div>
          {cart.map((item) => (
            <article className={styles.cartItem} key={`${typeof item.id}-${item.id}`}>
              <Link href={`/experience/products/${encodeURIComponent(item.category)}/${encodeURIComponent(item.slug)}`} className={styles.cartItemImage} aria-label={`مشاهده ${item.name}`}>
                {item.cover ? <OptimizedImage src={item.cover} alt={item.name} fill loading="lazy" className={styles.coverImage} /> : <span aria-hidden="true">تصویر موجود نیست</span>}
              </Link>
              <div className={styles.cartItemDetails}>
                <Link href={`/experience/products/${encodeURIComponent(item.category)}/${encodeURIComponent(item.slug)}`} className={styles.cartItemName}>{item.name}</Link>
                <span className={styles.cartItemCategory}>{item.category}</span>
                <bdi className={styles.cartItemPrice}>{formatProductPrice(item.price)} تومان</bdi>
                <div className={styles.quantityControl} aria-label={`تعداد ${item.name}`}>
                  <button type="button" onClick={() => updateQty(item.id, item.quantity - 1)} aria-label="کاهش تعداد">−</button>
                  <span>{item.quantity.toLocaleString("fa-IR")}</span>
                  <button type="button" onClick={() => updateQty(item.id, item.quantity + 1)} aria-label="افزایش تعداد" disabled={item.quantity >= 99}>+</button>
                </div>
              </div>
              <button type="button" className={styles.removeItem} onClick={() => removeFromCart(item.id)} aria-label={`حذف ${item.name} از سبد`}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
              </button>
            </article>
          ))}
        </section>

        <aside className={styles.orderSummary}>
          <p className={styles.eyebrow}><span /> خلاصه سفارش</p>
          <h2>مبلغ قابل پرداخت</h2>
          <div className={styles.summaryRow}><span>تعداد اقلام</span><span>{totalItems.toLocaleString("fa-IR")}</span></div>
          <div className={styles.summaryRow}><span>هزینه ارسال</span><span>پس‌کرایه</span></div>
          <div className={styles.summaryTotal}><span>جمع کل</span><bdi>{hasInvalidTotal ? "نیازمند بررسی مبلغ" : `${formatProductPrice(totalPrice)} تومان`}</bdi></div>
          {hasInvalidTotal && <p className={styles.formNotice} role="status">قیمت یا تعداد یک یا چند قلم معتبر نیست و جمع کل قابل محاسبه نیست. قیمت‌ها و تعدادها را بررسی کنید.</p>}
          {hasUnsupportedItems && <p className={styles.formNotice} role="status">شناسه یا قالب قیمت یک یا چند محصول با API سفارش فعلی سازگار نیست؛ برای تکمیل این سفارش با فروشگاه تماس بگیرید یا اقلام ناسازگار را حذف کنید.</p>}
          <Link href="/experience/checkout" className={styles.primaryButton}>ادامه برای تسویه‌حساب <span aria-hidden="true">←</span></Link>
          {hasUnsupportedItems && <a href="https://wa.me/989011322245" target="_blank" rel="noopener noreferrer" className={styles.whatsappLink}>استعلام و سفارش از واتساپ</a>}
          <p className={styles.summaryNote}>مبلغ نهایی محصولات در زمان ثبت سفارش توسط فروشگاه بررسی می‌شود.</p>
        </aside>
      </div>

      {confirmClear && (
        <div className={styles.dialogBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmClear(false); }}>
          <section className={styles.confirmDialog} role="alertdialog" aria-modal="true" aria-labelledby="clear-cart-title">
            <h2 id="clear-cart-title">سبد خرید پاک شود؟</h2>
            <p>تمام محصولات از سبد خرید حذف خواهند شد.</p>
            <div><button type="button" className={styles.dialogCancel} onClick={() => setConfirmClear(false)}>انصراف</button><button type="button" className={styles.dialogConfirm} onClick={() => { clearCart(); setConfirmClear(false); }}>پاک‌کردن سبد</button></div>
          </section>
        </div>
      )}
    </main>
  );
}
