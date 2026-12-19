import type { Metadata } from "next";
import { StoreProvider } from "@/components/store/store-provider";
import { StoreMobileNavigation } from "@/components/layout/store-mobile-navigation";
import { CartDrawer } from "@/components/store/cart-drawer";
import { CompareTray } from "@/components/store/compare-tray";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { CinematicIntro } from "@/components/motion/cinematic-intro";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://pixelvawebdesign-collab.github.io/Test/"),
  icons: { icon: "/icon.svg" },
  title: {
    default: "NOVA — فروشگاه دیجیتال",
    template: "%s | NOVA",
  },
  description:
    "تجربه‌ای دقیق و مینیمال برای کشف محصولات دیجیتال، دستگاه‌های هوشمند و لوازم جانبی.",
  openGraph: {
    type: "website",
    siteName: "NOVA",
    title: "NOVA — Premium Digital Store",
    description:
      "کشف محصولات دیجیتال با تجربه‌ای متمایز، طراحی دقیق و ارائه‌ای شفاف.",
  },
  twitter: {
    card: "summary_large_image",
    title: "NOVA — Premium Digital Store",
    description:
      "کشف محصولات دیجیتال با تجربه‌ای متمایز، طراحی دقیق و ارائه‌ای شفاف.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <CinematicIntro />
        <ScrollProgress />
        <StoreProvider>
          {children}
          <StoreMobileNavigation />
          <CartDrawer />
          <CompareTray />
        </StoreProvider>
      </body>
    </html>
  );
}
