"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { ArrowLeft, Package, Plus, ShoppingBag, Tags } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { normalizeImageSrc } from "@/lib/image";
import { formatProductPrice, formatProductPriceInput, normalizeProductPrice } from "@/lib/price";
import AdminSidebar, { type AdminSection } from "@/components/admin/AdminSidebar";

const DEFAULT_COVER = "/images/logo.png";

const STORAGE_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET ||
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE ||
  "product-images";

type Category = {
  id: string | number;
  name: string;
  slug: string;
  image?: string | null;
};

type Product = {
  id: string | number;
  name: string;
  price: string;
  description: string;
  category: string;
  slug: string;
  cover: string;
  images: string[];
  [key: string]: unknown;
};

type OrderSummary = { id: string | number; created_at?: string; status?: string };

const STOCK_FIELDS = ["in_stock", "available", "stock_status"] as const;

function getStockField(product?: Product) {
  return product ? STOCK_FIELDS.find((field) => field in product) : undefined;
}

function isProductAvailable(product?: Product) {
  const field = getStockField(product);
  if (!field) return true;
  const value = product?.[field];
  return value === true || value === "available" || value === "in_stock" || value === "موجود" || value === 1;
}

type Status = {
  type: "success" | "error";
  message: string;
} | null;

export default function AdminPage() {
  /* =====================================================
     AUTH
  ===================================================== */

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  /* =====================================================
     DATA
  ===================================================== */

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [activeSection, setActiveSection] = useState<AdminSection>("dashboard");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [inventoryStatus, setInventoryStatus] = useState("available");

  const [status, setStatus] = useState<Status>(null);

  /* =====================================================
     PRODUCT FORM
  ===================================================== */

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [priceTouched, setPriceTouched] = useState(false);
  const [description, setDescription] = useState("");

  const [category, setCategory] = useState("");
  const [slug, setSlug] = useState("");

  /* Cover */

  const [cover, setCover] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);

  /* Gallery */

  const [images, setImages] = useState("");
  const [galleryFiles, setGalleryFiles] =
    useState<FileList | null>(null);

  const [editingId, setEditingId] =
    useState<string | number | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  /* =====================================================
     CATEGORY FORM
  ===================================================== */

  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");

  const [catImage, setCatImage] = useState("");
  const [catImagePath, setCatImagePath] = useState("");
  const [catImageFile, setCatImageFile] =
    useState<File | null>(null);

  const [catSaving, setCatSaving] = useState(false);

  const [editingCategoryId, setEditingCategoryId] =
    useState<string | number | null>(null);

  const [originalCatSlug, setOriginalCatSlug] = useState("");
  const [originalCatImage, setOriginalCatImage] = useState("");

  useEffect(() => {
    if (!catImageFile || !catImage.startsWith("blob:")) return;
    const previewUrl = catImage;
    return () => URL.revokeObjectURL(previewUrl);
  }, [catImageFile, catImage]);

  /* =====================================================
     HELPERS
  ===================================================== */

  function makeSafeSlug(value: string) {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-zA-Z0-9-_]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function getStorageBucket() {
    return STORAGE_BUCKET;
  }

  /* =====================================================
     AUTH INIT
  ===================================================== */

  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      const { data, error } =
        await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        console.error("Auth error:", error);
        setSession(null);
      } else {
        setSession(data.session);
      }

      setAuthLoading(false);
    }

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!mounted) return;

        setSession(newSession);

        if (!newSession) {
          setCategories([]);
          setProducts([]);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /* =====================================================
     LOAD DATA
  ===================================================== */

  const loadOrderSummary = useCallback(async () => {
    if (!session?.access_token) {
      setOrders([]);
      return;
    }

    try {
      const response = await fetch("/api/orders", {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "دریافت سفارش‌ها ناموفق بود.");
      setOrders((result.orders || []) as OrderSummary[]);
    } catch (error) {
      console.error("Order summary load failed:", error);
      setOrders([]);
    }
  }, [session?.access_token]);

  useEffect(() => {
    if (!session) return;

    loadCategories();
    loadProducts();
    void loadOrderSummary();
  }, [session, loadOrderSummary]);

  function navigate(section: AdminSection, nextCategory = "") {
    setActiveSection(section);
    setCategoryFilter(nextCategory);
    if (section === "new-product") {
      const defaultCategory = nextCategory || (activeSection === "products" ? categoryFilter : "");
      resetProductForm();
      if (defaultCategory) setCategory(defaultCategory);
    }
  }

  async function loadCategories() {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name", {
          ascending: true,
        });

      if (error) throw error;

      setCategories(data || []);
    } catch (error) {
      console.error(error);

      setCategories([]);

      setStatus({
        type: "error",
        message:
          "خطا در بارگیری دسته‌بندی‌ها: " +
          ((error as Error)?.message ||
            "خطای نامشخص"),
      });
    }
  }

  async function loadProducts() {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", {
          ascending: false,
        });

      if (error) throw error;

      const normalized: Product[] = (data || []).map((item) => {
        const product = item as Record<string, unknown>;
        const rawImages = product.images;
        return {
          ...product,
          id: product.id as string | number,
          name: String(product.name || ""),
          price: String(product.price ?? ""),
          description: String(product.description || ""),
          category: String(product.category || ""),
          slug: String(product.slug || ""),
          cover: normalizeImageSrc(product.cover, DEFAULT_COVER),
          images: Array.isArray(rawImages)
            ? rawImages.map((image) => normalizeImageSrc(image, "")).filter(Boolean)
            : [],
        };
      });

      setProducts(normalized);
    } catch (error) {
      console.error(error);

      setProducts([]);

      setStatus({
        type: "error",
        message:
          "خطا در بارگیری محصولات: " +
          ((error as Error)?.message ||
            "خطای نامشخص"),
      });
    }
  }

  /* =====================================================
     LOGIN
  ===================================================== */

  async function handleLogin() {
    if (!email.trim() || !password) {
      setLoginError(
        "ایمیل و رمز عبور را وارد کنید."
      );
      return;
    }

    setLoginLoading(true);
    setLoginError("");

    const { error } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    if (error) {
      console.error(error);

      setLoginError(
        "ایمیل یا رمز عبور اشتباه است."
      );
    }

    setLoginLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();

    setSession(null);
    setCategories([]);
    setProducts([]);
  }

  /* =====================================================
     RESET PRODUCT
  ===================================================== */

  function resetProductForm() {
    setName("");
    setPrice("");
    setPriceTouched(false);
    setDescription("");

    setCategory("");
    setSlug("");

    setCover("");
    setCoverFile(null);

    setImages("");
    setGalleryFiles(null);
    setInventoryStatus("available");

    setEditingId(null);
  }

  /* =====================================================
     RESET CATEGORY
  ===================================================== */

  function resetCategoryForm() {
    setCatName("");
    setCatSlug("");

    setCatImage("");
    setCatImagePath("");
    setCatImageFile(null);

    setEditingCategoryId(null);

    setOriginalCatSlug("");
    setOriginalCatImage("");
  }

  /* =====================================================
     UPLOAD RETRY
  ===================================================== */

  async function uploadWithRetry(
    filePath: string,
    file: File,
    maxRetries = 3
  ) {
    let lastError: { message?: string } | null = null;

    for (
      let attempt = 1;
      attempt <= maxRetries;
      attempt++
    ) {
      const { error } =
        await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: true,
          });

      if (!error) return;

      lastError = error;

      if (attempt < maxRetries) {
        await new Promise((resolve) =>
          setTimeout(
            resolve,
            attempt * 1000
          )
        );
      }
    }

    throw new Error(
      lastError?.message ||
        "آپلود تصویر ناموفق بود."
    );
  }

  /* =====================================================
     CATEGORY IMAGE UPLOAD
  ===================================================== */

  async function uploadCategoryImage(
    file: File,
    slug: string
  ) {
    const extension =
      file.name
        .split(".")
        .pop()
        ?.toLowerCase() || "jpg";

    const safeSlug =
      makeSafeSlug(slug) || "category";

    const fileName =
      `${safeSlug}-${Date.now()}.${extension}`;

    const filePath =
      `categories/${safeSlug}/${fileName}`;

    await uploadWithRetry(
      filePath,
      file
    );

    const { data } =
      supabase.storage
        .from(getStorageBucket())
        .getPublicUrl(filePath);

    if (!data?.publicUrl) {
      throw new Error(
        "آدرس تصویر ساخته نشد."
      );
    }

    return data.publicUrl;
  }

  /* =====================================================
     PRODUCT IMAGE UPLOAD
  ===================================================== */

  async function uploadProductImage(
    file: File,
    slug: string,
    index: number
  ) {
    const extension =
      file.name
        .split(".")
        .pop()
        ?.toLowerCase() || "jpg";

    const safeSlug =
      makeSafeSlug(slug) || "product";

    const fileName =
      `${safeSlug}-${Date.now()}-${index}.${extension}`;

    const filePath =
      `products/${safeSlug}/${fileName}`;

    await uploadWithRetry(
      filePath,
      file
    );

    const { data } =
      supabase.storage
        .from(getStorageBucket())
        .getPublicUrl(filePath);

    if (!data?.publicUrl) {
      throw new Error(
        "آدرس تصویر ساخته نشد."
      );
    }

    return data.publicUrl;
  }

  /* =====================================================
     MULTIPLE PRODUCT IMAGE UPLOAD
  ===================================================== */

  async function uploadProductImages(
    files: FileList,
    slug: string
  ) {
    const urls: string[] = [];

    for (
      let i = 0;
      i < files.length;
      i++
    ) {
      const url =
        await uploadProductImage(
          files[i],
          slug,
          i
        );

      urls.push(url);
    }

    return urls;
  }

  /* =====================================================
     SAVE CATEGORY
  ===================================================== */

  async function saveCategory() {
    const nameValue =
      catName.trim();

    const slugValue =
      makeSafeSlug(catSlug);

    if (!nameValue || !slugValue) {
      setStatus({
        type: "error",
        message:
          "نام و اسلاگ دسته‌بندی الزامی است.",
      });

      return;
    }

    setCatSaving(true);
    setStatus(null);

    try {
      const { data: existing } =
        await supabase
          .from("categories")
          .select("id, slug")
          .eq("slug", slugValue)
          .maybeSingle();

      if (
        existing &&
        String(existing.id) !==
          String(editingCategoryId)
      ) {
        throw new Error(
          "این اسلاگ قبلاً استفاده شده است."
        );
      }

      let finalImage = "";

      if (catImageFile) {
        finalImage =
          await uploadCategoryImage(
            catImageFile,
            slugValue
          );
      } else if (
        catImagePath.trim()
      ) {
        finalImage =
          normalizeImageSrc(
            catImagePath.trim(),
            ""
          );
      } else if (
        originalCatImage
      ) {
        finalImage =
          originalCatImage;
      }

      const categoryData = {
        name: nameValue,
        slug: slugValue,
        image:
          finalImage || null,
      };

      if (
        editingCategoryId !== null
      ) {
        const { error } =
          await supabase
            .from("categories")
            .update(categoryData)
            .eq(
              "id",
              editingCategoryId
            );

        if (error) throw error;

        if (
          originalCatSlug &&
          originalCatSlug !==
            slugValue
        ) {
          const { error: productsUpdateError } = await supabase
            .from("products")
            .update({
              category:
                slugValue,
            })
            .eq(
              "category",
              originalCatSlug
            );
          if (productsUpdateError) throw productsUpdateError;
        }

        setStatus({
          type: "success",
          message:
            "دسته‌بندی با موفقیت بروزرسانی شد.",
        });
      } else {
        const { error } =
          await supabase
            .from("categories")
            .insert(
              categoryData
            );

        if (error) throw error;

        setStatus({
          type: "success",
          message:
            "دسته‌بندی با موفقیت ایجاد شد.",
        });
      }

      resetCategoryForm();

      await loadCategories();
      await loadProducts();
    } catch (error) {
      console.error(error);

      setStatus({
        type: "error",
        message:
          (error as Error)?.message ||
          "خطا در ذخیره دسته‌بندی.",
      });
    } finally {
      setCatSaving(false);
    }
  }

  /* =====================================================
     EDIT CATEGORY
  ===================================================== */

  function editCategory(
    cat: Category
  ) {
    const image =
      cat.image
        ? normalizeImageSrc(
            cat.image,
            ""
          )
        : "";

    setCatName(
      cat.name || ""
    );

    setCatSlug(
      cat.slug || ""
    );

    setCatImage(image);
    setCatImagePath("");
    setCatImageFile(null);

    setEditingCategoryId(
      cat.id
    );

    setOriginalCatSlug(
      cat.slug || ""
    );

    setOriginalCatImage(
      image
    );

    setStatus(null);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  /* =====================================================
     DELETE CATEGORY
  ===================================================== */

  async function deleteCategory(
    id: string | number
  ) {
    if (
      !window.confirm(
        "آیا از حذف این دسته‌بندی مطمئن هستید؟"
      )
    ) {
      return;
    }

    try {
      const cat =
        categories.find(
          (item) =>
            String(item.id) ===
            String(id)
        );

      if (cat) {
        const {
          count,
          error,
        } = await supabase
          .from("products")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq(
            "category",
            cat.slug
          );

        if (
          error
        ) {
          throw error;
        }

        if ((count || 0) > 0
        ) {
          throw new Error(
            `این دسته‌بندی ${count} محصول دارد. ابتدا محصولات را منتقل کنید.`
          );
        }
      }

      const { error } =
        await supabase
          .from("categories")
          .delete()
          .eq("id", id);

      if (error) throw error;

      setStatus({
        type: "success",
        message:
          "دسته‌بندی حذف شد.",
      });

      await loadCategories();
    } catch (error) {
      setStatus({
        type: "error",
        message:
          (error as Error)?.message ||
          "خطا در حذف دسته‌بندی.",
      });
    }
  }

  /* =====================================================
     SAVE PRODUCT
  ===================================================== */

  async function saveProduct() {
    const existingProduct = editingId === null
      ? undefined
      : products.find((item) => String(item.id) === String(editingId));
    const preserveExistingPrice = Boolean(existingProduct && !priceTouched);
    const normalizedPrice = normalizeProductPrice(price);

    if (
      !name.trim() ||
      !category.trim() ||
      (!preserveExistingPrice && normalizedPrice === null)
    ) {
      setStatus({
        type: "error",
        message: !name.trim() || !category.trim()
          ? "نام و دسته‌بندی الزامی است."
          : "قیمت معتبر وارد کنید؛ جداکننده‌های هزارگان باید گروه‌های سه‌رقمی باشند.",
      });

      return;
    }

    setSaving(true);
    setUploadingImages(true);
    setStatus(null);

    try {
      const productSlug =
        makeSafeSlug(slug || name) || `product-${Date.now()}`;

      if (!productSlug) {
        throw new Error(
          "اسلاگ محصول معتبر نیست."
        );
      }

      const { data: duplicate, error: duplicateCheckError } = await supabase
        .from("products")
        .select("id")
        .eq("category", category.trim())
        .eq("slug", productSlug)
        .maybeSingle();

      if (duplicateCheckError) throw duplicateCheckError;
      if (duplicate && String(duplicate.id) !== String(editingId)) {
        throw new Error("محصولی با همین اسلاگ در این دسته‌بندی وجود دارد.");
      }

      /* =================================================
         COVER
      ================================================= */

      let finalCover = "";

      if (coverFile) {
        finalCover =
          await uploadProductImage(
            coverFile,
            productSlug,
            0
          );
      } else if (
        cover.trim()
      ) {
        finalCover =
          normalizeImageSrc(
            cover.trim(),
            ""
          );
      }

      /* =================================================
         GALLERY
      ================================================= */

      let finalImages: string[] =
        [];

      /* Uploaded files */

      if (
        galleryFiles &&
        galleryFiles.length > 0
      ) {
        finalImages =
          await uploadProductImages(
            galleryFiles,
            productSlug
          );
      }

      /* Manual URLs */

      const manualImages =
        images
          .split("\n")
          .map((item) =>
            normalizeImageSrc(
              item.trim(),
              ""
            )
          )
          .filter(Boolean);

      /* Add manual images */

      finalImages = [
        ...finalImages,
        ...manualImages,
      ];

      /* =================================================
         COVER AS FIRST GALLERY IMAGE
      ================================================= */

      if (
        finalCover &&
        !finalImages.includes(
          finalCover
        )
      ) {
        finalImages = [
          finalCover,
          ...finalImages,
        ];
      }

      /* If no cover, first gallery becomes cover */

      if (
        !finalCover &&
        finalImages.length > 0
      ) {
        finalCover =
          finalImages[0];
      }

      if (!finalCover) {
        finalCover =
          DEFAULT_COVER;
      }

      /* =================================================
         REMOVE DUPLICATE IMAGES
      ================================================= */

      finalImages = [
        ...new Set(
          finalImages
        ),
      ];

      const productData = {
        name: name.trim(),
        // Preserve the exact stored value when editing unrelated fields. New or
        // explicitly edited prices are saved as integer toman digit strings.
        price: preserveExistingPrice
          ? String(existingProduct?.price ?? "")
          : normalizedPrice!,
        description:
          description.trim(),

        category:
          category.trim(),

        slug: productSlug,

        cover: finalCover,

        images:
          finalImages,
      };

      const stockField = getStockField(existingProduct) || getStockField(products[0]);
      const stockValue = stockField === "stock_status"
        ? (inventoryStatus === "available" ? "in_stock" : "out_of_stock")
        : inventoryStatus === "available";
      const savedProductData = stockField
        ? { ...productData, [stockField]: stockValue }
        : productData;

      /* =================================================
         UPDATE
      ================================================= */

      if (
        editingId !== null
      ) {
        const { error } =
          await supabase
            .from("products")
            .update(
              savedProductData
            )
            .eq(
              "id",
              editingId
            );

        if (error) throw error;

        setStatus({
          type: "success",
          message: `محصول بروزرسانی شد — ${finalImages.length} عکس ثبت شد.${stockField ? "" : " وضعیت موجودی ذخیره نشد؛ فیلد موجودی در schema فعلی شناسایی نشد."}`,
        });
      }

      /* =================================================
         INSERT
      ================================================= */

      else {
        const { error } =
          await supabase
            .from("products")
            .insert(
              savedProductData
            );

        if (error) throw error;

        setStatus({
          type: "success",
          message: `محصول ثبت شد — ${finalImages.length} عکس ثبت شد.${stockField ? "" : " وضعیت موجودی ذخیره نشد؛ فیلد موجودی در schema فعلی شناسایی نشد."}`,
        });
      }

      resetProductForm();

      await loadProducts();
    } catch (error) {
      console.error(
        "Save product:",
        error
      );

      setStatus({
        type: "error",
        message:
          (error as Error)?.message ||
          "خطا در ذخیره محصول.",
      });
    } finally {
      setSaving(false);
      setUploadingImages(false);
    }
  }

  /* =====================================================
     EDIT PRODUCT
  ===================================================== */

  function editProduct(
    item: Product
  ) {
    setEditingId(item.id);

    setName(
      item.name || ""
    );

    setPrice(formatProductPriceInput(item.price || ""));
    setPriceTouched(false);

    setDescription(
      item.description || ""
    );

    setCategory(
      item.category || ""
    );

    setInventoryStatus(isProductAvailable(item) ? "available" : "unavailable");
    setActiveSection("new-product");

    setSlug(
      item.slug || ""
    );

    setCover(
      normalizeImageSrc(
        item.cover,
        ""
      )
    );

    setCoverFile(null);

    setImages(
      Array.isArray(item.images)
        ? item.images
            .map((image) =>
              normalizeImageSrc(
                image,
                ""
              )
            )
            .filter(Boolean)
            .join("\n")
        : ""
    );

    setGalleryFiles(null);

    setStatus(null);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  /* =====================================================
     DELETE PRODUCT
  ===================================================== */

  async function deleteProduct(
    id: string | number
  ) {
    if (
      !window.confirm(
        "آیا از حذف این محصول مطمئن هستید؟"
      )
    ) {
      return;
    }

    try {
      const { error } =
        await supabase
          .from("products")
          .delete()
          .eq("id", id);

      if (error) throw error;

      setStatus({
        type: "success",
        message:
          "محصول حذف شد.",
      });

      await loadProducts();
    } catch (error) {
      setStatus({
        type: "error",
        message:
          (error as Error)?.message ||
          "خطا در حذف محصول.",
      });
    }
  }

  /* =====================================================
     AUTH LOADING
  ===================================================== */

  if (authLoading) {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[var(--shine-ivory)] p-6"
      >
        <div className="rounded-3xl bg-[var(--shine-white-warm)]/90 p-8 text-center shadow-[0_18px_40px_rgba(81,72,62,0.1)]">
          <div className="mb-4 text-3xl">
            ✦
          </div>

          <p className="font-semibold text-[var(--shine-brown-dark)]">
            در حال بررسی دسترسی...
          </p>
        </div>
      </main>
    );
  }

  /* =====================================================
     LOGIN
  ===================================================== */

  if (!session) {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(198,166,107,0.16),_transparent_35%),linear-gradient(145deg,#faf8f2_0%,#efe5cf_100%)] p-6"
      >
        <div className="w-full max-w-md rounded-3xl bg-white/90 p-8 shadow-[0_18px_40px_rgba(36,8,17,0.2)]">

          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold">
              ورود به پنل مدیریت
            </h1>

            <p className="mt-3 text-sm text-gray-500">
              ShineBride
            </p>
          </div>

          {loginError && (
            <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              {loginError}
            </div>
          )}

          <div className="space-y-4">

            <input
              type="email"
              value={email}
              onChange={(e) =>
                setEmail(
                  e.target.value
                )
              }
              placeholder="ایمیل مدیر"
              autoComplete="email"
              className="w-full rounded-xl border p-4 outline-none focus:border-[var(--shine-gold)]"
            />

            <input
              type="password"
              value={password}
              onChange={(e) =>
                setPassword(
                  e.target.value
                )
              }
              placeholder="رمز عبور"
              autoComplete="current-password"
              className="w-full rounded-xl border p-4 outline-none focus:border-[var(--shine-gold)]"
              onKeyDown={(e) => {
                if (
                  e.key === "Enter"
                ) {
                  handleLogin();
                }
              }}
            />

            <button
              type="button"
              onClick={handleLogin}
              disabled={loginLoading}
              className="w-full rounded-xl bg-[var(--shine-gold)] py-4 font-bold text-white disabled:opacity-60"
            >
              {loginLoading
                ? "در حال ورود..."
                : "ورود به پنل"}
            </button>

          </div>
        </div>
      </main>
    );
  }

  /* =====================================================
     ADMIN
  ===================================================== */

  return (
    <main
      dir="rtl"
      className="flex min-h-screen flex-col bg-[#f7f5f0] text-[#51483e] lg:flex-row"
    >
      <AdminSidebar
        activeSection={activeSection}
        selectedCategory={categoryFilter}
        categories={categories}
        onNavigate={navigate}
        onLogout={handleLogout}
      />
      <div className="min-w-0 flex-1 px-4 py-5 md:px-8 md:py-8">

        {/* HEADER */}

        <div className="mb-7 flex flex-col justify-between gap-4 rounded-2xl border border-[#eee6d8] bg-white p-5 shadow-sm md:flex-row md:items-center">

          <div>
            <p className="text-xs font-bold tracking-[2px] text-[#b2945b]">مدیریت فروشگاه</p>
            <h1 className="mt-2 text-2xl font-black md:text-3xl">
              {activeSection === "dashboard" ? "داشبورد" : activeSection === "categories" ? "مدیریت دسته‌بندی‌ها" : activeSection === "new-product" ? (editingId !== null ? "ویرایش محصول" : "افزودن محصول") : categoryFilter ? categories.find((item) => item.slug === categoryFilter)?.name || "محصولات دسته" : "مدیریت و ویرایش محصولات"}
            </h1>

            <p className="mt-1 text-sm text-[#958b7d]">
              مدیریت منظم محصولات، دسته‌بندی‌ها و سفارش‌های ShineBride
            </p>
          </div>

          <button type="button" onClick={() => { loadCategories(); loadProducts(); loadOrderSummary(); }} className="rounded-xl border border-[#e7ddc9] px-4 py-2.5 text-sm font-bold text-[#74664f] hover:bg-[#faf8f3]">بروزرسانی اطلاعات</button>

        </div>

        {/* STATUS */}

        {status && (
          <div
            className={`mb-8 rounded-2xl border px-5 py-4 text-sm font-semibold ${
              status.type ===
              "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {status.message}
          </div>
        )}

        {activeSection === "dashboard" && (
          <section className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "کل محصولات", value: products.length, icon: Package, tone: "bg-[#f4eddf] text-[#a17e3c]", action: () => navigate("products") },
                { label: "دسته‌بندی‌ها", value: categories.length, icon: Tags, tone: "bg-[#f8f0e8] text-[#b07858]", action: () => navigate("categories") },
                { label: "سفارش‌های جدید", value: orders.filter((order) => order.status === "pending" && order.created_at && new Date(order.created_at).toDateString() === new Date().toDateString()).length, icon: ShoppingBag, tone: "bg-[#edf4ed] text-[#5c8b63]", action: () => { window.location.href = "/admin/orders"; } },
                { label: "در انتظار بررسی", value: orders.filter((order) => !order.status || order.status === "pending").length, icon: ShoppingBag, tone: "bg-[#fff4df] text-[#ad8340]", action: () => { window.location.href = "/admin/orders"; } },
              ].map((card) => (
                <button key={card.label} onClick={card.action} className="rounded-2xl border border-[#eee6d8] bg-white p-5 text-right shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-center justify-between">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.tone}`}><card.icon size={20} /></span>
                    <span className="text-3xl font-black text-[#51483e]">{card.value.toLocaleString("fa-IR")}</span>
                  </div>
                  <p className="mt-4 text-sm font-semibold text-[#897f72]">{card.label}</p>
                </button>
              ))}
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
              <section className="rounded-2xl border border-[#eee6d8] bg-white p-5 shadow-sm md:p-6">
                <div className="mb-5 flex items-center justify-between">
                  <div><h2 className="text-lg font-black">محصولات به تفکیک دسته</h2><p className="mt-1 text-xs text-[#968c7e]">برای مشاهده محصولات هر گروه انتخاب کنید</p></div>
                  <button onClick={() => navigate("categories")} className="text-sm font-bold text-[#a17e3c]">دسته‌ها</button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {categories.map((cat) => {
                    const count = products.filter((product) => product.category === cat.slug).length;
                    return <button key={cat.id} onClick={() => navigate("products", cat.slug)} className="flex items-center justify-between rounded-xl border border-[#f0eadf] bg-[#fcfbf8] p-4 text-right hover:border-[#d7c49c]"><span className="font-bold">{cat.name}</span><span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#9c7b40]">{count.toLocaleString("fa-IR")} محصول</span></button>;
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-[#eee6d8] bg-white p-5 shadow-sm md:p-6">
                <h2 className="text-lg font-black">میانبرهای مدیریت</h2>
                <div className="mt-4 space-y-3">
                  {[
                    { title: "افزودن محصول جدید", description: "ثبت مشخصات و تصاویر محصول", action: () => navigate("new-product"), icon: Plus },
                    { title: "مدیریت و ویرایش محصولات", description: "جستجو و ویرایش محصولات موجود", action: () => navigate("products"), icon: Package },
                    { title: "مدیریت دسته‌بندی‌ها", description: "مشاهده، ویرایش و افزودن دسته", action: () => navigate("categories"), icon: Tags },
                  ].map((item) => <button key={item.title} onClick={item.action} className="flex w-full items-center gap-3 rounded-xl border border-[#f0eadf] p-3 text-right hover:bg-[#fcfbf8]"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f7f2e8] text-[#a17e3c]"><item.icon size={18} /></span><span className="min-w-0 flex-1"><b className="block text-sm">{item.title}</b><small className="mt-1 block text-xs text-[#968c7e]">{item.description}</small></span><ArrowLeft size={16} className="text-[#b2945b]" /></button>)}
                  <Link href="/admin/orders" className="flex items-center gap-3 rounded-xl border border-[#f0eadf] p-3 hover:bg-[#fcfbf8]"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4ed] text-[#5c8b63]"><ShoppingBag size={18} /></span><span className="flex-1"><b className="block text-sm">مشاهده سفارش‌ها</b><small className="mt-1 block text-xs text-[#968c7e]">بررسی وضعیت و رسید پرداخت</small></span><ArrowLeft size={16} className="text-[#b2945b]" /></Link>
                </div>
              </section>
            </div>
          </section>
        )}

        {/* =================================================
            CATEGORIES
        ================================================= */}

        {activeSection === "categories" && (
        <section className="mb-10 rounded-3xl border bg-gray-50 p-5 md:p-7">

          <h2 className="mb-6 text-2xl font-bold">
            مدیریت دسته‌بندی‌ها
          </h2>

          <div className="rounded-3xl border bg-white p-5">

            <div className="grid gap-4 md:grid-cols-2">

              <input
                value={catName}
                onChange={(e) =>
                  setCatName(
                    e.target.value
                  )
                }
                placeholder="نام دسته‌بندی"
                className="rounded-xl border p-4 outline-none focus:border-[var(--shine-gold)]"
              />

              <input
                value={catSlug}
                onChange={(e) =>
                  setCatSlug(
                    e.target.value
                  )
                }
                placeholder="اسلاگ"
                className="rounded-xl border p-4 outline-none focus:border-[var(--shine-gold)]"
              />

            </div>

            {/* CATEGORY IMAGE */}

            <div className="mt-5 rounded-2xl border border-dashed bg-gray-50 p-5">

              <p className="mb-3 font-semibold">
                تصویر دسته‌بندی
              </p>

              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file =
                    e.target.files?.[0] ||
                    null;

                  setCatImageFile(
                    file
                  );

                  if (file) {
                    setCatImage(
                      URL.createObjectURL(
                        file
                      )
                    );

                    setCatImagePath(
                      ""
                    );
                  }
                }}
                className="w-full rounded-xl border bg-white p-3"
              />

              <div className="my-3 text-center text-xs text-gray-400">
                یا مسیر / لینک عکس
              </div>

              <input
                value={catImagePath}
                onChange={(e) => {
                  setCatImagePath(
                    e.target.value
                  );

                  setCatImage("");
                  setCatImageFile(
                    null
                  );
                }}
                placeholder="/images/category.jpg"
                className="w-full rounded-xl border bg-white p-4"
              />

              {(catImage ||
                catImagePath ||
                originalCatImage) && (
                <img
                  src={catImageFile && catImage.startsWith("blob:")
                    ? catImage
                    : normalizeImageSrc(
                        catImagePath.trim() || catImage || originalCatImage,
                        DEFAULT_COVER
                      )}
                  alt="preview"
                  className="mt-5 h-32 w-32 rounded-2xl object-cover"
                />
              )}

            </div>

            <div className="mt-5 flex gap-3">

              <button
                type="button"
                onClick={
                  saveCategory
                }
                disabled={
                  catSaving
                }
                className="rounded-xl bg-[var(--shine-gold)] px-7 py-3 font-bold text-white disabled:opacity-60"
              >
                {catSaving
                  ? "در حال ذخیره..."
                  : editingCategoryId !==
                    null
                  ? "ذخیره تغییرات"
                  : "ایجاد دسته‌بندی"}
              </button>

              <button
                type="button"
                onClick={
                  resetCategoryForm
                }
                className="rounded-xl bg-gray-500 px-7 py-3 text-white"
              >
                پاک کردن
              </button>

            </div>

          </div>

          {/* CATEGORY LIST */}

          <div className="mt-7 space-y-3">

            {categories.map(
              (cat) => (
                <div
                  key={cat.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border bg-white p-4 md:flex-row md:items-center"
                >

                  <div className="flex items-center gap-4">

                    {cat.image ? (
                      <img
                        src={normalizeImageSrc(
                          cat.image
                        )}
                        alt={cat.name}
                        className="h-16 w-16 rounded-xl object-cover"
                        onError={(
                          e
                        ) => {
                          e.currentTarget.src =
                            DEFAULT_COVER;
                        }}
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gray-100 text-xs text-gray-400">
                        بدون عکس
                      </div>
                    )}

                    <div>
                      <p className="font-bold">
                        {cat.name}
                      </p>

                      <p className="text-sm text-gray-500">
                        {cat.slug}
                      </p>
                    </div>

                  </div>

                  <div className="flex gap-2">

                    <button
                      type="button"
                      onClick={() =>
                        editCategory(
                          cat
                        )
                      }
                      className="rounded-xl bg-blue-500 px-5 py-2 text-white"
                    >
                      ویرایش
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        deleteCategory(
                          cat.id
                        )
                      }
                      className="rounded-xl bg-red-500 px-5 py-2 text-white"
                    >
                      حذف
                    </button>

                  </div>

                </div>
              )
            )}

          </div>

        </section>
        )}

        {/* =================================================
            PRODUCT
        ================================================= */}

        {activeSection === "new-product" && (
        <section className="rounded-3xl border bg-gray-50 p-5 md:p-7">

          <h2 className="mb-6 text-2xl font-bold">
            {editingId !== null
              ? "ویرایش محصول"
              : "ثبت محصول جدید"}
          </h2>

          <div className="grid gap-5">

            <input
              value={name}
              onChange={(e) =>
                setName(
                  e.target.value
                )
              }
              placeholder="نام محصول"
              className="rounded-xl border bg-white p-4"
            />

            <input
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                setPriceTouched(true);
              }}
              onBlur={() => setPrice((current) => formatProductPriceInput(current))}
              placeholder="مثال: ۱.۲۰۰.۰۰۰ (تومان)"
              inputMode="decimal"
              className="rounded-xl border bg-white p-4"
            />

            <input
              value={slug}
              onChange={(e) =>
                setSlug(
                  e.target.value
                )
              }
              placeholder="اسلاگ محصول مثال: amjad"
              className="rounded-xl border bg-white p-4"
            />

            <select
              value={category}
              onChange={(e) =>
                setCategory(
                  e.target.value
                )
              }
              className="rounded-xl border bg-white p-4"
            >
              <option value="">
                انتخاب دسته‌بندی
              </option>

              {categories.map(
                (cat) => (
                  <option
                    key={cat.id}
                    value={cat.slug}
                  >
                    {cat.name}
                  </option>
                )
              )}
            </select>

            {/* =================================================
                COVER
            ================================================= */}

            <div className="rounded-2xl border bg-white p-5">

              <p className="mb-3 font-semibold">
                عکس اصلی محصول
              </p>

              <input
                value={cover}
                onChange={(e) =>
                  setCover(
                    e.target.value
                  )
                }
                placeholder="/images/esfand/amjad/1.jpg یا URL"
                className="mb-4 w-full rounded-xl border p-4"
              />

              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  setCoverFile(
                    e.target.files?.[0] ||
                      null
                  )
                }
                className="w-full rounded-xl border p-3"
              />

              {coverFile && (
                <p className="mt-2 text-sm text-gray-500">
                  {coverFile.name}
                </p>
              )}

              {cover && (
                <img
                  src={normalizeImageSrc(
                    cover
                  )}
                  alt="cover"
                  className="mt-4 h-32 w-32 rounded-xl object-cover"
                  onError={(
                    e
                  ) => {
                    e.currentTarget.src =
                      DEFAULT_COVER;
                  }}
                />
              )}

            </div>

            {/* =================================================
                MULTIPLE GALLERY
            ================================================= */}

            <div className="rounded-2xl border border-dashed bg-white p-5">

              <p className="mb-2 text-lg font-bold">
                گالری تصاویر محصول
              </p>

              <p className="mb-4 text-sm text-gray-500">
                می‌توانی همزمان چندین عکس انتخاب کنی.
              </p>

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  setGalleryFiles(
                    e.target.files
                  )
                }
                className="w-full rounded-xl border p-3"
              />

              {galleryFiles &&
                galleryFiles.length >
                  0 && (
                  <div className="mt-4">

                    <p className="mb-3 text-sm font-semibold">
                      {galleryFiles.length} عکس انتخاب شده
                    </p>

                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">

                      {Array.from(
                        galleryFiles
                      ).map(
                        (
                          file,
                          index
                        ) => (
                          <img
                            key={
                              `${file.name}-${index}`
                            }
                            src={URL.createObjectURL(
                              file
                            )}
                            alt={`gallery-${index}`}
                            className="aspect-square w-full rounded-xl object-cover"
                          />
                        )
                      )}

                    </div>

                  </div>
                )}

            </div>

            {/* =================================================
                MANUAL IMAGE LINKS
            ================================================= */}

            <div className="rounded-2xl border bg-white p-5">

              <p className="mb-2 font-semibold">
                یا لینک عکس‌های گالری
              </p>

              <p className="mb-3 text-xs text-gray-500">
                هر عکس را در یک خط وارد کن.
              </p>

              <textarea
                rows={7}
                value={images}
                onChange={(e) =>
                  setImages(
                    e.target.value
                  )
                }
                placeholder={`/images/esfand/amjad/1.jpg
/images/esfand/amjad/2.jpg
/images/esfand/amjad/3.jpg`}
                className="w-full rounded-xl border p-4"
              />

            </div>

            {/* DESCRIPTION */}

            <textarea
              rows={7}
              value={description}
              onChange={(e) =>
                setDescription(
                  e.target.value
                )
              }
              placeholder="توضیحات محصول"
              className="rounded-xl border bg-white p-4"
            />

            <label className="rounded-2xl border border-[#eee6d8] bg-white p-5 text-sm font-semibold">
              وضعیت موجودی
              <select value={inventoryStatus} onChange={(event) => setInventoryStatus(event.target.value)} className="mt-3 w-full rounded-xl border border-[#e8dfd0] bg-[#fcfbf8] p-3 outline-none focus:border-[var(--shine-gold)]">
                <option value="available">موجود</option>
                <option value="unavailable">ناموجود</option>
              </select>
              {!products.some((product) => getStockField(product)) && <span className="mt-2 block text-xs font-normal text-[#9a8f80]">در schema فعلی فیلد موجودی شناسایی نشد؛ وضعیت انتخابی در Supabase ذخیره نمی‌شود.</span>}
            </label>

            {/* SAVE */}

            <div className="flex flex-col gap-3 sm:flex-row">

              <button
                type="button"
                onClick={
                  saveProduct
                }
                disabled={
                  saving ||
                  uploadingImages
                }
                className="flex-1 rounded-xl bg-[var(--shine-gold)] py-4 font-bold text-white disabled:opacity-60"
              >
                {uploadingImages
                  ? "در حال آپلود تصاویر..."
                  : saving
                  ? "در حال ذخیره..."
                  : editingId !== null
                  ? "ذخیره تغییرات"
                  : "ثبت محصول"}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  onClick={
                    resetProductForm
                  }
                  className="rounded-xl bg-gray-500 px-8 py-3 font-semibold text-white"
                >
                  انصراف
                </button>
              )}

            </div>

          </div>

        </section>
        )}

        {/* =================================================
            PRODUCTS
        ================================================= */}

        {activeSection === "products" && (
        <section className="mt-12">

          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#eee6d8] bg-white p-4 md:flex-row">
            <input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="جستجوی نام یا اسلاگ محصول..." className="min-w-0 flex-1 rounded-xl border border-[#e8dfd0] bg-[#fcfbf8] px-4 py-3 outline-none focus:border-[var(--shine-gold)]" />
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded-xl border border-[#e8dfd0] bg-[#fcfbf8] px-4 py-3 outline-none">
              <option value="">همه دسته‌بندی‌ها</option>
              {categories.map((cat) => <option key={cat.id} value={cat.slug}>{cat.name}</option>)}
            </select>
            <button type="button" onClick={() => navigate("new-product", categoryFilter)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--shine-gold)] px-5 py-3 font-bold text-white"><Plus size={17} /> افزودن محصول</button>
          </div>

          <h2 className="mb-5 text-xl font-black">
            {categoryFilter ? `محصولات ${categories.find((cat) => cat.slug === categoryFilter)?.name || "دسته"}` : "فهرست محصولات"}
          </h2>

          {(() => {
            const filteredProducts = products.filter((item) => {
              const matchesCategory = !categoryFilter || item.category === categoryFilter;
              const query = productSearch.trim().toLocaleLowerCase();
              const matchesSearch = !query || `${item.name} ${item.slug} ${item.description}`.toLocaleLowerCase().includes(query);
              return matchesCategory && matchesSearch;
            });
            return filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed bg-white p-10 text-center text-gray-500">محصولی با این مشخصات پیدا نشد.</div>
            ) : (
              <div className="space-y-4">
                {filteredProducts.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-[#eee6d8] bg-white p-5 shadow-sm">
                    <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

                      <div className="flex items-center gap-4">

                        <img
                          src={normalizeImageSrc(
                            item.cover,
                            DEFAULT_COVER
                          )}
                          alt={item.name}
                          className="h-20 w-20 rounded-xl object-cover"
                          onError={(e) => { e.currentTarget.src = DEFAULT_COVER; }}
                        />

                        <button type="button" onClick={() => editProduct(item)} className="text-right">

                          <h3 className="text-lg font-bold">
                            {item.name}
                          </h3>

                          <p className="text-sm text-gray-500">
                            دسته: {categories.find((cat) => cat.slug === item.category)?.name || item.category}
                          </p>

                          <p className="text-sm text-gray-500">
                            اسلاگ: {item.slug}
                          </p>

                          <p className="mt-2 font-bold text-[var(--shine-gold)]">
                            {formatProductPrice(item.price)} تومان
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            {item.images?.length || 0} عکس · {isProductAvailable(item) ? "موجود" : "ناموجود"}
                          </p>

                        </button>

                      </div>

                      <div className="flex gap-3">

                        <button
                          type="button"
                          onClick={() => editProduct(item)}
                          className="rounded-xl bg-[#f4eddf] px-5 py-2 font-semibold text-[#8a6d36]"
                        >
                          ویرایش محصول
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteProduct(item.id)}
                          className="rounded-xl bg-red-50 px-5 py-2 font-semibold text-red-700"
                        >
                          حذف
                        </button>

                      </div>

                    </div>

                    {item.images && item.images.length > 0 && (
                      <div className="mt-5 border-t pt-5">
                        <p className="mb-3 text-sm font-semibold">تصاویر محصول</p>
                        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-8">
                          {item.images.map((image, index) => <img key={`${image}-${index}`} src={normalizeImageSrc(image, DEFAULT_COVER)} alt={`${item.name}-${index + 1}`} className="aspect-square w-full rounded-xl object-cover" onError={(e) => { e.currentTarget.src = DEFAULT_COVER; }} />)}
                        </div>
                      </div>
                    )}

                  </div>
                ))}
              </div>
            );
          })()}

          {false && (products.length ===
          0 ? (
            <div className="rounded-2xl border bg-gray-50 p-8 text-center text-gray-500">
              هنوز محصولی ثبت نشده است.
            </div>
          ) : (
            <div className="space-y-4">

              {products.map(
                (item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border bg-gray-50 p-5"
                  >

                    <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

                      <div className="flex items-center gap-4">

                        <img
                          src={normalizeImageSrc(
                            item.cover,
                            DEFAULT_COVER
                          )}
                          alt={item.name}
                          className="h-20 w-20 rounded-xl object-cover"
                          onError={(
                            e
                          ) => {
                            e.currentTarget.src =
                              DEFAULT_COVER;
                          }}
                        />

                        <div>

                          <h3 className="text-xl font-bold">
                            {item.name}
                          </h3>

                          <p className="text-sm text-gray-500">
                            دسته:{" "}
                            {item.category}
                          </p>

                          <p className="text-sm text-gray-500">
                            اسلاگ:{" "}
                            {item.slug}
                          </p>

                          <p className="mt-2 font-bold text-[var(--shine-gold)]">
                            {formatProductPrice(item.price)} تومان
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            {item.images?.length ||
                              0}{" "}
                            عکس
                          </p>

                        </div>

                      </div>

                      <div className="flex gap-3">

                        <button
                          type="button"
                          onClick={() =>
                            editProduct(
                              item
                            )
                          }
                          className="rounded-xl bg-blue-500 px-5 py-2 font-semibold text-white"
                        >
                          ویرایش
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            deleteProduct(
                              item.id
                            )
                          }
                          className="rounded-xl bg-red-500 px-5 py-2 font-semibold text-white"
                        >
                          حذف
                        </button>

                      </div>

                    </div>

                    {/* PRODUCT GALLERY PREVIEW */}

                    {item.images &&
                      item.images.length >
                        0 && (
                        <div className="mt-5 border-t pt-5">

                          <p className="mb-3 text-sm font-semibold">
                            تصاویر محصول
                          </p>

                          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-8">

                            {item.images.map(
                              (
                                image,
                                index
                              ) => (
                                <img
                                  key={
                                    `${image}-${index}`
                                  }
                                  src={normalizeImageSrc(
                                    image,
                                    DEFAULT_COVER
                                  )}
                                  alt={`${item.name}-${index + 1}`}
                                  className="aspect-square w-full rounded-xl object-cover"
                                  onError={(
                                    e
                                  ) => {
                                    e.currentTarget.src =
                                      DEFAULT_COVER;
                                  }}
                                />
                              )
                            )}

                          </div>

                        </div>
                      )}

                  </div>
                )
              )}

            </div>
          ))}

        </section>

        )}

      </div>
    </main>
  );
}