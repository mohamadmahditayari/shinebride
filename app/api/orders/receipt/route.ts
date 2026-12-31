import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin, createSupabaseServiceClient } from "@/lib/supabaseServer";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!await authorizeAdmin(request)) {
    return NextResponse.json({ success: false, error: "اجازه مشاهده رسید را ندارید." }, { status: 401 });
  }

  let receiptPath = "";
  try {
    const body = await request.json() as { receiptPath?: unknown };
    receiptPath = typeof body.receiptPath === "string" ? body.receiptPath : "";
  } catch {
    return NextResponse.json({ success: false, error: "درخواست دریافت رسید معتبر نیست." }, { status: 400 });
  }

  if (!receiptPath.startsWith("receipts/") || receiptPath.includes("..")) {
    return NextResponse.json({ success: false, error: "مسیر رسید معتبر نیست." }, { status: 400 });
  }

  try {
    const supabase = await createSupabaseServiceClient();
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id")
      .eq("receipt_path", receiptPath)
      .maybeSingle();

    if (orderError) {
      console.error("Receipt order lookup failed:", orderError);
      return NextResponse.json({ success: false, error: `بررسی رسید ناموفق بود: ${orderError.message}` }, { status: 503 });
    }
    if (!order) return NextResponse.json({ success: false, error: "سفارشی برای این رسید پیدا نشد." }, { status: 404 });

    const { data, error } = await supabase.storage
      .from("payment-receipts")
      .createSignedUrl(receiptPath, 60);

    if (error || !data?.signedUrl) {
      console.error("Private receipt signing failed:", error);
      return NextResponse.json({ success: false, error: `ساخت لینک امن رسید ناموفق بود: ${error?.message || "لینکی بازنگشت"}` }, { status: 503 });
    }

    return NextResponse.json(
      { success: true, signedUrl: data.signedUrl },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("Private receipt access failed:", error);
    const message = error instanceof Error ? error.message : "خطای نامشخص";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
