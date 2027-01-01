"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { calculatePriceTotal, formatProductPrice, formatTomanAmount } from "@/lib/price";

type OrderItem = {
  id?: string | number;
  name?: string;
  quantity?: number;
  price?: number;
  total?: number;
};

type OrderFilter = "all" | "pending" | "approved" | "rejected";

type Order = {
  id: string | number;
  created_at?: string;
  status?: string;
  customer_name?: string;
  phone?: string;
  province?: string;
  city?: string;
  address?: string;
  postal_code?: string;
  items?: OrderItem[];
  receipt_path?: string;
};

export default function AdminOrdersPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState<OrderFilter>("all");

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session);
        setLoading(false);
      }
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) setSession(nextSession);
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function handleLogin() {
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) setMessage("ایمیل یا رمز عبور اشتباه است.");
  }

  const loadOrders = useCallback(async () => {
    setMessage("");
    const accessToken = session?.access_token;
    if (!accessToken) {
      setMessage("نشست ادمین منقضی شده است؛ دوباره وارد شوید.");
      setOrders([]);
      return;
    }

    try {
      const response = await fetch("/api/orders", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "دریافت سفارش‌ها ناموفق بود.");
      setOrders((result.orders || []) as Order[]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "دریافت سفارش‌ها ناموفق بود.");
      setOrders([]);
    }
  }, [session?.access_token]);

  useEffect(() => {
    if (session) void loadOrders();
  }, [session, loadOrders]);

  async function openReceipt(receiptPath?: string) {
    if (!receiptPath) {
      setMessage("مسیر رسید برای این سفارش ثبت نشده است.");
      return;
    }

    const accessToken = session?.access_token;
    if (!accessToken) {
      setMessage("نشست ادمین منقضی شده است؛ دوباره وارد شوید.");
      return;
    }

    const receiptWindow = window.open("about:blank", "_blank");
    if (receiptWindow) receiptWindow.opener = null;

    try {
      const response = await fetch("/api/orders/receipt", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ receiptPath }),
      });
      const result = await response.json();
      if (!response.ok || !result.success || !result.signedUrl) throw new Error(result.error || "ساخت لینک امن رسید ناموفق بود.");
      if (receiptWindow) receiptWindow.location.href = result.signedUrl;
      else window.location.href = result.signedUrl;
    } catch (error) {
      receiptWindow?.close();
      setMessage(error instanceof Error ? error.message : "دریافت لینک امن رسید ناموفق بود.");
    }
  }

  async function updateStatus(id: string | number, status: OrderFilter) {
    if (status === "all") return;
    const accessToken = session?.access_token;
    if (!accessToken) {
      setMessage("نشست ادمین منقضی شده است؛ دوباره وارد شوید.");
      return;
    }

    try {
      const response = await fetch("/api/orders", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "تغییر وضعیت سفارش ناموفق بود.");
      setMessage(status === "approved" ? "سفارش تأیید شد." : status === "rejected" ? "سفارش رد شد." : "سفارش به حالت در انتظار بررسی بازگشت.");
      await loadOrders();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تغییر وضعیت سفارش ناموفق بود.");
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setOrders([]);
  }

  function formatDate(value?: string) {
    if (!value) return "نامشخص";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }

  const visibleOrders = orders.filter((order) => filter === "all" || (order.status || "pending") === filter);

  if (loading) {
    return <main dir="rtl" className="min-h-screen bg-[var(--shine-ivory)] p-8 text-center">در حال بررسی ورود...</main>;
  }

  if (!session) {
    return (
      <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(198,166,107,0.16),_transparent_35%),linear-gradient(145deg,#faf8f2_0%,#efe5cf_100%)] p-6">
        <div className="w-full max-w-md rounded-3xl bg-white/90 p-8 shadow-[0_18px_40px_rgba(36,8,17,0.2)]">
          <h1 className="text-center text-3xl font-bold">ورود ادمین</h1>
          {message && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{message}</p>}
          <div className="mt-7 space-y-4">
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ایمیل ادمین" autoComplete="email" className="w-full rounded-xl border p-4 outline-none" />
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="رمز عبور" autoComplete="current-password" className="w-full rounded-xl border p-4 outline-none" />
            <button type="button" onClick={handleLogin} className="w-full rounded-xl bg-[var(--shine-gold)] py-4 font-bold text-white">ورود</button>
            <Link href="/admin" className="block text-center text-sm text-[var(--shine-brown-dark)]">بازگشت به مدیریت محصولات</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[var(--shine-ivory)] p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#eee6d8] bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-bold tracking-[3px] text-[var(--shine-gold)]">SHINEBRIDE · مدیریت فروشگاه</p>
            <h1 className="mt-2 text-2xl font-bold md:text-3xl">سفارش‌ها و رسیدهای پرداخت</h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/admin" className="rounded-xl border border-[var(--shine-gold)] px-5 py-3 text-sm font-bold">داشبورد مدیریت</Link>
            <button type="button" onClick={loadOrders} className="rounded-xl border border-[var(--shine-gold)] px-5 py-3 text-sm font-bold">بروزرسانی</button>
            <button type="button" onClick={logout} className="rounded-xl bg-[#51483e] px-5 py-3 text-sm font-bold text-white">خروج</button>
          </div>
        </header>

        {message && <p className="mb-5 rounded-2xl border border-[var(--shine-gold)]/20 bg-white p-4 text-sm">{message}</p>}

        <section className="mb-5 flex flex-wrap gap-2 rounded-2xl border border-[#eee6d8] bg-white p-3">
          {(["all", "pending", "approved", "rejected"] as OrderFilter[]).map((value) => {
            const labels: Record<OrderFilter, string> = { all: "همه سفارش‌ها", pending: "در انتظار بررسی", approved: "تأییدشده", rejected: "ردشده" };
            const count = orders.filter((order) => value === "all" ? true : (order.status || "pending") === value).length;
            return <button key={value} onClick={() => setFilter(value)} className={`rounded-xl px-4 py-2 text-sm font-bold ${filter === value ? "bg-[#f4eddf] text-[#8a6d36]" : "text-[#81786c] hover:bg-[#faf8f3]"}`}>{labels[value]} <span className="mr-1 text-xs">{count.toLocaleString("fa-IR")}</span></button>;
          })}
        </section>

        {visibleOrders.length === 0 ? (
          <section className="rounded-3xl border border-dashed border-[var(--shine-gold)]/30 bg-white p-10 text-center text-gray-500">
            {orders.length === 0 ? "سفارشی برای نمایش وجود ندارد." : "سفارشی در این وضعیت پیدا نشد."}
          </section>
        ) : (
          <section className="space-y-5">
            {visibleOrders.map((order) => {
              const status = order.status || "pending";
              const statusLabel = status === "approved" ? "تأیید شده" : status === "rejected" ? "رد شده" : "در انتظار بررسی";
              const orderTotal = calculatePriceTotal((order.items || []).map((item) => ({
                price: typeof item.total === "number"
                  ? item.total
                  : typeof item.price === "number"
                    ? item.price * (item.quantity || 1)
                    : null,
                quantity: 1,
              })));

              return (
                <article key={String(order.id)} className="rounded-3xl border border-[var(--shine-gold)]/15 bg-white p-5 shadow-sm md:p-6">
                  <div className="flex flex-col gap-3 border-b border-[var(--shine-gold)]/10 pb-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-xs text-gray-500">شماره سفارش</p>
                      <p className="mt-1 font-mono font-bold">{String(order.id)}</p>
                    </div>
                    <span className="rounded-full border px-4 py-2 text-xs font-bold">{statusLabel}</span>
                  </div>

                  <div className="grid gap-5 py-5 md:grid-cols-2">
                    <div className="space-y-2 text-sm">
                      <p><span className="text-gray-500">مشتری:</span> <b>{order.customer_name || "ثبت نشده"}</b></p>
                      <p><span className="text-gray-500">موبایل:</span> <bdi dir="ltr">{order.phone || "ثبت نشده"}</bdi></p>
                      <p><span className="text-gray-500">آدرس:</span> {order.province || ""}، {order.city || ""}، {order.address || ""}</p>
                      <p><span className="text-gray-500">کد پستی:</span> <bdi dir="ltr">{order.postal_code || "ثبت نشده"}</bdi></p>
                      <p><span className="text-gray-500">زمان ثبت:</span> {formatDate(order.created_at)}</p>
                    </div>

                    <div>
                      <p className="mb-2 text-sm text-gray-500">محصولات</p>
                      <div className="space-y-2">
                        {(order.items || []).map((item, index) => (
                          <div key={`${item.id || index}`} className="flex justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2 text-sm">
                            <span>{item.name || "محصول"} × {item.quantity || 1}</span>
                            {typeof item.total === "number" && <b>{formatProductPrice(item.total)} تومان</b>}
                          </div>
                        ))}
                        {(!order.items || order.items.length === 0) && <p className="text-sm text-gray-400">اطلاعات محصول ثبت نشده است.</p>}
                      </div>
                      <div className="mt-4 flex items-center justify-between rounded-xl bg-[#f8f5ed] p-3 text-sm">
                        <span className="font-bold text-[#746e63]">مبلغ سفارش</span>
                        <bdi className="font-black text-[#9b793e]">{orderTotal === null ? "مبلغ نامعتبر" : `${formatTomanAmount(orderTotal)} تومان`}</bdi>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-[var(--shine-gold)]/10 pt-4 md:flex-row md:items-center">
                    <button type="button" onClick={() => openReceipt(order.receipt_path)} className="rounded-xl border border-[var(--shine-gold)] px-5 py-3 text-sm font-bold">مشاهده رسید امن</button>
                    <label className="flex items-center gap-2 rounded-xl bg-[#faf8f3] px-4 py-2 text-sm font-bold">
                      تغییر وضعیت
                      <select value={status} onChange={(event) => updateStatus(order.id, event.target.value as OrderFilter)} className="rounded-lg border border-[#e7ddc9] bg-white px-3 py-2">
                        <option value="pending">در انتظار بررسی</option>
                        <option value="approved">تأیید شده</option>
                        <option value="rejected">رد شده</option>
                      </select>
                    </label>
                    {status === "pending" && (
                      <>
                        <button type="button" onClick={() => updateStatus(order.id, "approved")} className="rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white">تأیید پرداخت</button>
                        <button type="button" onClick={() => updateStatus(order.id, "rejected")} className="rounded-xl bg-red-700 px-5 py-3 text-sm font-bold text-white">رد پرداخت</button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
