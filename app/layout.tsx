import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./scales.css";
import { siteUrl } from "@/lib/site";
import { GrungeTextureProvider } from "@/components/GrungeTexture";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "شرکت پتروپالایش کنگان (KPRC)",
    template: "%s | پتروپالایش کنگان",
  },
  description:
    "پورتال رسمی شرکت پتروپالایش کنگان (سهامی خاص) — بزرگ‌ترین طرح استحصال اتان و تکمیل زنجیره ارزش گاز در منطقه ویژه اقتصادی انرژی پارس.",
  icons: { icon: "/images/logo.png" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "شرکت پتروپالایش کنگان",
    title: "شرکت پتروپالایش کنگان (KPRC)",
    description:
      "پورتال رسمی شرکت پتروپالایش کنگان (سهامی خاص) — اخبار، مناقصات، فرصت‌های شغلی و خدمات الکترونیک.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa-IR" dir="rtl" suppressHydrationWarning>
      <body>
        <GrungeTextureProvider />
        <div className="flex flex-col min-h-screen w-full">{children}</div>
      </body>
    </html>
  );
}
