import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { authorizeAdmin, createSupabaseServiceClient, getSupabaseServerEnvironment } from "@/lib/supabaseServer";
import { parseProductPriceValue } from "@/lib/price";

export const runtime = "nodejs";

const RECEIPT_BUCKET = "payment-receipts";
const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type CartRequestItem = { id?: string | number; slug?: string; quantity: number };
type OrderStatus = "pending" | "approved" | "rejected";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function jsonError(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

function normalizeDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 1632));
}

async function hasValidImageSignature(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (file.type === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (file.type === "image/webp") {
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

function getSupabaseConfigurationError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || "");
  if (message.includes("SUPABASE_SERVICE_ROLE_KEY") || message.includes("SUPABASE_URL")) return message;
  return "اتصال امن به Supabase برقرار نشد. پیکربندی سرور را بررسی کنید.";
}

export async function GET(request: NextRequest) {
  if (!await authorizeAdmin(request)) return jsonError("دسترسی ادمین تأیید نشد. دوباره وارد پنل شوید یا ADMIN_EMAILS را بررسی کنید.", 401);

  try {
    const supabase = await createSupabaseServiceClient();
    const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (error) {
      console.error("Admin order list failed:", error);
      return jsonError(`دریافت سفارش‌ها ناموفق بود: ${error.message}`, 503);
    }
    return NextResponse.json(
      { success: true, orders: data || [] },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("Admin order list configuration failed:", error);
    return jsonError(getSupabaseConfigurationError(error), 500);
  }
}

export async function PATCH(request: NextRequest) {
  if (!await authorizeAdmin(request)) return jsonError("دسترسی ادمین تأیید نشد. دوباره وارد پنل شوید یا ADMIN_EMAILS را بررسی کنید.", 401);

  let payload: { id?: string | number; status?: OrderStatus };
  try {
    payload = await request.json();
  } catch {
    return jsonError("درخواست تغییر وضعیت نامعتبر است.", 400);
  }

  if ((typeof payload.id !== "string" && typeof payload.id !== "number") || !["pending", "approved", "rejected"].includes(String(payload.status))) {
    return jsonError("شناسه یا وضعیت سفارش معتبر نیست.", 400);
  }

  try {
    const supabase = await createSupabaseServiceClient();
    const { data, error } = await supabase.from("orders").update({ status: payload.status }).eq("id", payload.id).select("id,status").single();
    if (error) {
      console.error("Order status update failed:", error);
      return jsonError(`تغییر وضعیت سفارش ناموفق بود: ${error.message}`, 503);
    }
    return NextResponse.json({ success: true, order: data });
  } catch (error) {
    console.error("Order status configuration failed:", error);
    return jsonError(getSupabaseConfigurationError(error), 500);
  }
}

export async function POST(request: NextRequest) {
  let receiptPath: string | null = null;
  let supabase: Awaited<ReturnType<typeof createSupabaseServiceClient>> | null = null;

  try {
    const { url, serviceRoleKey } = await getSupabaseServerEnvironment();
    if (!url || !serviceRoleKey) {
      return jsonError("اتصال امن به Supabase پیکربندی نشده است. متغیرهای SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY را در Cloudflare تنظیم کنید.", 500);
    }

    const form = await request.formData();
    const customerName = String(form.get("customerName") || "").trim();
    const phone = normalizeDigits(String(form.get("phone") || "").trim());
    const province = String(form.get("province") || "").trim();
    const city = String(form.get("city") || "").trim();
    const address = String(form.get("address") || "").trim();
    const postalCode = normalizeDigits(String(form.get("postalCode") || "")).replace(/\D/g, "");
    const receipt = form.get("receipt");

    if (!customerName || !phone || !province || !city || !address || !postalCode) {
      return jsonError("لطفاً نام، تلفن، استان، شهر، آدرس و کد پستی را کامل کنید.", 400);
    }
    if (customerName.length > 160 || address.length > 2000 || province.length > 100 || city.length > 100) {
      return jsonError("طول یکی از اطلاعات واردشده بیش از حد مجاز است.", 400);
    }
    if (!/^09[0-9]{9}$/.test(phone)) return jsonError("شماره موبایل معتبر وارد کنید (۱۱ رقم و با ۰۹).", 400);
    if (!/^\d{10}$/.test(postalCode)) return jsonError("کد پستی باید ۱۰ رقم باشد.", 400);

    let cartItems: CartRequestItem[];
    try {
      const parsed: unknown = JSON.parse(String(form.get("items") || "[]"));
      if (!Array.isArray(parsed)) throw new Error("not an array");
      cartItems = parsed as CartRequestItem[];
    } catch {
      return jsonError("اطلاعات سبد خرید نامعتبر است.", 400);
    }
    if (cartItems.length === 0 || cartItems.length > 50) return jsonError("سبد خرید خالی است یا تعداد اقلام از حد مجاز بیشتر است.", 400);

    const quantities = new Map<string, { id?: string | number; slug: string; quantity: number; idIsUuid: boolean }>();
    for (const item of cartItems) {
      if (!item || typeof item !== "object") return jsonError("اطلاعات یکی از محصولات سبد خرید معتبر نیست.", 400);
      const idIsValidType = typeof item.id === "string" || typeof item.id === "number";
      const id = idIsValidType ? String(item.id).trim() : "";
      const idIsUuid = UUID_PATTERN.test(id);
      const slug = typeof item.slug === "string" ? item.slug.trim() : "";
      if ((!idIsValidType || id.length > 128) && !slug) return jsonError("شناسه یکی از محصولات معتبر نیست.", 400);
      if (!idIsUuid && !/^[a-zA-Z0-9_-]{1,128}$/.test(slug)) {
        return jsonError("سبد خرید قدیمی یا نامعتبر است؛ محصولات را از فروشگاه دوباره به سبد اضافه کنید.", 400);
      }
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return jsonError("تعداد یکی از محصولات معتبر نیست.", 400);
      const key = idIsUuid ? `id:${id}` : `slug:${slug}`;
      const combinedQuantity = (quantities.get(key)?.quantity || 0) + quantity;
      if (combinedQuantity > 99) return jsonError("تعداد یکی از محصولات از حد مجاز بیشتر است.", 400);
      quantities.set(key, { id: idIsUuid ? id : item.id, slug, quantity: combinedQuantity, idIsUuid });
    }

    if (!(receipt instanceof File)) return jsonError("تصویر رسید پرداخت را انتخاب کنید.", 400);
    if (!allowedTypes[receipt.type]) return jsonError("فرمت رسید پشتیبانی نمی‌شود؛ فقط JPG، PNG یا WEBP مجاز است.", 400);
    if (receipt.size < 1 || receipt.size > RECEIPT_MAX_BYTES) return jsonError("حجم رسید باید بیشتر از صفر و حداکثر ۵ مگابایت باشد.", 400);
    if (!await hasValidImageSignature(receipt)) return jsonError("محتوای فایل با فرمت تصویر اعلام‌شده مطابقت ندارد.", 400);

    supabase = await createSupabaseServiceClient();
    const normalizedItems = [...quantities.values()];
    const ids = normalizedItems.filter((item) => item.idIsUuid).map((item) => String(item.id));
    const slugs = normalizedItems.filter((item) => !item.idIsUuid).map((item) => item.slug);
    const products = [];

    if (ids.length > 0) {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,price,category,slug,cover")
        .in("id", ids);
      if (error) {
        console.error("Supabase product validation by ID failed:", error);
        return jsonError(`بررسی محصولات سبد خرید ناموفق بود: ${error.message}`, 503);
      }
      products.push(...(data || []));
    }

    if (slugs.length > 0) {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,price,category,slug,cover")
        .in("slug", slugs);
      if (error) {
        console.error("Supabase product validation by slug failed:", error);
        return jsonError(`بررسی محصولات سبد خرید ناموفق بود: ${error.message}`, 503);
      }
      products.push(...(data || []));
    }

    const productMap = new Map(products.map((product) => [String(product.id), product]));
    const productsBySlug = new Map(products.map((product) => [String(product.slug), product]));
    const resolvedItems = normalizedItems.map((item) => ({
      item,
      product: item.idIsUuid ? productMap.get(String(item.id)) : productsBySlug.get(item.slug),
    }));
    if (resolvedItems.some(({ product }) => !product)) {
      return jsonError("یک یا چند محصول سبد خرید در فروشگاه ثبت نیست یا دیگر موجود نیست؛ سبد را تازه‌سازی کنید.", 400);
    }

    const invalidPriceItem = resolvedItems.find(({ product }) =>
      product && parseProductPriceValue(product.price) === null
    );
    if (invalidPriceItem?.product) {
      return jsonError(`قیمت محصول «${invalidPriceItem.product.name}» معتبر نیست؛ قیمت را در پنل مدیریت اصلاح کنید.`, 400);
    }

    let subtotal = 0;
    const validatedItems = resolvedItems.map(({ item, product }) => {
      if (!product) throw new Error("محصولی در سبد خرید پیدا نشد.");
      const unitPrice = parseProductPriceValue(product.price);
      if (unitPrice === null) throw new Error(`قیمت محصول «${product.name}» معتبر نیست. با پشتیبانی فروشگاه تماس بگیرید.`);
      const itemTotal = unitPrice * item.quantity;
      if (!Number.isSafeInteger(itemTotal)) {
        throw new Error(`مبلغ محصول «${product.name}» از محدوده مجاز بیشتر است.`);
      }
      subtotal += itemTotal;
      return {
        id: product.id,
        name: product.name,
        price: unitPrice,
        quantity: item.quantity,
        total: itemTotal,
        category: product.category,
        slug: product.slug,
        cover: product.cover,
      };
    });

    if (!Number.isSafeInteger(subtotal)) return jsonError("مبلغ سفارش از محدوده مجاز بیشتر است.", 400);
    // Shipping is paid on delivery (پس‌کرایه), so it is not charged or included in checkout totals.
    const shippingCost = 0;
    const totalPrice = subtotal + shippingCost;

    const uploadedPath = `receipts/${randomUUID()}.${allowedTypes[receipt.type]}`;
    const receiptBuffer = new Uint8Array(await receipt.arrayBuffer());
    const { error: uploadError } = await supabase.storage.from(RECEIPT_BUCKET).upload(uploadedPath, receiptBuffer, {
      contentType: receipt.type,
      cacheControl: "3600",
      upsert: false,
    });

    if (uploadError) {
      console.error("Receipt upload failed:", uploadError);
      const errorMessage = uploadError.message.toLowerCase();
      if (errorMessage.includes("bucket not found")) return jsonError("باکت خصوصی payment-receipts در Supabase پیدا نشد.", 503);
      if (errorMessage.includes("payload too large") || errorMessage.includes("file size")) return jsonError("حجم رسید از محدودیت باکت Supabase بیشتر است.", 413);
      if (errorMessage.includes("invalid api key") || errorMessage.includes("jwt")) return jsonError("کلید دسترسی سرور Supabase معتبر نیست؛ SUPABASE_SERVICE_ROLE_KEY را بررسی کنید.", 503);
      return jsonError(`آپلود رسید انجام نشد: ${uploadError.message}`, 503);
    }
    receiptPath = uploadedPath;

    const { data: order, error: orderError } = await supabase.from("orders").insert({
      customer_name: customerName,
      phone,
      province,
      city,
      address,
      postal_code: postalCode,
      items: validatedItems,
      subtotal,
      shipping_cost: shippingCost,
      total_price: totalPrice,
      receipt_path: uploadedPath,
      status: "pending",
    }).select("id,created_at,status").single();

    if (orderError) {
      console.error("Order insert failed:", orderError);
      const { error: cleanupError } = await supabase.storage.from(RECEIPT_BUCKET).remove([uploadedPath]);
      if (cleanupError) console.error("Receipt cleanup after failed order insert failed:", cleanupError);
      receiptPath = null;
      return jsonError(`رسید آپلود شد اما ثبت سفارش ناموفق بود: ${orderError.message}`, 503);
    }

    return NextResponse.json({ success: true, orderId: order.id, status: order.status, totalPrice }, { status: 201 });
  } catch (error) {
    console.error("Checkout order creation failed:", error);
    if (receiptPath && supabase) {
      const { error: cleanupError } = await supabase.storage.from(RECEIPT_BUCKET).remove([receiptPath]);
      if (cleanupError) console.error("Receipt cleanup after failed order creation failed:", cleanupError);
    }
    const message = error instanceof Error ? error.message : "خطای نامشخص هنگام ثبت سفارش.";
    if (message.includes("تنظیمات سمت سرور") || message.includes("SUPABASE_SERVICE_ROLE_KEY")) {
      return jsonError(message, 500);
    }
    if (message.startsWith("قیمت محصول") || message.startsWith("مبلغ محصول") || message === "محصولی در سبد خرید پیدا نشد.") {
      return jsonError(message, 400);
    }
    return jsonError("ارتباط با Supabase هنگام ثبت سفارش ناموفق شد. لطفاً دوباره تلاش کنید؛ اگر مشکل ادامه داشت با پشتیبانی تماس بگیرید.", 503);
  }
}
