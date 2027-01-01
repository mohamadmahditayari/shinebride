import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperienceAddToCart, ExperienceProductGallery } from "@/components/experience/ExperienceCatalog";
import styles from "@/components/experience/experience.module.css";
import { formatProductPrice } from "@/lib/price";
import { getExperienceProduct } from "../../../data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Props = {
  params: Promise<{ category: string; slug: string }>;
};

export default async function ExperienceProductPage({ params }: Props) {
  const { category, slug } = await params;
  const result = await getExperienceProduct(category, slug);

  if (!result.unavailable && !result.product) notFound();

  return (
    <main className={styles.contentPage} id="top">
      <div className={styles.detailBreadcrumbs}>
        <Link href="/experience">خانه</Link><span>／</span>
        <Link href="/experience/products">محصولات</Link><span>／</span>
        <Link href={`/experience/products/${encodeURIComponent(category)}`}>{category}</Link>
      </div>

      {result.unavailable ? (
        <p className={styles.emptyState} role="status">دریافت اطلاعات محصول ممکن نشد. لطفاً دوباره تلاش کنید.</p>
      ) : result.product ? (
        <article className={styles.productDetail}>
          <ExperienceProductGallery product={result.product} />
          <div className={styles.productDetailsCopy}>
            <p className={styles.eyebrow}><span /> ShineBride collection</p>
            <Link href={`/experience/products/${encodeURIComponent(result.product.category)}`} className={styles.productCategoryLink}>{result.product.category}</Link>
            <h1>{result.product.name}</h1>
            <p className={styles.detailPrice}><bdi>{formatProductPrice(result.product.price)}</bdi><span>تومان</span></p>
            {result.product.description ? <p className={styles.detailDescription}>{result.product.description}</p> : null}
            <ExperienceAddToCart product={result.product} />
            <Link href="/experience/cart" className={styles.detailCartLink}>رفتن به سبد خرید <span aria-hidden="true">←</span></Link>
            <a href="https://wa.me/989011322245" target="_blank" rel="noopener noreferrer" className={styles.whatsappLink}>سفارش از واتساپ</a>
            <p className={styles.shippingNote}>هزینه ارسال به‌صورت پس‌کرایه محاسبه می‌شود.</p>
          </div>
        </article>
      ) : null}
    </main>
  );
}
