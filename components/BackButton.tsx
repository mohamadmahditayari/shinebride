"use client";

import { useRouter } from "next/navigation";

export default function BackButton() {
  const router = useRouter();

  return (
    <button
      onClick={() => router.back()}
      className="group fixed left-4 top-20 z-50 flex items-center gap-2 rounded-full border border-[var(--shine-gold)]/30 bg-[var(--shine-ivory-light)]/90 px-4 py-2.5 shadow-lg shadow-black/10 backdrop-blur transition-all duration-300 hover:border-[var(--shine-gold)] hover:bg-[var(--shine-gold)]"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="text-[var(--shine-brown-dark)] transition-all duration-300 group-hover:translate-x-[-3px] group-hover:text-[var(--shine-white-warm)]"
      >
        <polyline points="15 18 9 12 15 6" />
      </svg>
      <span className="text-sm text-[var(--shine-brown-dark)] transition-all duration-300 group-hover:text-[var(--shine-white-warm)]">
        بازگشت
      </span>
    </button>
  );
}
