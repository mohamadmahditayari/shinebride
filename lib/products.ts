import { supabase } from "./supabase";

type ProductRecord = {
  id: string | number;
  name: string;
  price: string;
  description: string;
  cover: string;
  slug: string;
  images: string[];
  category: string;
};

// Fallback data for when Supabase is not available
export const fallbackCategories = [
  { id: 0, name: "اسپند دود کن", slug: "esfand", image: "/images/esfand/esfand.jpg" },
  { id: 1, name: "ست بله برون", slug: "baleh", image: "/images/baleh/baleh.jpg" },
  { id: 2, name: "گیفت", slug: "gift", image: "/images/gift/gift.jpg" },
  { id: 3, name: "گیفت ماشین", slug: "car", image: "/images/car/car.jpg" },
  { id: 4, name: "پلکسی", slug: "plexi", image: "/images/plexi/plexi.jpg" },
  { id: 5, name: "آباژور", slug: "abajour", image: "/images/abajour/abajour.jpg" },
];

const HIDDEN_CATEGORY_SLUGS = new Set<string>([]);

export const fallbackProductsByCategory: Record<string, ProductRecord[]> = {
  esfand: [
    { id: 1, name: "اسپند دود کن اقتصادی", price: "1.550", cover: "/images/esfand/esfand.jpg", slug: "em", description: "اسپند دود کن کلاسیک با طراحی شیک و مناسب برای هدیه", images: ["/images/esfand/em/1.jpg"], category: "esfand" },
  ],
  baleh: [
    { id: 4, name: "ست بله برون کلاسیک", price: "3.200", cover: "/images/baleh/darbay/1.jpg", slug: "baleh-classic", description: "تکمیل کننده‌ی زیبایی و هویت خاص", images: ["/images/baleh/darbay/1.jpg"], category: "baleh" },
  ],
  gift: [
    { id: 5, name: "گیفت دسته‌دار", price: "1.250", cover: "/images/gift/daste/1.jpeg", slug: "daste", description: "پک هدیه با طراحی خاص و مناسب برای مناسبت‌ها", images: ["/images/gift/daste/1.jpeg"], category: "gift" },
    { id: 6, name: "گیفت موتور", price: "2.100", cover: "/images/gift/motor/1.jpeg", slug: "motor", description: "هدیه ویژه با جزئیات ظریف", images: ["/images/gift/motor/1.jpeg"], category: "gift" },
    { id: 7, name: "گیفت شاخی", price: "1.800", cover: "/images/gift/shakhe/1.jpeg", slug: "shakhe", description: "تنوع بالا و طراحی امروزی", images: ["/images/gift/shakhe/1.jpeg"], category: "gift" },
    { id: 8, name: "گیفت مینی", price: "950", cover: "/images/gift/mini/1.jpg", slug: "mini", description: "نسخه‌ی فشرده و جذاب برای هدیه‌های کوچک", images: ["/images/gift/mini/1.jpg"], category: "gift" },
  ],
  car: [
    { id: 9, name: "گیفت ماشین", price: "1.500", cover: "/images/car/car.jpg", slug: "car-gift", description: "هدیه‌ی مناسب برای ماشین و سفر", images: ["/images/car/car.jpg"], category: "car" },
  ],
  plexi: [
    { id: 10, name: "پلکسی لوکس", price: "2.700", cover: "/images/plexi/plexi.jpg", slug: "plexi-lux", description: "پارچه و طراحی شاخص برای دکور و مناسبت", images: ["/images/plexi/plexi.jpg"], category: "plexi" },
  ],
  abajour: [
    { id: 11, name: "آباژور خاص", price: "3.600", cover: "/images/abajour/abajour.jpg", slug: "abajour-lux", description: "آباژور شیک و خاص برای فضاهای خاص", images: ["/images/abajour/abajour.jpg"], category: "abajour" },
  ],
};

// All products in a flat array for individual product pages
export const fallbackProducts: ProductRecord[] = [
  ...fallbackProductsByCategory.esfand.map(p => ({ ...p, category: "esfand" })),
  ...fallbackProductsByCategory.baleh.map(p => ({ ...p, category: "baleh" })),
  ...fallbackProductsByCategory.gift.map(p => ({ ...p, category: "gift" })),
  ...fallbackProductsByCategory.car.map(p => ({ ...p, category: "car" })),
  ...fallbackProductsByCategory.plexi.map(p => ({ ...p, category: "plexi" })),
  ...fallbackProductsByCategory.abajour.map(p => ({ ...p, category: "abajour" })),
];

// Fetch categories from Supabase with fallback
export async function getCategories() {
  try {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("name");

    if (error) throw error;
    
    if (data && data.length > 0) {
      return data.filter((category) => !HIDDEN_CATEGORY_SLUGS.has(String(category.slug || "").trim().toLowerCase()));
    }

    console.error("Supabase categories query returned no rows");
    return fallbackCategories;
  } catch (error) {
    console.error("Supabase categories query failed:", error);
    return fallbackCategories;
  }
}

// Fetch all products from Supabase with fallback
export async function getAllProducts() {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    
    if (data && data.length > 0) {
      return data.map(normalizeProduct);
    }

    console.error("Supabase products query returned no rows");
    return fallbackProducts;
  } catch (error) {
    console.error("Supabase products query failed:", error);
    return fallbackProducts;
  }
}

// Helper function to get default cover for a product based on category and slug
function getDefaultProductCover(category: string, slug: string): string {
  const categoryCovers: Record<string, Record<string, string>> = {
    esfand: {
      em: "/images/esfand/em/1.jpg",
      vip: "/images/esfand/vip/1.jpg",
      amjad: "/images/esfand/amjad/1.jpg",
      aroos: "/images/esfand/aroos/1.jpg",
      almas: "/images/esfand/almas/1.jpg",
      fm: "/images/esfand/fm/1.jpg",
      javaher: "/images/esfand/javaher/1.jpg",
      km: "/images/esfand/km/1.jpg",
      ros: "/images/esfand/ros/1.jpg",
      setk: "/images/esfand/setk/1.jpg",
      settalaii: "/images/esfand/settalaii/1.jpg",
    },
    baleh: {
      dantel: "/images/baleh/dantel/1.jpg",
      darbay: "/images/baleh/darbay/1.jpg",
      eqtesadi: "/images/baleh/eqtesadi/1.jpg",
      harir: "/images/baleh/harir/1.jpg",
      javaher: "/images/baleh/javaher/1.jpg",
      orkideh: "/images/baleh/orkideh/1.jpg",
      otrishi: "/images/baleh/otrishi/1.jpg",
      papyon: "/images/baleh/papyon/1.jpg",
      par: "/images/baleh/par/1.jpg",
      parvane: "/images/baleh/parvane/1.jpg",
      pelise: "/images/baleh/pelise/1.jpg",
      pinky: "/images/baleh/pinky/1.jpg",
      qoo: "/images/baleh/qoo/1.jpg",
      roosi: "/images/baleh/roosi/1.jpg",
      ros: "/images/baleh/ros/1.jpg",
      ros2: "/images/baleh/ros2/1.jpg",
      "set-golbehi": "/images/baleh/set-golbehi/1.jpg",
    },
    gift: {
      alaleh: "/images/gift/alaleh/1.jpg",
      atr: "/images/gift/atr/1.jpg",
      bad: "/images/gift/bad/1.jpg",
      daste: "/images/gift/daste/1.jpeg",
      gharch: "/images/gift/gharch/1.jpg",
      kandel: "/images/gift/kandel/1.jpeg",
      mini: "/images/gift/mini/1.jpg",
      motor: "/images/gift/motor/1.jpeg",
      rubik: "/images/gift/rubik/1.jpg",
      sadaf: "/images/gift/sadaf/1.jpg",
      shakhe: "/images/gift/shakhe/1.jpeg",
    },
    car: {
      "car-gift": "/images/car/car.jpg",
    },
    plexi: {
      "plexi-lux": "/images/plexi/plexi.jpg",
    },
    abajour: {
      "abajour-lux": "/images/abajour/abajour.jpg",
    },
  };
  
  const categoryData = categoryCovers[category];
  if (categoryData && categoryData[slug]) {
    return categoryData[slug];
  }
  
  const categoryDefaults: Record<string, string> = {
    esfand: "/images/esfand/esfand.jpg",
    baleh: "/images/baleh/baleh.jpg",
    gift: "/images/gift/gift.jpg",
    car: "/images/car/car.jpg",
    plexi: "/images/plexi/plexi.jpg",
    abajour: "/images/abajour/abajour.jpg",
  };
  
  return categoryDefaults[category] || "/images/logo.png";
}

// Normalize product data to ensure valid cover and images
function normalizeProduct(product: ProductRecord): ProductRecord {
  const normalized = { ...product };
  
  if (!normalized.cover || normalized.cover.includes("logo.png") || !normalized.cover.trim()) {
    normalized.cover = getDefaultProductCover(product.category || "", product.slug || "");
  }
  
  if (!Array.isArray(normalized.images) || normalized.images.length === 0) {
    normalized.images = [normalized.cover];
  }
  
  return normalized;
}

// Fetch products by category from Supabase with fallback
export async function getProductsByCategory(category: string) {
  try {
    const cleanCategory = category.trim().toLowerCase();

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("category", cleanCategory)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Supabase category products query failed:", error);
      throw error;
    }

    if (data && data.length > 0) {
      return data.map((item) =>
        normalizeProduct({
          ...item,
          category: cleanCategory,
        })
      );
    }

    // An empty category is a normal result; use the local fallback catalog without logging it as an error.
    return (fallbackProductsByCategory[cleanCategory] || []).map((p) => ({
      ...p,
      category: cleanCategory,
    }));

  } catch (error) {
    console.error("Using fallback products for category:", category, error);

    const cleanCategory = category.trim().toLowerCase();
    return (fallbackProductsByCategory[cleanCategory] || []).map((p) => ({
      ...p,
      category: cleanCategory,
    }));
  }
}

type SearchProduct = {
  id: string | number;
  name: string;
  category: string;
  categoryName?: string;
  slug: string;
  cover: string;
  price: string;
  description?: string;
};

let searchCatalogCache: { loadedAt: number; products: SearchProduct[] } | null = null;
let searchCatalogRequest: Promise<SearchProduct[]> | null = null;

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

async function getSearchCatalog(): Promise<SearchProduct[]> {
  if (searchCatalogCache && Date.now() - searchCatalogCache.loadedAt < 15_000) {
    return searchCatalogCache.products;
  }
  if (searchCatalogRequest) return searchCatalogRequest;

  searchCatalogRequest = (async () => {
    const [productsResult, categoriesResult] = await Promise.all([
      supabase
        .from("products")
        .select("id, name, category, slug, cover, price, description")
        .order("created_at", { ascending: false }),
      supabase.from("categories").select("name, slug"),
    ]);
    const { data, error } = productsResult;

    if (error) throw error;

    const categoryNames = new Map(
      (categoriesResult.data || []).map((category) => [
        normalizeSearchText(category.slug),
        String(category.name || ""),
      ])
    );

    const products: SearchProduct[] = (data || []).map((product) => ({
      id: product.id,
      name: String(product.name || ""),
      category: String(product.category || ""),
      categoryName: categoryNames.get(normalizeSearchText(product.category)),
      slug: String(product.slug || ""),
      cover: String(product.cover || getDefaultProductCover(String(product.category || ""), String(product.slug || ""))),
      price: String(product.price ?? ""),
      description: String(product.description || ""),
    }));

    searchCatalogCache = { loadedAt: Date.now(), products };
    return products;
  })();

  try {
    return await searchCatalogRequest;
  } finally {
    searchCatalogRequest = null;
  }
}

export async function searchProducts(searchTerm: string): Promise<SearchProduct[]> {
  const query = normalizeSearchText(searchTerm);
  if (!query) return [];
  const queryWords = query.split(" ").filter(Boolean);

  try {
    const products = await getSearchCatalog();
    return products
      .filter((product) => {
        const searchableFields = [product.name, product.category, product.categoryName, product.description]
          .map(normalizeSearchText);
        return queryWords.every((word) => searchableFields.some((field) => field.includes(word)));
      })
      .sort((first, second) => {
        const firstName = normalizeSearchText(first.name);
        const secondName = normalizeSearchText(second.name);
        const firstScore = firstName.startsWith(query) ? 3 : firstName.includes(query) ? 2 : 1;
        const secondScore = secondName.startsWith(query) ? 3 : secondName.includes(query) ? 2 : 1;
        return secondScore - firstScore;
      })
      .slice(0, 12);
  } catch (error) {
    console.error("Supabase product search failed:", error);
    return [];
  }
}

// Get a single product by slug and category
export async function getProductBySlug(category: string, slug: string) {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("category", category)
      .eq("slug", slug)
      .single();

    if (error) throw error;
    
    if (data) {
      return normalizeProduct(data);
    }

    console.error("Supabase product lookup returned no row:", category, slug);
    return fallbackProducts.find(p => p.category === category && p.slug === slug) || null;
  } catch (error) {
    console.error("Supabase product lookup failed:", category, slug, error);
    return fallbackProducts.find(p => p.category === category && p.slug === slug) || null;
  }
}