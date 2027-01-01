import Link from "next/link";
import { ExperienceCategoryGrid, ExperienceProductGrid } from "@/components/experience/ExperienceCatalog";
import styles from "@/components/experience/experience.module.css";
import { getExperienceCategories, getExperienceProducts } from "../data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Props = {
  searchParams?: Promise<{ q?: string }>;
};

export default async function ExperienceProductsPage({ searchParams }: Props) {
  const query = (await searchParams)?.q?.trim() || "";
  const [categoryResult, productResult] = await Promise.all([
    getExperienceCategories(),
    getExperienceProducts({ search: query }),
  ]);

  return (
    <main className={styles.contentPage} id="top">
      <section className={styles.pageHero}>
        <p className={styles.eyebrow}><span /> کالکشن ShineBride</p>
        <h1>{query ? "نتایج جست‌وجو" : "دسته‌بندی و محصولات"}</h1>
        {query && <p className={styles.pageIntro}>نتایج برای «{query}»</p>}
        <form action="/experience/products" method="get" className={styles.catalogSearch} role="search">
          <label className={styles.visuallyHidden} htmlFor="catalog-search">جستجوی محصولات</label>
          <input id="catalog-search" type="search" name="q" defaultValue={query} placeholder="نام محصول یا دسته‌بندی..." />
          <button type="submit">جستجو</button>
        </form>
      </section>

      {!query && (
        <section className={styles.catalogSection} aria-labelledby="all-categories-heading">
          <div className={styles.sectionHeader}>
            <div><p className={styles.eyebrow}><span /> کشف مجموعه</p><h2 id="all-categories-heading">دسته‌بندی‌ها</h2></div>
          </div>
          {categoryResult.unavailable ? (
            <p className={styles.emptyState} role="status">دریافت دسته‌بندی‌ها از فروشگاه ممکن نشد. لطفاً دوباره تلاش کنید.</p>
          ) : categoryResult.items.length > 0 ? (
            <ExperienceCategoryGrid categories={categoryResult.items} />
          ) : (
            <p className={styles.emptyState} role="status">دسته‌بندی‌ای برای نمایش وجود ندارد.</p>
          )}
        </section>
      )}

      <section className={styles.catalogSection} aria-labelledby="all-products-heading">
        <div className={styles.sectionHeader}>
          <div><p className={styles.eyebrow}><span /> از میان محصولات واقعی فروشگاه</p><h2 id="all-products-heading">{query ? "محصولات پیدا شده" : "همه محصولات"}</h2></div>
          <Link href="/experience/cart" className={styles.sectionLink}>مشاهده سبد خرید <span aria-hidden="true">←</span></Link>
        </div>
        {productResult.unavailable ? (
          <p className={styles.emptyState} role="status">دریافت محصولات از فروشگاه ممکن نشد. لطفاً دوباره تلاش کنید.</p>
        ) : productResult.items.length > 0 ? (
          <ExperienceProductGrid products={productResult.items} />
        ) : (
          <p className={styles.emptyState} role="status">{query ? "محصولی مطابق این جست‌وجو پیدا نشد." : "در حال حاضر محصولی برای نمایش وجود ندارد."}</p>
        )}
      </section>
    </main>
  );
}
