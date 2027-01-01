import Image from "next/image";
import Link from "next/link";
import styles from "@/components/experience/experience.module.css";

export default function ExperienceAboutPage() {
  return (
    <main className={styles.contentPage} id="top">
      <section className={styles.aboutHero}>
        <div className={styles.aboutLogoWrap}><Image src="/images/logo.png" alt="لوگوی ShineBride" width={190} height={250} priority className={styles.aboutLogo} /></div>
        <div>
          <p className={styles.eyebrow}><span /> داستان ShineBride</p>
          <h1>زیباییِ ماندگار،<br /><em>برای لحظه‌های شما</em></h1>
          <p>با عشق و هنر، زیباترین لحظات زندگیتان را ماندگار می‌کنیم. ShineBride مجموعه‌ای از اکسسوری عروس و هدیه‌هایی با طراحی خاص است.</p>
          <Link href="/experience/products" className={styles.primaryButton}>دیدن مجموعه <span aria-hidden="true">←</span></Link>
        </div>
      </section>
      <section className={styles.aboutValues}>
        <article><span>۰۱</span><h2>ظرافت در جزئیات</h2><p>انتخاب و طراحی محصولاتی برای کامل‌کردن لحظه‌های به‌یادماندنی.</p></article>
        <article><span>۰۲</span><h2>انتخاب آگاهانه</h2><p>مشاهده نام، تصویر و قیمت محصولات موجود در فروشگاه.</p></article>
        <article><span>۰۳</span><h2>همراه لحظه‌های خاص</h2><p>از انتخاب محصول تا ثبت سفارش، همراه شما هستیم.</p></article>
      </section>
    </main>
  );
}
