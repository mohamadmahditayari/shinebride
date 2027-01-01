import { NextRequest, NextResponse } from "next/server";
import { getExperienceCategories, getExperienceProducts } from "@/app/experience/data";

export const dynamic = "force-dynamic";

function normalizeSearchText(value: unknown) {
  return String(value || "")
    .normalize("NFKC")
    .toLocaleLowerCase("fa-IR")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[\u200c\u200f]/g, " ")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 1776))
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(request: NextRequest) {
  const query = normalizeSearchText(request.nextUrl.searchParams.get("q"));
  if (!query) return NextResponse.json({ products: [] });
  if (query.length > 100) return NextResponse.json({ error: "عبارت جستجو بیش از حد طولانی است." }, { status: 400 });

  try {
    const [productResult, categoryResult] = await Promise.all([
      getExperienceProducts(),
      getExperienceCategories(),
    ]);

    if (productResult.unavailable) {
      return NextResponse.json({ error: "دریافت محصولات از فروشگاه ممکن نشد." }, { status: 503 });
    }

    const categoryNames = new Map(categoryResult.items.map((category) => [
      normalizeSearchText(category.slug),
      category.name,
    ]));
    const queryWords = query.split(" ").filter(Boolean);
    const products = productResult.items
      .filter((product) => {
        const searchableFields = [
          product.name,
          product.description,
          product.category,
          categoryNames.get(normalizeSearchText(product.category)),
        ].map(normalizeSearchText);
        return queryWords.every((word) => searchableFields.some((field) => field.includes(word)));
      })
      .slice(0, 6)
      .map((product) => ({
        id: product.id,
        name: product.name,
        price: product.price,
        cover: product.cover,
        slug: product.slug,
        category: product.category,
        categoryName: categoryNames.get(normalizeSearchText(product.category)) || product.category,
      }));

    return NextResponse.json(
      { products },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("Live product search failed:", error);
    return NextResponse.json({ error: "جستجوی محصولات در حال حاضر در دسترس نیست." }, { status: 503 });
  }
}
