import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperienceProductGrid } from "@/components/experience/ExperienceCatalog";
import styles from "@/components/experience/experience.module.css";
import { getExperienceCategory, getExperienceProducts } from "../../data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Props = {
  params: Promise<{ category: string }>;
  searchParams?: Promise<{ q?: string }>;
};

export default async function ExperienceCategoryPage({ params, searchParams }: Props) {
  const { category: slug } = await params;
  const query = (await searchParams)?.q?.trim() || "";
  const [categoryResult, productResult] = await Promise.all([
    getExperienceCategory(slug),
    getExperienceProducts({ category: slug, search: query }),
  ]);

  if (!categoryResult.unavailable && !categoryResult.category) notFound();
  const category = categoryResult.category;

  return (
    <main className={styles.contentPage} id="top">
      <section className={styles.pageHero}>
        <Link href="/experience/products" className={styles.breadcrumb}>محصولات <span aria-hidden="true">←</span> دسته‌بندی‌ها</Link>
        <p className={styles.eyebrow}><span /> مجموعه ShineBride</p>
        <h1>{category?.name || "دسته‌بندی محصولات"}</h1>
        <form action={`/experience/products/${encodeURIComponent(slug)}`} method="get" className={styles.catalogSearch} role="search">
          <label className={styles.visuallyHidden} htmlFor="category-search">جستجو در این دسته‌بندی</label>
          <input id="category-search" type="search" name="q" defaultValue={query} placeholder="جستجو در این دسته‌بندی..." />
          <button type="submit">جستجو</button>
        </form>
      </section>

      <section className={styles.catalogSection} aria-labelledby="category-products-heading">
        <div className={styles.sectionHeader}>
          <div><p className={styles.eyebrow}><span /> محصولات موجود</p><h2 id="category-products-heading">{query ? "نتایج دسته‌بندی" : "محصولات این دسته"}</h2></div>
          <Link href="/experience/products" className={styles.sectionLink}>همه محصولات <span aria-hidden="true">←</span></Link>
        </div>
        {categoryResult.unavailable || productResult.unavailable ? (
          <p className={styles.emptyState} role="status">دریافت این دسته‌بندی در حال حاضر ممکن نیست. لطفاً دوباره تلاش کنید.</p>
        ) : productResult.items.length > 0 ? (
          <ExperienceProductGrid products={productResult.items} />
        ) : (
          <p className={styles.emptyState} role="status">{query ? "محصولی با این عبارت در دسته‌بندی پیدا نشد." : "در حال حاضر محصولی در این دسته‌بندی وجود ندارد."}</p>
        )}
      </section>
    </main>
  );
}
