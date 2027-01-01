import Link from "next/link";
import styles from "@/components/experience/experience.module.css";

export default function ExperienceContactPage() {
  return (
    <main className={styles.contentPage} id="top">
      <section className={styles.contactHero}>
        <p className={styles.eyebrow}><span /> ارتباط با ShineBride</p>
        <h1>در کنار شماییم</h1>
        <p>برای راهنمایی درباره محصولات و سفارش، از راه‌های ارتباطی زیر با ما در تماس باشید.</p>
      </section>
      <section className={styles.contactGrid} aria-label="راه‌های ارتباط با فروشگاه">
        <a href="tel:09011322245" className={styles.contactCard}>
          <span className={styles.contactIcon} aria-hidden="true">⌕</span>
          <h2>تماس مستقیم</h2>
          <bdi dir="ltr">۰۹۰۱۱۳۲۲۲۴۵</bdi>
          <span>تماس تلفنی با فروشگاه</span>
        </a>
        <a href="https://instagram.com/shine._bride" target="_blank" rel="noopener noreferrer" className={styles.contactCard}>
          <span className={styles.contactIcon} aria-hidden="true">◎</span>
          <h2>اینستاگرام</h2>
          <bdi dir="ltr">@shine._bride</bdi>
          <span>ما را در اینستاگرام دنبال کنید</span>
        </a>
        <a href="https://wa.me/989011322245" target="_blank" rel="noopener noreferrer" className={styles.contactCard}>
          <span className={styles.contactIcon} aria-hidden="true">✧</span>
          <h2>واتساپ</h2>
          <bdi dir="ltr">09011322245</bdi>
          <span>ارتباط و پیگیری سفارش</span>
        </a>
      </section>
      <div className={styles.contactFootnote}><span>تهران، ایران · ارسال به سراسر ایران</span><Link href="/experience/products">بازگشت به محصولات <span aria-hidden="true">←</span></Link></div>
    </main>
  );
}
