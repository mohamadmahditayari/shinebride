"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const ownsStorefrontChrome =
    pathname === "/" || pathname === "/experience" || pathname.startsWith("/experience/");

  return (
    <>
      {!isAdmin && !ownsStorefrontChrome && <Navbar />}
      <div className="min-h-screen">{children}</div>
      {!isAdmin && !ownsStorefrontChrome && <Footer />}
    </>
  );
}
