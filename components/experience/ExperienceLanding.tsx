"use client";

import Image from "next/image";
import Link from "next/link";
import OptimizedImage from "@/components/OptimizedImage";
import { useEffect, useRef, useState } from "react";
import type { ExperienceCategory, ExperienceProduct } from "@/app/experience/data";
import { formatProductPrice } from "@/lib/price";
import styles from "./experience.module.css";

type Props = {
  categories: ExperienceCategory[];
  products: ExperienceProduct[];
  categoriesUnavailable: boolean;
  productsUnavailable: boolean;
};

function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={elementRef} className={`${styles.reveal} ${visible ? styles.revealed : ""} ${className}`}>
      {children}
    </div>
  );
}

function CategoryCard({ category, index }: { category: ExperienceCategory; index: number }) {
  return (
    <Reveal className={styles.categoryReveal}>
      <Link
        href={`/experience/products/${encodeURIComponent(category.slug)}`}
        className={styles.categoryCard}
        style={{ animationDelay: `${index * 80}ms` }}
      >
        <div className={styles.categoryImage}>
          {category.image ? (
            <OptimizedImage src={category.image} alt={category.name} fill className={styles.coverImage} />
          ) : (
            <span className={styles.categoryMonogram} aria-hidden="true">✦</span>
          )}
          <span className={styles.categoryShade} />
          <span className={styles.categoryName}>{category.name}</span>
          <span className={styles.categoryArrow} aria-hidden="true">↖</span>
        </div>
      </Link>
    </Reveal>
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
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  const handlePointerMove = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType === "touch" || !cardRef.current) return;
    const bounds = cardRef.current.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    cardRef.current.style.setProperty("--tilt-x", `${-y * 5}deg`);
    cardRef.current.style.setProperty("--tilt-y", `${x * 5}deg`);
  };

  const resetPointer = () => {
    cardRef.current?.style.setProperty("--tilt-x", "0deg");
    cardRef.current?.style.setProperty("--tilt-y", "0deg");
  };

  return (
    <Link
      ref={cardRef}
      href={`/experience/products/${encodeURIComponent(product.category)}/${encodeURIComponent(product.slug)}`}
      className={`${styles.productCard} ${visible ? styles.revealed : ""}`}
      style={{ transitionDelay: `${(index % 4) * 90}ms` }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
    >
      <div className={styles.productImage}>
        <OptimizedImage src={product.cover} alt={product.name} fill className={styles.coverImage} />
        <span className={styles.imageVeil} />
        <span className={styles.viewProduct}>مشاهده محصول <b aria-hidden="true">↖</b></span>
      </div>
      <div className={styles.productInfo}>
        <h3>{product.name}</h3>
        <p>{formatProductPrice(product.price)} <span>تومان</span></p>
      </div>
    </Link>
  );
}

export default function ExperienceLanding({
  categories,
  products,
  categoriesUnavailable,
  productsUnavailable,
}: Props) {
  return (
    <main className={styles.experience} id="top" dir="rtl">
      <section className={styles.hero} aria-labelledby="experience-title">
        <div className={styles.heroCopy}>
          <Reveal>
            <p className={styles.eyebrow}><span /> اکسسوری لوکس عروس</p>
            <h1 id="experience-title">درخششِ<br /><em>لحظه‌های خاص</em></h1>
            <p className={styles.heroDescription}>با عشق و هنر، زیباترین لحظات زندگیتان را ماندگار می‌کنیم.</p>
            <div className={styles.heroActions}>
              <Link className={styles.primaryButton} href="/experience/products">مشاهده محصولات <span aria-hidden="true">←</span></Link>
            </div>
            <form action="/experience/products" method="get" className={styles.searchForm} role="search">
              <label className={styles.visuallyHidden} htmlFor="experience-search">جستجوی محصولات</label>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></svg>
              <input id="experience-search" type="search" name="q" placeholder="جستجوی محصولات..." />
              <button type="submit" aria-label="جستجو">جستجو</button>
            </form>
          </Reveal>
        </div>

        <div className={styles.heroArtwork}>
          <div className={styles.heroAura} />
          <div className={styles.heroOrbit} />
          <div className={styles.heroFrame}>
            <Image src="/images/logo.png" alt="نشان ShineBride" width={280} height={360} priority className={styles.heroBrandEmblem} />
          </div>
          <div className={styles.heroStats} aria-label="ShineBride در چند عدد">
            <div className={styles.heroStat}><strong>+۱۰۰۰</strong><span>مشتری راضی</span></div>
            <div className={styles.heroStat}><strong>+۵۰</strong><span>مدل اختصاصی</span></div>
            <div className={styles.heroStat}><strong>+۶</strong><span>سال تجربه</span></div>
          </div>
          <span className={styles.artworkSpark} />
        </div>
      </section>

      <section className={styles.categorySection} id="experience-categories" aria-labelledby="categories-title">
        <div className={styles.sectionHeader}>
          <Reveal>
            <p className={styles.eyebrow}><span /> انتخابی برای هر سلیقه</p>
            <h2 id="categories-title">دسته‌بندی <em>محصولات</em></h2>
          </Reveal>
          <Link className={styles.sectionLink} href="/experience/products">همه محصولات <span aria-hidden="true">←</span></Link>
        </div>
        {categoriesUnavailable ? (
          <p className={styles.emptyState} role="status">دریافت دسته‌بندی‌ها در حال حاضر ممکن نیست. لطفاً کمی بعد دوباره تلاش کنید.</p>
        ) : categories.length > 0 ? (
          <div className={styles.categoryGrid}>
            {categories.map((category, index) => <CategoryCard key={category.id} category={category} index={index} />)}
          </div>
        ) : (
          <p className={styles.emptyState} role="status">در حال حاضر دسته‌بندی‌ای برای نمایش وجود ندارد.</p>
        )}
      </section>

      <section className={styles.featuredSection} id="experience-featured" aria-labelledby="featured-title">
        <div className={styles.featuredGlow} aria-hidden="true" />
        <div className={styles.sectionHeader}>
          <Reveal>
            <p className={styles.eyebrow}><span /> ShineBride selection</p>
            <h2 id="featured-title">محصولات <em>منتخب</em></h2>
          </Reveal>
          <Link className={styles.sectionLink} href="/experience/products">مشاهده همه <span aria-hidden="true">←</span></Link>
        </div>
        {productsUnavailable ? (
          <p className={styles.emptyState} role="status">دریافت محصولات در حال حاضر ممکن نیست. لطفاً کمی بعد دوباره تلاش کنید.</p>
        ) : products.length > 0 ? (
          <div className={styles.productGrid}>
            {products.map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}
          </div>
        ) : (
          <p className={styles.emptyState} role="status">در حال حاضر محصولی برای نمایش وجود ندارد.</p>
        )}
      </section>

      <section className={styles.brandStory} id="experience-about">
        <Reveal className={styles.brandStoryInner}>
          <Image src="/images/logo.png" alt="نشان ShineBride" width={74} height={96} className={styles.storyLogo} />
          <p className={styles.eyebrow}><span /> ShineBride — با عشق و هنر</p>
          <h2>زیباییِ ماندگار،<br /><em>برای لحظه‌های شما</em></h2>
          <p className={styles.storyText}>اکسسوری لوکس عروس، طراحی اختصاصی و کیفیتی که لحظه‌های خاص را به خاطره‌ای ماندگار تبدیل می‌کند.</p>
          <Link className={styles.primaryButton} href="/experience/products">ورود به فروشگاه <span aria-hidden="true">←</span></Link>
        </Reveal>
      </section>
    </main>
  );
}
