"use client";

import Link from "next/link";
import OptimizedImage from "@/components/OptimizedImage";
import { useRef } from "react";
import { normalizeImageSrc } from "@/lib/image";
import { formatProductPrice } from "@/lib/price";

type Product = {
  id: string | number;
  name: string;
  price: string;
  cover: string;
  slug: string;
  category: string;
};

type Props = {
  title: string;
  products: Product[];
  categorySlug: string;
};

export default function ProductSlider({ title, products, categorySlug }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: dir === "left" ? -300 : 300, behavior: "smooth" });
  };

  return (
    <div className="py-8">
      <div className="mb-5 flex items-center justify-between px-4 md:px-8">
        <div className="flex items-center gap-3">
          <div className="h-6 w-1 rounded-full bg-[var(--shine-gold)]" />
          <h2 className="text-xl font-black text-[var(--shine-brown-dark)] md:text-2xl">{title}</h2>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => scroll("right")}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--shine-gold)]/30 text-[var(--shine-brown-dark)] transition hover:bg-[var(--shine-gold)]/10"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
          <button
            onClick={() => scroll("left")}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--shine-gold)]/30 text-[var(--shine-brown-dark)] transition hover:bg-[var(--shine-gold)]/10"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <Link href={`/products/${categorySlug}`} className="text-sm text-[var(--shine-gold)] hover:underline">
            مشاهده همه ←
          </Link>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto px-4 pb-4 md:px-8"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {products.map((item) => (
          <Link
            key={item.id}
            href={`/products/${item.category}/${item.slug}`}
            className="group shrink-0 w-44 overflow-hidden rounded-2xl bg-[var(--shine-ivory-light)]/90 shadow-[0_8px_24px_rgba(81,72,62,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl md:w-56"
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden">
              <OptimizedImage
                src={normalizeImageSrc(item.cover || "/images/logo.png")}
                alt={item.name}
                fill
                className="object-cover transition duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            </div>
            <div className="p-3">
              <h3 className="truncate text-sm font-extrabold text-[var(--shine-brown-dark)] transition group-hover:text-[var(--shine-gold)]">{item.name}</h3>
              <p className="mt-1 text-xs font-bold text-[var(--shine-gold)]">{formatProductPrice(item.price)} تومان</p>
            </div>
          </Link>
        ))}

        <Link
          href={`/products/${categorySlug}`}
          className="flex w-44 shrink-0 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[var(--shine-gold)]/30 p-6 text-center text-[var(--shine-brown-dark)] transition hover:bg-[var(--shine-gold)]/5 md:w-56"
        >
          <span className="text-3xl">✦</span>
          <span className="text-sm">مشاهده همه محصولات</span>
        </Link>
      </div>
    </div>
  );
}
