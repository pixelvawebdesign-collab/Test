import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Pixelva Frontend Lab", description: "A component-driven frontend workspace for Pixelva." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="fa" dir="rtl"><body>{children}</body></html>; }
