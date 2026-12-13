import type { Metadata } from "next";
import { Space_Grotesk, Syne, Geist_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://donku.in"),
  title: {
    default: "DONKU — Built Different | Made To Last · Premium Indian Streetwear",
    template: "%s | DONKU",
  },
  description:
    "DONKU is an architectural Indian luxury streetwear label crafting 500 GSM French terry hoodies, 260 GSM boxy tees, wide-leg selvedge denim, and utility outerwear.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://donku.in",
    siteName: "DONKU",
    title: "DONKU — Built Different | Made To Last",
    description:
      "Architectural streetwear engineered in India. Shop Concrete Echoes AW26, Monolith 500 GSM fleece, and Raw Atelier denim.",
    images: [
      {
        url: "/images/hero-1.jpg",
        width: 1280,
        height: 720,
        alt: "DONKU Concrete Echoes Campaign",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${syne.variable} ${geistMono.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col antialiased">{children}</body>
    </html>
  );
}
