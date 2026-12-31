"use client";

import Link from "next/link";
import {
  Boxes,
  LayoutDashboard,
  LogOut,
  PackagePlus,
  PencilRuler,
  ShoppingBag,
  Tags,
} from "lucide-react";

export type AdminSection = "dashboard" | "categories" | "new-product" | "products";

type Props = {
  activeSection: AdminSection;
  selectedCategory: string;
  categories: Array<{ id: string | number; name: string; slug: string }>;
  onNavigate: (section: AdminSection, category?: string) => void;
  onLogout: () => void;
};

const baseLink = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right text-sm font-medium transition";

export default function AdminSidebar({ activeSection, selectedCategory, categories, onNavigate, onLogout }: Props) {
  return (
    <aside className="w-full shrink-0 border-b border-[#eee6d8] bg-white lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:border-b-0 lg:border-l">
      <div className="flex h-full flex-col p-4 lg:p-5">
        <Link href="/admin" onClick={() => onNavigate("dashboard")} className="mb-5 flex items-center gap-3 px-2 py-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f5efe3] text-xl text-[#ad8b4b]">✦</span>
          <span>
            <span className="block text-sm font-black tracking-[2px] text-[#51483e]">SHINEBRIDE</span>
            <span className="mt-1 block text-xs text-[#968c7e]">مدیریت فروشگاه</span>
          </span>
        </Link>

        <nav className="flex gap-2 overflow-x-auto lg:block lg:space-y-1 lg:overflow-visible">
          <button onClick={() => onNavigate("dashboard")} className={`${baseLink} ${activeSection === "dashboard" ? "bg-[#f7f2e8] text-[#8a6d36]" : "text-[#766e63] hover:bg-[#faf8f3]"}`}>
            <LayoutDashboard size={18} /> داشبورد
          </button>
          <button onClick={() => onNavigate("categories")} className={`${baseLink} ${activeSection === "categories" ? "bg-[#f7f2e8] text-[#8a6d36]" : "text-[#766e63] hover:bg-[#faf8f3]"}`}>
            <Tags size={18} /> دسته‌بندی‌ها
          </button>

          <div className="hidden pt-2 lg:block">
            <p className="px-3 pb-2 text-[11px] font-bold text-[#a49b8e]">دسته‌های محصولات</p>
            {categories.map((category) => (
              <button key={category.id} onClick={() => onNavigate("products", category.slug)} className={`${baseLink} pr-10 text-xs ${activeSection === "products" && selectedCategory === category.slug ? "bg-[#fbf8f1] text-[#8a6d36]" : "text-[#766e63] hover:bg-[#faf8f3]"}`}>
                <Boxes size={15} /> <span className="truncate">{category.name}</span>
              </button>
            ))}
          </div>

          <button onClick={() => onNavigate("new-product")} className={`${baseLink} ${activeSection === "new-product" ? "bg-[#f7f2e8] text-[#8a6d36]" : "text-[#766e63] hover:bg-[#faf8f3]"}`}>
            <PackagePlus size={18} /> افزودن محصول
          </button>
          <button onClick={() => onNavigate("products")} className={`${baseLink} ${activeSection === "products" && !selectedCategory ? "bg-[#f7f2e8] text-[#8a6d36]" : "text-[#766e63] hover:bg-[#faf8f3]"}`}>
            <PencilRuler size={18} /> مدیریت و ویرایش
          </button>
          <Link href="/admin/orders" className={`${baseLink} text-[#766e63] hover:bg-[#faf8f3]`}>
            <ShoppingBag size={18} /> سفارش‌ها
          </Link>
        </nav>

        <div className="mt-auto hidden border-t border-[#eee6d8] pt-4 lg:block">
          <button onClick={onLogout} className={`${baseLink} text-[#887d70] hover:bg-red-50 hover:text-red-700`}>
            <LogOut size={18} /> خروج از پنل
          </button>
        </div>
        <button onClick={onLogout} className="mt-2 flex shrink-0 items-center gap-2 rounded-xl bg-[#f7f4ee] px-3 py-2 text-xs font-bold text-[#766e63] lg:hidden">
          <LogOut size={15} /> خروج
        </button>
      </div>
    </aside>
  );
}
