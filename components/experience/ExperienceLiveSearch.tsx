"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import OptimizedImage from "@/components/OptimizedImage";
import { formatProductPrice } from "@/lib/price";
import styles from "./experience.module.css";

type SearchProduct = {
  id: string | number;
  name: string;
  price: string;
  cover: string;
  slug: string;
  category: string;
  categoryName: string;
};

export default function ExperienceLiveSearch() {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    const term = query.trim();
    if (!term) {
      setProducts([]);
      setLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/products/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const result = await response.json().catch(() => null) as { products?: SearchProduct[]; error?: string } | null;
        if (!result) throw new Error("پاسخ جستجو دریافت نشد. لطفاً دوباره تلاش کنید.");
        if (!response.ok) throw new Error(result.error || "جستجو انجام نشد.");
        setProducts(result.products || []);
      } catch (searchError) {
        if (controller.signal.aborted) return;
        setProducts([]);
        setError(searchError instanceof Error ? searchError.message : "جستجو انجام نشد.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    if (term) window.location.href = `/experience/products?q=${encodeURIComponent(term)}`;
  }

  return (
    <div ref={searchRef} className={styles.liveSearch}>
      <form action="/experience/products" method="get" onSubmit={submitSearch} className={styles.searchForm} role="search">
        <label className={styles.visuallyHidden} htmlFor="experience-search">جستجوی محصولات</label>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></svg>
        <input
          ref={inputRef}
          id="experience-search"
          type="search"
          name="q"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="جستجوی محصولات..."
          autoComplete="off"
          aria-autocomplete="list"
          aria-controls="experience-search-results"
        />
        {query && (
          <button type="button" className={styles.clearSearch} aria-label="پاک کردن جستجو" onClick={() => { setQuery(""); inputRef.current?.focus(); }}>×</button>
        )}
        <button type="submit" aria-label="نمایش همه نتایج">جستجو</button>
      </form>

      {open && query.trim() && (
        <div id="experience-search-results" className={styles.liveSearchResults} role="listbox" aria-label="پیشنهادهای محصولات">
          {loading ? (
            <p className={styles.liveSearchMessage} role="status">در حال جستجو...</p>
          ) : error ? (
            <p className={styles.liveSearchMessage} role="status">{error}</p>
          ) : products.length ? (
            products.map((product) => (
              <Link
                key={String(product.id)}
                href={`/experience/products/${encodeURIComponent(product.category)}/${encodeURIComponent(product.slug)}`}
                className={styles.liveSearchItem}
                role="option"
                aria-selected="false"
                onClick={() => setOpen(false)}
              >
                <span className={styles.liveSearchImage}>
                  <OptimizedImage src={product.cover} alt={product.name} fill className={styles.coverImage} />
                </span>
                <span className={styles.liveSearchDetails}>
                  <span className={styles.liveSearchName}>{product.name}</span>
                  <span className={styles.liveSearchMeta}>{product.categoryName} <i aria-hidden="true">·</i> {formatProductPrice(product.price)} تومان</span>
                </span>
                <span className={styles.liveSearchArrow} aria-hidden="true">←</span>
              </Link>
            ))
          ) : (
            <p className={styles.liveSearchMessage} role="status">محصولی مطابق جستجوی شما پیدا نشد.</p>
          )}
        </div>
      )}
    </div>
  );
}
