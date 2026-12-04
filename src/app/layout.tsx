import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

const title = `${BRAND.name}: turn photos into halftone art`;

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title,
  description: BRAND.description,
  applicationName: BRAND.name,
  keywords: ["halftone", "dot screen", "image editor", "photo effect", "print", "risograph", "WebGL"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: BRAND.name,
    title,
    description: BRAND.description,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title, description: BRAND.description },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: BRAND.ground,
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
