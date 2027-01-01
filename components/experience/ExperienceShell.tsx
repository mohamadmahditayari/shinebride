"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/app/context/CartContext";
import styles from "./experience.module.css";

const ambientSparks = Array.from({ length: 24 }, (_, index) => ({
  left: `${(index * 41 + 7) % 100}%`,
  top: `${(index * 59 + 17) % 100}%`,
  delay: `${(index % 10) * -0.9}s`,
  duration: `${7 + (index % 7)}s`,
  size: `${2 + (index % 2)}px`,
}));

export default function ExperienceShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { totalItems } = useCart();
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const originalChrome = [
      document.querySelector<HTMLElement>("body > header"),
      document.querySelector<HTMLElement>("body > footer"),
    ].filter((element): element is HTMLElement => element !== null);
    const previousState = originalChrome.map((element) => ({
      element,
      display: element.style.display,
      ariaHidden: element.getAttribute("aria-hidden"),
    }));

    previousState.forEach(({ element }) => {
      element.style.display = "none";
      element.setAttribute("aria-hidden", "true");
    });

    return () => {
      previousState.forEach(({ element, display, ariaHidden }) => {
        element.style.display = display;
        if (ariaHidden === null) element.removeAttribute("aria-hidden");
        else element.setAttribute("aria-hidden", ariaHidden);
      });
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    if (window.location.hash) return;
    shellRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  return (
    <div ref={shellRef} className={styles.experienceShell} dir="rtl">
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.liquidGlow} />
        <div className={styles.halo} />
        <div className={styles.grain} />
        {ambientSparks.map((spark, index) => (
          <span
            key={index}
            className={styles.spark}
            style={{
              left: spark.left,
              top: spark.top,
              animationDelay: spark.delay,
              animationDuration: spark.duration,
              width: spark.size,
              height: spark.size,
            }}
          />
        ))}
        <div className={styles.vignette} />
      </div>

      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="صفحه اصلی ShineBride">
          <Image src="/images/logo.png" alt="ShineBride" width={44} height={58} priority className={styles.brandLogo} />
          <span className={styles.wordmark}><b>SHINE</b><i>BRIDE</i></span>
        </Link>

        <nav className={styles.navigation} aria-label="منوی اصلی">
          <Link href="/">خانه</Link>
          <Link href="/experience/products">محصولات</Link>
          <Link href="/#experience-categories">دسته‌بندی‌ها</Link>
          <Link href="/experience/about">درباره ما</Link>
          <Link href="/experience/contact">تماس با ما</Link>
        </nav>

        <div className={styles.headerActions}>
          <Link className={styles.cartLink} href="/experience/cart" aria-label={`سبد خرید، ${totalItems} محصول`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><path d="M3 6h18M16 10a4 4 0 0 1-8 0" /></svg>
            {totalItems > 0 && <span className={styles.cartCount}>{totalItems > 99 ? "99+" : totalItems}</span>}
          </Link>
          <Link className={styles.headerCta} href="/experience/products">مشاهده محصولات <span aria-hidden="true">←</span></Link>
          <button
            type="button"
            className={styles.menuToggle}
            aria-label={menuOpen ? "بستن منو" : "بازکردن منو"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" /></svg>}
          </button>
        </div>

        {menuOpen && (
          <nav className={styles.mobileMenu} aria-label="منوی موبایل">
            <Link href="/" onClick={closeMenu}>خانه</Link>
            <Link href="/experience/products" onClick={closeMenu}>همه محصولات</Link>
            <Link href="/#experience-categories" onClick={closeMenu}>دسته‌بندی‌ها</Link>
            <Link href="/experience/about" onClick={closeMenu}>درباره ما</Link>
            <Link href="/experience/contact" onClick={closeMenu}>تماس با ما</Link>
            <Link href="/experience/cart" onClick={closeMenu}>سبد خرید ({totalItems})</Link>
          </nav>
        )}
      </header>

      <div className={styles.shellContent}>{children}</div>

      <footer className={styles.footer}>
        <div className={styles.footerBrand}>
          <Link href="/" aria-label="صفحه اصلی ShineBride"><Image src="/images/logo.png" alt="ShineBride" width={52} height={68} className={styles.footerLogo} /></Link>
          <p>با عشق و هنر، زیباترین لحظات زندگیتان را ماندگار می‌کنیم.</p>
        </div>
        <div className={styles.footerLinks}>
          <h2>دسترسی سریع</h2>
          <Link href="/">صفحه اصلی</Link>
          <Link href="/experience/products">محصولات</Link>
          <Link href="/experience/cart">سبد خرید</Link>
          <Link href="/experience/about">درباره ما</Link>
        </div>
        <div className={styles.footerContact}>
          <h2>ارتباط با ما</h2>
          <a href="tel:09011322245" dir="ltr">۰۹۰۱۱۳۲۲۲۴۵</a>
          <a href="https://instagram.com/shine._bride" target="_blank" rel="noopener noreferrer" dir="ltr">@shine._bride</a>
          <span>تهران، ایران · ارسال به سراسر ایران</span>
        </div>
        <div className={styles.footerBottom}>
          <span>© ShineBride</span>
          <Link href="/experience/contact">تماس با ما</Link>
          <a href="#top">بازگشت به بالا ↑</a>
        </div>
      </footer>
    </div>
  );
}
