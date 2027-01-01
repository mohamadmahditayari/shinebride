"use client";

import Link from "next/link";
import OptimizedImage from "@/components/OptimizedImage";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/app/context/CartContext";
import { formatProductPrice, parseProductPriceValue } from "@/lib/price";
import type { ExperienceCategory, ExperienceProduct } from "@/app/experience/data";
import styles from "./experience.module.css";

export function ExperienceReveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.1, rootMargin: "0px 0px -30px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={elementRef} className={`${styles.reveal} ${visible ? styles.revealed : ""} ${className}`}>{children}</div>;
}

export function ExperienceCategoryGrid({ categories }: { categories: ExperienceCategory[] }) {
  return (
    <div className={styles.categoryGrid}>
      {categories.map((category, index) => (
        <ExperienceReveal key={category.id} className={styles.categoryReveal}>
          <Link href={`/experience/products/${encodeURIComponent(category.slug)}`} className={styles.categoryCard} style={{ transitionDelay: `${(index % 4) * 70}ms` }}>
            <div className={styles.categoryImage}>
              {category.image ? <OptimizedImage src={category.image} alt={category.name} fill className={styles.coverImage} /> : <span className={styles.categoryMonogram} aria-hidden="true">✦</span>}
              <span className={styles.categoryShade} />
              <span className={styles.categoryName}>{category.name}</span>
              <span className={styles.categoryArrow} aria-hidden="true">↖</span>
            </div>
          </Link>
        </ExperienceReveal>
      ))}
    </div>
  );
}

function ProductCard({ product, index }: { product: ExperienceProduct; index: number }) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  const handlePointerMove = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType === "touch" || !cardRef.current) return;
    const bounds = cardRef.current.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    cardRef.current.style.setProperty("--tilt-x", `${-y * 4}deg`);
    cardRef.current.style.setProperty("--tilt-y", `${x * 4}deg`);
  };

  const resetTilt = () => {
    cardRef.current?.style.setProperty("--tilt-x", "0deg");
    cardRef.current?.style.setProperty("--tilt-y", "0deg");
  };

  return (
    <Link
      ref={cardRef}
      href={`/experience/products/${encodeURIComponent(product.category)}/${encodeURIComponent(product.slug)}`}
      className={`${styles.productCard} ${visible ? styles.revealed : ""}`}
      style={{ transitionDelay: `${(index % 4) * 75}ms` }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
    >
      <div className={styles.productImage}>
        <OptimizedImage src={product.cover} alt={product.name} fill loading="lazy" className={styles.coverImage} />
        <span className={styles.imageVeil} />
        <span className={styles.viewProduct}>مشاهده محصول <b aria-hidden="true">↖</b></span>
      </div>
      <div className={styles.productInfo}>
        <span className={styles.productCategory}>{product.category}</span>
        <h3>{product.name}</h3>
        <p>{formatProductPrice(product.price)} <span>تومان</span></p>
      </div>
    </Link>
  );
}

export function ExperienceProductGrid({ products }: { products: ExperienceProduct[] }) {
  return <div className={styles.productGrid}>{products.map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}</div>;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ORDER_SLUG_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function canSubmitProductToOrderApi(product: Pick<ExperienceProduct, "id" | "slug" | "price">) {
  const id = String(product.id).trim();
  const validProductReference = UUID_PATTERN.test(id) || ORDER_SLUG_PATTERN.test(product.slug);
  return validProductReference && parseProductPriceValue(product.price) !== null;
}

export function ExperienceAddToCart({ product }: { product: ExperienceProduct }) {
  const { addToCart, cart } = useCart();
  const [added, setAdded] = useState(false);
  const compatible = canSubmitProductToOrderApi(product);
  const cartItem = cart.find((item) => String(item.id) === String(product.id));
  const limitReached = (cartItem?.quantity || 0) >= 99;
  const inCart = Boolean(cartItem);

  const handleAdd = () => {
    if (limitReached) return;
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      cover: product.cover,
      category: product.category,
      slug: product.slug,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div>
      <button type="button" onClick={handleAdd} disabled={limitReached} className={styles.addToCartButton}>
        {limitReached ? "حداکثر تعداد مجاز (۹۹)" : added ? "✓ به سبد خرید اضافه شد" : inCart ? "افزودن دوباره به سبد خرید" : "افزودن به سبد خرید"}
      </button>
      {!compatible && <p className={styles.formNotice} role="status">این محصول به سبد افزوده می‌شود؛ اگر شناسه یا قالب قیمت با فرم ثبت سفارش سازگار نبود، از واتساپ برای تکمیل سفارش راهنمایی بگیرید.</p>}
    </div>
  );
}

export function ExperienceProductGallery({ product }: { product: ExperienceProduct }) {
  const [activeImage, setActiveImage] = useState(product.images[0] || product.cover);
  const gallery = product.images.length > 0 ? product.images : [product.cover];

  return (
    <div className={styles.gallery}>
      <div className={styles.galleryMain}>
        <OptimizedImage src={activeImage} alt={product.name} fill priority className={styles.galleryImage} />
        <span className={styles.galleryLight} aria-hidden="true" />
      </div>
      {gallery.length > 1 && (
        <div className={styles.galleryThumbs} aria-label="تصاویر محصول">
          {gallery.map((image, index) => (
            <button type="button" key={`${image}-${index}`} className={`${styles.galleryThumb} ${activeImage === image ? styles.galleryThumbActive : ""}`} onClick={() => setActiveImage(image)} aria-label={`نمایش تصویر ${index + 1}`} aria-pressed={activeImage === image}>
              <OptimizedImage src={image} alt="" fill loading="lazy" className={styles.coverImage} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
