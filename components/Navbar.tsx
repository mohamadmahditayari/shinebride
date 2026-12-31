"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import SearchBar from "./SearchBar";
import { useCart } from "@/app/context/CartContext";

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { totalItems } = useCart();

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    if (pathname !== "/") { window.location.href = `/#${id}`; return; }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--shine-gold)]/15 bg-[var(--shine-ivory)]/95 shadow-[0_4px_20px_rgba(81,72,62,0.05)] backdrop-blur-2xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-3 sm:px-4 md:h-20 md:px-8">
        <Link href="/" className="shrink-0">
          <span dir="ltr" className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-lg tracking-[3px] text-[var(--shine-brown-dark)] sm:text-xl sm:tracking-[4px] md:text-2xl md:tracking-[6px] font-light">SHINE</span>
            <span className="text-lg tracking-[3px] text-[var(--shine-gold)] sm:text-xl sm:tracking-[4px] md:text-2xl md:tracking-[6px] font-light">BRIDE</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-[var(--shine-gray-soft)] lg:flex">
          {[{ label: "خانه", href: "/" }, { label: "محصولات", href: "/products" }].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`relative pb-0.5 transition hover:text-[var(--shine-gold)] after:absolute after:bottom-0 after:right-0 after:h-px after:w-0 after:bg-[var(--shine-gold)] after:transition-all hover:after:w-full ${pathname === item.href ? "text-[var(--shine-gold)] after:w-full" : ""}`}
            >
              {item.label}
            </Link>
          ))}
          <button onClick={() => scrollToSection("about")} className="relative pb-0.5 transition hover:text-[var(--shine-gold)] after:absolute after:bottom-0 after:right-0 after:h-px after:w-0 after:bg-[var(--shine-gold)] after:transition-all hover:after:w-full">درباره ما</button>
          <button onClick={() => scrollToSection("contact")} className="relative pb-0.5 transition hover:text-[var(--shine-gold)] after:absolute after:bottom-0 after:right-0 after:h-px after:w-0 after:bg-[var(--shine-gold)] after:transition-all hover:after:w-full">تماس با ما</button>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <SearchBar compact />
          <Link href="/cart" className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--shine-gold)]/20 bg-[var(--shine-gold)]/5 transition hover:bg-[var(--shine-gold)]/10">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--shine-brown-dark)" strokeWidth="1.8">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
            </svg>
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--shine-gold)] text-[10px] font-bold text-[var(--shine-white-warm)]">
                {totalItems}
              </span>
            )}
          </Link>
          <Link
            href="/products"
            className="rounded-full bg-[var(--shine-gold)] px-5 py-2.5 text-sm text-[var(--shine-white-warm)] shadow-md shadow-[var(--shine-gold)]/20 transition hover:shadow-[var(--shine-gold)]/35 hover:bg-[var(--shine-gold-light)]"
          >
            سفارش دهید
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <SearchBar compact onOpenChange={(isOpen) => { if (isOpen) setMenuOpen(false); }} />
          <Link href="/cart" className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--shine-gold)]/20 bg-[var(--shine-gold)]/5">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--shine-brown-dark)" strokeWidth="1.8">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
            </svg>
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--shine-gold)] text-[10px] font-bold text-[var(--shine-white-warm)]">
                {totalItems}
              </span>
            )}
          </Link>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--shine-gold)]/20 bg-[var(--shine-gold)]/5"
            aria-label="منو"
          >
            {menuOpen ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--shine-brown-dark)" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--shine-brown-dark)" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="flex flex-col gap-1 border-t border-[var(--shine-gold)]/10 bg-[var(--shine-ivory-light)]/95 px-4 py-3 backdrop-blur-2xl lg:hidden">
          <Link href="/" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-right text-sm text-[var(--shine-gray-soft)] transition hover:bg-[var(--shine-gold)]/5 hover:text-[var(--shine-gold)]">خانه</Link>
          <Link href="/products" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-right text-sm text-[var(--shine-gray-soft)] transition hover:bg-[var(--shine-gold)]/5 hover:text-[var(--shine-gold)]">محصولات</Link>
          <button onClick={() => scrollToSection("about")} className="rounded-xl px-4 py-3 text-right text-sm text-[var(--shine-gray-soft)] transition hover:bg-[var(--shine-gold)]/5 hover:text-[var(--shine-gold)]">درباره ما</button>
          <button onClick={() => scrollToSection("contact")} className="rounded-xl px-4 py-3 text-right text-sm text-[var(--shine-gray-soft)] transition hover:bg-[var(--shine-gold)]/5 hover:text-[var(--shine-gold)]">تماس با ما</button>
          <a href="https://instagram.com/shine._bride" target="_blank" rel="noopener noreferrer" className="rounded-xl px-4 py-3 text-right text-sm text-[var(--shine-gold)] transition hover:bg-[var(--shine-gold)]/5">اینستاگرام ✦</a>
        </div>
      )}
    </header>
  );
}
