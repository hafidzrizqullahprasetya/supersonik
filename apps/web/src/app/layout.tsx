import type { Metadata, Viewport } from "next";
import { Anton, DM_Sans, DM_Serif_Display } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

const dmSerif = DM_Serif_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-dm-serif",
  display: "swap",
});

const dmSans = DM_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://chant-civilion.vercel.app"),
  title: "CIVILION 1949 | Katalog Chant Teknik Sipil UGM",
  description:
    "CIVILION 1949, official supporter komunitas Teknik Sipil dan Lingkungan UGM. Dengarkan audio dan baca lirik chant resmi tribun.",
  icons: {
    icon: "/assets/images/logo-civilion.jpg",
  },
  openGraph: {
    title: "CIVILION 1949 | Katalog Chant Teknik Sipil UGM",
    description:
      "Koleksi chant resmi, audio tribun, dan lirik CIVILION 1949 Teknik Sipil dan Lingkungan UGM.",
    type: "website",
    locale: "id_ID",
    images: [
      { url: "/assets/images/hero-bg.webp", width: 1200, height: 630, alt: "CIVILION 1949" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${anton.variable} ${dmSerif.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
