import type { Metadata } from "next";
import { StoreProvider } from "@/components/store/store-provider";
import { AuthProvider } from "@/components/account/auth-provider";
import { StoreMobileNavigation } from "@/components/layout/store-mobile-navigation";
import { StoreHeader } from "@/components/layout/store-header";
import { StoreFooter } from "@/components/layout/store-footer";
import { CartDrawer } from "@/components/store/cart-drawer";
import { CompareTray } from "@/components/store/compare-tray";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { CinematicIntro } from "@/components/motion/cinematic-intro";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://pixelvawebdesign-collab.github.io/Test/"),
  icons: { icon: "icon.svg" },
  title: {
    default: "NOVA — فروشگاه تخصصی لوازم جانبی موبایل",
    template: "%s | NOVA",
  },
  description:
    "فروشگاه NOVA برای کشف و انتخاب دقیق لوازم جانبی موبایل؛ با اطلاعات روشن، تصاویر قابل ردیابی و تجربه خریدی ساده.",
  openGraph: {
    type: "website",
    siteName: "NOVA",
    title: "NOVA — Mobile Accessories",
    description:
      "کشف و انتخاب لوازم جانبی موبایل با تجربه‌ای دقیق و شفاف.",
  },
  twitter: {
    card: "summary_large_image",
    title: "NOVA — Mobile Accessories",
    description:
      "کشف و انتخاب لوازم جانبی موبایل با تجربه‌ای دقیق و شفاف.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body id="top">
        <CinematicIntro />
        <ScrollProgress />
        <StoreProvider>
          <AuthProvider>
          <a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a>
          <StoreHeader />
          <div id="main-content" className="main-content" tabIndex={-1}>
            {children}
          </div>
          <StoreFooter />
          <StoreMobileNavigation />
          <CartDrawer />
          <CompareTray />
          </AuthProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
