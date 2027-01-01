import { supabase } from "@/lib/supabase";
import { normalizeImageSrc } from "@/lib/image";
import { normalizeProductPrice } from "@/lib/price";

export type ExperienceCategory = {
  id: string | number;
  name: string;
  slug: string;
  image: string | null;
};

export type ExperienceProduct = {
  id: string | number;
  name: string;
  price: string;
  cover: string;
  images: string[];
  slug: string;
  category: string;
  description: string;
};

type ExperienceListResult<T> = {
  items: T[];
  unavailable: boolean;
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function mapCategory(row: Record<string, unknown>): ExperienceCategory | null {
  if (
    (typeof row.id !== "string" && typeof row.id !== "number") ||
    !isNonEmptyString(row.name) ||
    !isNonEmptyString(row.slug)
  ) return null;

  return {
    id: row.id,
    name: row.name.trim(),
    slug: row.slug.trim(),
    image: isNonEmptyString(row.image)
      ? normalizeImageSrc(row.image, "") || null
      : null,
  };
}

function mapProduct(row: Record<string, unknown>): ExperienceProduct | null {
  const images = Array.isArray(row.images)
    ? row.images
        .filter(isNonEmptyString)
        .map((image) => normalizeImageSrc(image, ""))
        .filter(isNonEmptyString)
    : [];
  const cover = isNonEmptyString(row.cover)
    ? normalizeImageSrc(row.cover, "") || images[0]
    : images[0];

  if (
    (typeof row.id !== "string" && typeof row.id !== "number") ||
    !isNonEmptyString(row.name) ||
    (typeof row.price !== "string" && typeof row.price !== "number") ||
    !isNonEmptyString(row.slug) ||
    !isNonEmptyString(row.category) ||
    !cover
  ) return null;

  const gallery = images.length > 0 ? images : [cover];
  if (!gallery.includes(cover)) gallery.unshift(cover);

  return {
    id: row.id,
    name: row.name.trim(),
    price: normalizeProductPrice(row.price) ?? String(row.price),
    cover,
    images: gallery,
    slug: row.slug.trim(),
    category: row.category.trim(),
    description: isNonEmptyString(row.description) ? row.description.trim() : "",
  };
}

export async function getExperienceCategories(): Promise<ExperienceListResult<ExperienceCategory>> {
  const { data, error } = await supabase.from("categories").select("*").order("name");
  return {
    items: (data ?? []).map((row) => mapCategory(row as Record<string, unknown>)).filter(
      (category): category is ExperienceCategory => category !== null
    ),
    unavailable: Boolean(error),
  };
}

export async function getExperienceProducts(options: {
  category?: string;
  search?: string;
  limit?: number;
} = {}): Promise<ExperienceListResult<ExperienceProduct>> {
  const baseQuery = supabase.from("products").select("*").order("created_at", { ascending: false });
  const query = options.category
    ? baseQuery.eq("category", options.category)
    : baseQuery;
  const limitedQuery = options.limit ? query.limit(options.limit) : query;
  const { data, error } = await limitedQuery;
  const search = options.search?.trim().toLocaleLowerCase();
  let items = (data ?? []).map((row) => mapProduct(row as Record<string, unknown>)).filter(
    (product): product is ExperienceProduct => product !== null
  );

  if (search) {
    items = items.filter((product) =>
      [product.name, product.description, product.category]
        .some((value) => value.toLocaleLowerCase().includes(search))
    );
  }

  return { items, unavailable: Boolean(error) };
}

export async function getExperienceCategory(slug: string) {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  return {
    category: data ? mapCategory(data as Record<string, unknown>) : null,
    unavailable: Boolean(error),
  };
}

export async function getExperienceProduct(category: string, slug: string) {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("category", category)
    .eq("slug", slug)
    .maybeSingle();
  return {
    product: data ? mapProduct(data as Record<string, unknown>) : null,
    unavailable: Boolean(error),
  };
}

export async function getExperienceHomeData() {
  const [categoryResult, productResult] = await Promise.all([
    getExperienceCategories(),
    getExperienceProducts({ limit: 8 }),
  ]);

  return {
    categories: categoryResult.items,
    products: productResult.items,
    categoriesUnavailable: categoryResult.unavailable,
    productsUnavailable: productResult.unavailable,
  };
}
