"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { normalizeImageSrc } from "@/lib/image";
import OptimizedImage from "@/components/OptimizedImage";
import { searchProducts } from "@/lib/products";

type Result = {
  id: string | number;
  name: string;
  category: string;
  slug: string;
  cover: string;
  price: string;
};

export default function SearchBar({ compact = false }: { compact?: boolean }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      const data = await searchProducts(query);
      setResults(data.slice(0, 6));
      setOpen(true);
      setLoading(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const go = (item: Result) => {
    setOpen(false);
    setQuery("");
    router.push(`/products/${item.category}/${item.slug}`);
  };

  const searchGlyph = (
    <svg className={`${compact ? "h-5 w-5" : "h-4 w-4"} shrink-0 text-[var(--shine-brown-dark)]`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <circle cx="11" cy="11" r="6.5" />
      <line x1="16.2" y1="16.2" x2="21" y2="21" />
    </svg>
  );

  if (compact) {
    return (
      <div ref={ref} className="relative">
        <button
          type="button"
          aria-label="جستجو"
          onClick={() => setOpen((prev) => !prev)}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--shine-gold-light)]/80 bg-[var(--shine-ivory-light)] text-[var(--shine-brown-dark)] shadow-[0_14px_30px_rgba(81,72,62,0.15)] transition hover:scale-105 hover:shadow-[0_18px_34px_rgba(81,72,62,0.20)]"
        >
          {searchGlyph}
        </button>

        {open && (
          <div className="absolute left-1/2 top-full z-50 mt-3 w-[min(90vw,360px)] -translate-x-1/2 rounded-[28px] border border-[var(--shine-gold)]/40 bg-[var(--shine-white-warm)] p-2 text-[var(--shine-brown-dark)] shadow-[0_24px_50px_rgba(81,72,62,0.14)] ring-1 ring-[var(--shine-gold)]/10">
            <div className="flex items-center gap-2 rounded-full border border-[var(--shine-gold)]/60 bg-[var(--shine-ivory-light)] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
              {loading ? (
                <svg className="h-4 w-4 shrink-0 animate-spin text-[var(--shine-brown-dark)]" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
              ) : (
                searchGlyph
              )}
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => results.length > 0 && setOpen(true)}
                placeholder="جستجوی محصول..."
                dir="rtl"
                autoFocus
                className="w-full bg-transparent text-sm font-medium text-[var(--shine-brown-dark)] placeholder:text-[var(--shine-gray-soft)]/70 outline-none"
              />
              {query && (
                <button type="button" onClick={() => { setQuery(""); setResults([]); setOpen(false); }} className="rounded-full bg-[var(--shine-gold)]/5 p-1 text-[var(--shine-gold)]/60 transition hover:bg-[var(--shine-gold)]/10 hover:text-[var(--shine-gold)]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              )}
            </div>

            {open && results.length > 0 && (
              <div className="mt-2 overflow-hidden rounded-2xl border border-[var(--shine-gold)]/30 bg-[var(--shine-white-warm)] text-[var(--shine-brown-dark)]">
                {results.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => go(item)}
                    className="flex w-full items-center gap-3 border-b border-[var(--shine-gold-light)]/80 bg-[var(--shine-white-warm)]/90 px-4 py-3 text-right text-[var(--shine-brown-dark)] transition hover:bg-[var(--shine-ivory-light)] last:border-0"
                  >
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                      <OptimizedImage
                        src={normalizeImageSrc(item.cover || "/images/logo.png")}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[var(--shine-brown-dark)]">{item.name}</p>
                      <p className="mt-0.5 text-xs font-medium text-[var(--shine-gold)]">{item.price} تومان</p>
                    </div>
                    <span className="shrink-0 text-sm text-[var(--shine-gold)]">←</span>
                  </button>
                ))}
                <div className="border-t border-[var(--shine-gold-light)]/80 bg-[var(--shine-ivory-light)] px-4 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => { router.push(`/products?q=${query}`); setOpen(false); }}
                    className="text-xs font-medium text-[var(--shine-gold)] underline-offset-2 hover:underline"
                  >
                    مشاهده همه نتایج
                  </button>
                </div>
              </div>
            )}

            {open && results.length === 0 && query.trim() && !loading && (
              <div className="mt-2 rounded-2xl bg-[var(--shine-white-warm)] px-4 py-5 text-center text-sm font-medium text-[var(--shine-gray-soft)]">
                محصولی یافت نشد
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative w-full max-w-xs text-[var(--shine-brown-dark)]" style={{ position: "relative" }}>
      <div className="flex items-center gap-2 rounded-full border border-[var(--shine-gold)]/60 bg-[var(--shine-ivory-light)] px-4 py-2.5 shadow-[0_12px_28px_rgba(81,72,62,0.10),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-sm transition focus-within:border-[var(--shine-gold)]/70 focus-within:bg-[var(--shine-white-warm)] focus-within:shadow-[0_16px_34px_rgba(81,72,62,0.14),inset_0_1px_0_rgba(255,255,255,0.9)]">
        {loading ? (
          <svg className="h-4 w-4 shrink-0 animate-spin text-[var(--shine-brown-dark)]" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
          </svg>
        ) : (
          <svg className="h-4 w-4 shrink-0 text-[var(--shine-gold)]/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
        )}
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="جستجوی محصول..."
          dir="rtl"
          className="w-full bg-transparent text-sm font-medium text-[var(--shine-brown-dark)] placeholder:text-[var(--shine-gray-soft)]/70 outline-none"
        />
        {query && (
          <button type="button" onClick={() => { setQuery(""); setResults([]); setOpen(false); }} className="shrink-0 rounded-full bg-[var(--shine-gold)]/5 p-1 text-[var(--shine-gold)]/60 transition hover:bg-[var(--shine-gold)]/10 hover:text-[var(--shine-gold)]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-visible rounded-2xl border border-[var(--shine-gold)]/40 bg-[var(--shine-white-warm)] text-[var(--shine-brown-dark)] shadow-[0_24px_50px_rgba(81,72,62,0.14)] ring-1 ring-[var(--shine-gold)]/10">
          {results.length > 0 ? (
            <>
              {results.map((item) => (
                <button
                  key={item.id}
                  onClick={() => go(item)}
                  className="flex w-full items-center gap-3 border-b border-[var(--shine-gold-light)]/80 bg-[var(--shine-white-warm)]/90 px-4 py-3 text-right text-[var(--shine-brown-dark)] transition hover:bg-[var(--shine-ivory-light)] last:border-0"
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                    <OptimizedImage
                      src={normalizeImageSrc(item.cover || "/images/logo.png")}
                      alt={item.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[var(--shine-brown-dark)]">{item.name}</p>
                    <p className="mt-0.5 text-xs font-medium text-[var(--shine-gold)]">{item.price} تومان</p>
                  </div>
                  <span className="shrink-0 text-sm text-[var(--shine-gold)]">←</span>
                </button>
              ))}
              <div className="border-t border-[var(--shine-gold-light)]/80 bg-[var(--shine-ivory-light)] px-4 py-2 text-center">
                <button
                  type="button"
                  onClick={() => { router.push(`/products?q=${query}`); setOpen(false); }}
                  className="text-xs font-medium text-[var(--shine-gold)] underline-offset-2 hover:underline"
                >
                  مشاهده همه نتایج
                </button>
              </div>
            </>
          ) : (
            <div className="px-4 py-6 text-center text-sm font-medium text-[var(--shine-gray-soft)] bg-[var(--shine-white-warm)]">
              محصولی یافت نشد
            </div>
          )}
        </div>
      )}
    </div>
  );
}
