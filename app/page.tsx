import Link from "next/link";
import OptimizedImage from "@/components/OptimizedImage";
import SearchBar from "@/components/SearchBar";
import FeaturedProducts from "@/components/products/FeaturedProducts";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Home() {
  return (
    <main className="shine-shell min-h-screen relative overflow-hidden bg-[var(--shine-ivory)]">
      <section className="relative overflow-hidden py-4 sm:py-6 md:py-10">
        <div className="pointer-events-none absolute -top-24 -right-16 h-[440px] w-[440px] rounded-full bg-[var(--shine-gold)]/8 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-12 h-[360px] w-[360px] rounded-full bg-[var(--shine-gold-light)]/10 blur-3xl" />
        <div className="pointer-events-none absolute left-1/2 top-12 h-56 w-56 -translate-x-1/2 rounded-full bg-[var(--shine-ivory-light)]/50 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-5xl px-4 pb-14 pt-10 text-center sm:px-6 md:pb-24 md:pt-20">
          <div className="group relative inline-block animate-fade-in">
            <div className="absolute -inset-8 rounded-full bg-[var(--shine-gold)]/10 blur-2xl animate-shine-pulse" />
            
            <div className="relative rounded-full p-[2px] bg-gradient-to-tr from-[var(--shine-gold-light)] to-[var(--shine-gold)] shadow-[0_20px_50px_rgba(198,166,107,0.25)] transition-transform duration-500 group-hover:scale-105">
              <div className="relative overflow-hidden rounded-full bg-[var(--shine-white-warm)] p-2">
                <OptimizedImage
                  src="/images/logo.png"
                  alt="ShineBride"
                  width={110}
                  height={110}
                  className="relative mx-auto rounded-full object-cover md:h-[140px] md:w-[140px] transition-transform duration-700 group-hover:rotate-3"
                />
              </div>
            </div>
          </div>

          <div className="mt-8 sm:mt-10 md:mt-14">
            <h1 className="text-4xl tracking-[8px] text-[var(--shine-brown-dark)] sm:text-5xl sm:tracking-[10px] md:text-8xl md:tracking-[24px] font-light">
              SHINE
            </h1>
            <h2 className="-mt-2 text-4xl tracking-[8px] text-[var(--shine-gold)] sm:text-5xl sm:tracking-[10px] md:text-8xl md:tracking-[24px] font-light">
              BRIDE
            </h2>
          </div>

          <div className="mt-8 flex items-center justify-center gap-4 md:mt-10">
            <div className="h-px w-16 bg-gradient-to-r from-transparent to-[var(--shine-gold)] md:w-24" />
            <span className="text-lg text-[var(--shine-gold)]">✦</span>
            <div className="h-px w-16 bg-gradient-to-l from-transparent to-[var(--shine-gold)] md:w-24" />
          </div>

          <p className="mt-6 text-xs uppercase tracking-[4px] text-[var(--shine-gray-soft)] md:text-sm md:tracking-[6px]">
            ShineBride &nbsp;•&nbsp; اکسسوری لوکس عروس
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 md:mt-12">
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <SearchBar compact />
              <span className="text-xs font-medium text-[var(--shine-gray-soft)] sm:text-sm">جستجوی سریع محصولات</span>
            </div>
            <div className="flex w-full max-w-md flex-col justify-center gap-3 sm:max-w-none sm:flex-row">
              <Link
                href="/products"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--shine-gold)] px-8 py-4 text-sm text-[var(--shine-white-warm)] shadow-[0_12px_28px_rgba(198,166,107,0.25)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_32px_rgba(198,166,107,0.35)] hover:bg-[var(--shine-gold-light)]"
              >
                مشاهده محصولات
                <span>←</span>
              </Link>
              <a
                href="#contact"
                className="inline-flex items-center justify-center rounded-full border border-[var(--shine-gold)]/40 bg-[var(--shine-ivory-light)] px-8 py-4 text-sm text-[var(--shine-brown-dark)] backdrop-blur-sm transition hover:bg-[var(--shine-gold)]/10"
              >
                تماس با ما
              </a>
            </div>
          </div>

          <div className="mx-auto mt-12 grid max-w-lg grid-cols-3 gap-2 sm:gap-3 md:mt-20 md:gap-8">
            {[
              { num: "+۱۰۰۰", label: "مشتری راضی" },
              { num: "+۵۰", label: "مدل اختصاصی" },
              { num: "+۶", label: "سال تجربه" },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-[var(--shine-gold)]/15 bg-[var(--shine-white-warm)] p-4 shadow-[0_8px_24px_rgba(198,166,107,0.08)]">
                <p className="text-2xl font-bold text-[var(--shine-brown-dark)] md:text-3xl">{s.num}</p>
                <p className="mt-1 text-[10px] text-[var(--shine-gray-soft)] md:text-xs">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="w-full overflow-hidden leading-none">
        <svg viewBox="0 0 1440 40" className="w-full fill-[var(--shine-ivory-light)]">
          <path d="M0,20 C360,40 1080,0 1440,20 L1440,40 L0,40 Z" />
        </svg>
      </div>

      <FeaturedProducts />
    </main>
  );
}
