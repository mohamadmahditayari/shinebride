import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-[var(--shine-ivory)] text-[var(--shine-brown-dark)] border-t border-[var(--shine-gold)]/10">
      <div className="w-full overflow-hidden leading-none">
        <svg viewBox="0 0 1440 50" className="w-full" style={{ fill: "var(--shine-ivory-light)" }}>
          <path d="M0,30 C480,60 960,0 1440,30 L1440,0 L0,0 Z" />
        </svg>
      </div>

      <div className="mx-auto grid max-w-7xl gap-12 px-6 pb-14 pt-4 md:grid-cols-3 md:px-8">
        <div id="about">
          <div className="flex items-center gap-2" dir="ltr">
            <span className="text-2xl tracking-[6px] text-[var(--shine-brown-dark)]">SHINE</span>
            <span className="text-2xl tracking-[6px] text-[var(--shine-gold)]">BRIDE</span>
          </div>
          <p className="mt-4 text-sm leading-8 text-[var(--shine-gray-soft)]" id="about-text">
            با عشق و هنر، زیباترین لحظات زندگیتان را ماندگار می‌کنیم.
            اکسسوری لوکس عروس، طراحی اختصاصی و کیفیت بینظیر.
          </p>
          <div className="mt-6 flex gap-4">
            <a
              href="https://instagram.com/shine._bride"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full border border-[var(--shine-gold)]/30 px-4 py-2 text-xs text-[var(--shine-gold)] transition hover:bg-[var(--shine-gold)]/10"
            >
              اینستاگرام
            </a>
            <a
              href="tel:09011322245"
              className="flex items-center gap-2 rounded-full border border-[var(--shine-gold)]/20 px-4 py-2 text-xs text-[var(--shine-brown-dark)] transition hover:border-[var(--shine-gold)]/30 hover:text-[var(--shine-gold)]"
            >
              تماس مستقیم
            </a>
          </div>
        </div>

        <div>
          <h3 className="mb-6 text-sm uppercase tracking-[3px] text-[var(--shine-gold)]">دسترسی سریع</h3>
          <div className="flex flex-col gap-3 text-sm">
            {[
              { label: "خانه", href: "/" },
              { label: "محصولات", href: "/products" },
              { label: "سبد خرید", href: "/cart" },
              { label: "درباره ما", href: "#about" },
              { label: "تماس با ما", href: "#contact" },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="flex items-center gap-2 text-[var(--shine-gray-soft)] transition hover:text-[var(--shine-gold)]">
                <span className="text-[var(--shine-gold)]/70">✦</span> {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div id="contact">
          <h3 className="mb-6 text-sm uppercase tracking-[3px] text-[var(--shine-gold)]">ارتباط با ما</h3>
          <div className="space-y-4 text-sm text-[var(--shine-gray-soft)]">
            <div className="flex items-center gap-3">
              <span className="text-[var(--shine-gold)]">📞</span>
              <a href="tel:09011322245" className="transition hover:text-[var(--shine-gold)]">۰۹۰۱۱۳۲۲۲۴۵</a>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[var(--shine-gold)]">📷</span>
              <a href="https://instagram.com/shine._bride" target="_blank" rel="noopener noreferrer" className="transition hover:text-[var(--shine-gold)]">@shine._bride</a>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[var(--shine-gold)]">📍</span>
              <span>تهران، ایران</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[var(--shine-gold)]">📦</span>
              <span>ارسال به سراسر ایران</span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--shine-gold)]/10 py-5 text-center text-xs text-[var(--shine-gray-soft)]/70">
        © ۱۴۰۴ ShineBride &nbsp;|&nbsp; تمامی حقوق محفوظ است &nbsp;✦
      </div>
    </footer>
  );
}
