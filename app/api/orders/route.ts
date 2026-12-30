import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function parsePrice(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return 0;
  const parsed = Number(value.replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON;

  if (!url || !anonKey) {
    return NextResponse.json(
      { error: "تنظیمات اتصال Supabase کامل نشده است." },
      { status: 500 }
    );
  }

  try {
    const form = await request.formData();
    const customerName = String(form.get("customerName") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const province = String(form.get("province") || "").trim();
    const city = String(form.get("city") || "").trim();
    const address = String(form.get("address") || "").trim();
    const postalCode = String(form.get("postalCode") || "").replace(/\D/g, "");
    const receipt = form.get("receipt");
    const rawItems = String(form.get("items") || "[]");

    if (!customerName || !phone || !province || !city || !address || !postalCode) {
      return NextResponse.json(
        { error: "لطفاً تمام اطلاعات ارسال را کامل کنید." },
        { status: 400 }
      );
    }

    if (!/^09[0-9]{9}$/.test(phone)) {
      return NextResponse.json(
        { error: "شماره موبایل معتبر وارد کنید." },
        { status: 400 }
      );
    }

    if (!/^\d{10}$/.test(postalCode)) {
      return NextResponse.json(
        { error: "کد پستی باید ۱۰ رقم باشد." },
        { status: 400 }
      );
    }

    let cartItems: Array<{ id: string | number; quantity: number }>;
    try {
      cartItems = JSON.parse(rawItems);
    } catch {
      return NextResponse.json({ error: "اطلاعات سبد خرید نامعتبر است." }, { status: 400 });
    }

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return NextResponse.json({ error: "سبد خرید خالی است." }, { status: 400 });
    }

    const normalizedItems = cartItems
      .map((item) => ({
        id: item.id,
        quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
      }))
      .filter((item) => item.quantity > 0);

    if (!(receipt instanceof File)) {
      return NextResponse.json(
        { error: "تصویر رسید پرداخت الزامی است." },
        { status: 400 }
      );
    }

    if (!allowedTypes[receipt.type]) {
      return NextResponse.json(
        { error: "فقط فرمت‌های JPG، PNG یا WEBP پذیرفته می‌شود." },
        { status: 400 }
      );
    }

    if (receipt.size < 1 || receipt.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "حجم تصویر رسید باید کمتر از ۵ مگابایت باشد." },
        { status: 400 }
      );
    }

    const supabase = createClient(url, anonKey);
    const ids = normalizedItems.map((item) => item.id);

    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id,name,price,category,slug,cover")
      .in("id", ids);

    if (productsError) {
      console.error("Supabase product validation failed:", productsError);
      return NextResponse.json(
        { error: "قیمت محصولات قابل بررسی نیست." },
        { status: 503 }
      );
    }

    const productMap = new Map(
      (products || []).map((product) => [String(product.id), product])
    );

    let totalPrice = 0;
    const validatedItems = normalizedItems.map((item) => {
      const product = productMap.get(String(item.id));
      if (!product) throw new Error("محصولی در سبد خرید پیدا نشد.");

      const unitPrice = parsePrice(product.price);
      if (!unitPrice || unitPrice < 0) throw new Error("قیمت محصول معتبر نیست.");

      totalPrice += unitPrice * item.quantity;
      return {
        id: product.id,
        name: product.name,
        price: unitPrice,
        quantity: item.quantity,
        total: unitPrice * item.quantity,
        category: product.category,
        slug: product.slug,
        cover: product.cover,
      };
    });

    const extension = allowedTypes[receipt.type];
    const receiptPath = `receipts/${randomUUID()}.${extension}`;
    const receiptBuffer = Buffer.from(await receipt.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from("payment-receipts")
      .upload(receiptPath, receiptBuffer, {
        contentType: receipt.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Receipt upload failed:", uploadError);
      return NextResponse.json(
        { error: "بارگذاری رسید ناموفق بود. دسترسی Storage را بررسی کنید." },
        { status: 503 }
      );
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        customer_name: customerName,
        phone,
        province,
        city,
        address,
        postal_code: postalCode,
        items: validatedItems,
        receipt_path: receiptPath,
        status: "pending",
      })
      .select("id,created_at,status")
      .single();

    if (orderError) {
      console.error("Order insert failed:", orderError);
      await supabase.storage.from("payment-receipts").remove([receiptPath]);
      return NextResponse.json(
        { error: "ثبت سفارش ناموفق بود. ساختار جدول یا دسترسی RLS را بررسی کنید." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        orderId: order.id,
        status: order.status,
        totalPrice,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Checkout validation failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "خطای نامشخص در ثبت سفارش." },
      { status: 400 }
    );
  }
}
