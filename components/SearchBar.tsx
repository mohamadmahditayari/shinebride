"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { normalizeImageSrc } from "@/lib/image";
import OptimizedImage from "@/components/OptimizedImage";
import { searchProducts } from "@/lib/products";
import { formatProductPrice } from "@/lib/price";

type Result = {
  id: string | number;
  name: string;
  category: string;
  categoryName?: string;
  slug: string;
  cover: string;
  price: string;
};

type Props = {
  compact?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export default function SearchBar({ compact = false, onOpenChange }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchedQuery, setSearchedQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const closeSearch = useCallback(() => {
    setOpen(false);
    setQuery("");
    setResults([]);
    setLoading(false);
    setSearchedQuery("");
    onOpenChange?.(false);
  }, [onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeSearch();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, closeSearch]);

  useEffect(() => {
    if (!open || compact) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, compact]);

  useEffect(() => {
    const term = query.trim();
    if (!open || !term) {
      setResults([]);
      setLoading(false);
      setSearchedQuery("");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setSearchedQuery("");
    const timer = window.setTimeout(async () => {
      const data = await searchProducts(term);
      if (cancelled) return;
      setResults(data.slice(0, 6));
      setSearchedQuery(term);
      setLoading(false);
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  function openSearch() {
    setOpen(true);
    onOpenChange?.(true);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }

  function goToProduct(item: Result) {
    closeSearch();
    router.push(`/products/${encodeURIComponent(item.category)}/${encodeURIComponent(item.slug)}`);
  }

  const icon = (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );

  const currentResults = searchedQuery === query.trim() ? results : [];
  const hasCompletedSearch = searchedQuery === query.trim() && Boolean(query.trim());

  const resultRows = (items: Result[]) => items.map((item) => (
    <button
      key={String(item.id)}
      type="button"
      role="option"
      aria-selected="false"
      onClick={() => goToProduct(item)}
      className="flex w-full items-center gap-3 border-b border-[#eee7d9] px-4 py-3 text-right transition last:border-0 hover:bg-[#faf7ef]"
    >
      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#f5f0e6]">
        <OptimizedImage src={normalizeImageSrc(item.cover, "/images/logo.png")} alt={item.name} fill className="object-cover" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-[#51483e]">{item.name}</span>
        <span className="mt-1 flex min-w-0 items-center gap-2 text-xs text-[#a18a5d]">
          <span className="truncate">{item.categoryName || item.category}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{formatProductPrice(item.price)} تومان</span>
        </span>
      </span>
      <span className="text-[#b2945b]" aria-hidden="true">←</span>
    </button>
  ));

  const resultsContent = (
    <div id="product-search-results" role="listbox" aria-label="پیشنهادهای محصولات" className="mt-3 max-h-[min(60vh,24rem)] overflow-y-auto rounded-2xl border border-[#eee7d9] bg-white shadow-[0_14px_36px_rgba(64,52,34,0.08)]">
      {loading || (query.trim() && !hasCompletedSearch) ? (
        <p className="px-4 py-5 text-center text-sm text-[#897f72]" role="status">در حال جستجو...</p>
      ) : currentResults.length > 0 ? (
        <div>{resultRows(currentResults)}</div>
      ) : hasCompletedSearch ? (
        <p className="px-4 py-6 text-center text-sm text-[#897f72]">محصولی با این نام پیدا نشد</p>
      ) : (
        <p className="px-4 py-5 text-center text-xs text-[#a49a8a]">نام محصول موردنظر را وارد کنید</p>
      )}
    </div>
  );

  if (!compact) {
    return (
      <div ref={containerRef} className="relative w-full max-w-sm">
        <div className="flex items-center gap-2 rounded-full border border-[#e5d7b9] bg-[#fffefa] px-4 py-2.5 focus-within:border-[#c6a66b] focus-within:shadow-[0_0_0_3px_rgba(198,166,107,0.12)]">
          <span className="text-[#a18a5d]">{icon}</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            type="search"
            dir="rtl"
            placeholder="جستجوی محصول..."
            aria-label="جستجوی محصول"
            aria-autocomplete="list"
            aria-controls="product-search-results"
            className="w-full bg-transparent text-sm text-[#51483e] outline-none placeholder:text-[#a49a8a]"
          />
          {query && <button type="button" aria-label="پاک کردن جستجو" onClick={() => setQuery("")} className="text-[#998158]">×</button>}
        </div>
        {open && query.trim() && resultsContent}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-label="باز کردن جستجو"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => open ? closeSearch() : openSearch()}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e5d7b9] bg-white/80 text-[#7d6841] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#f8f3e8] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6a66b]"
      >
        {icon}
      </button>

      {open && createPortal(
        <>
          <button type="button" aria-label="بستن جستجو" onClick={closeSearch} className="fixed inset-0 z-[80] cursor-default bg-[#30291f]/25 backdrop-blur-[2px]" />
          <div role="dialog" aria-modal="true" aria-label="جستجوی محصولات" className="fixed inset-x-3 top-20 z-[81] mx-auto max-h-[calc(100dvh-6rem)] max-w-2xl animate-fade-in overflow-y-auto rounded-3xl border border-[#e8dcc4] bg-[#fffefa] p-4 shadow-[0_24px_70px_rgba(64,52,34,0.2)] sm:inset-x-6 sm:top-24 sm:max-h-[calc(100dvh-7rem)] sm:p-6">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold tracking-[2px] text-[#b2945b]">SHINEBRIDE</p>
                <h2 className="mt-1 text-lg font-bold text-[#51483e]">جستجوی محصولات</h2>
              </div>
              <button type="button" onClick={closeSearch} aria-label="بستن جستجو" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f0e6] text-xl text-[#766e63] transition hover:bg-[#eee5d3]">×</button>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-[#e5d7b9] bg-white px-4 py-3 focus-within:border-[#c6a66b] focus-within:shadow-[0_0_0_3px_rgba(198,166,107,0.12)]">
              <span className="shrink-0 text-[#a18a5d]">{icon}</span>
              <input
                ref={inputRef}
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                type="search"
                dir="rtl"
                placeholder="نام محصول را بنویسید..."
                aria-label="نام محصول را جستجو کنید"
                aria-autocomplete="list"
                aria-controls="product-search-results"
                className="min-w-0 flex-1 bg-transparent py-1 text-sm text-[#51483e] outline-none placeholder:text-[#a49a8a] sm:text-base"
              />
              {query && <button type="button" onClick={() => { setQuery(""); inputRef.current?.focus(); }} aria-label="پاک کردن متن جستجو" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f5f0e6] text-lg text-[#766e63]">×</button>}
            </div>
            {query.trim() && resultsContent}
          </div>
        </>,
        document.body
      )}
    </>
  );
}
