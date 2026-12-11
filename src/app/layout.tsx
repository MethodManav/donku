import type { Metadata } from "next";
import { Space_Grotesk, Syne, Geist_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/store-context";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { SearchModal } from "@/components/layout/SearchModal";
import { QuickViewModal } from "@/components/product/QuickViewModal";
import { ToastBanner } from "@/components/layout/ToastBanner";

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
  keywords: [
    "DONKU",
    "Indian streetwear",
    "luxury streetwear India",
    "oversized hoodies 500 GSM",
    "boxy t-shirts",
    "cargo pants India",
  ],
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
  twitter: {
    card: "summary_large_image",
    title: "DONKU — Built Different | Made To Last",
    description:
      "Architectural streetwear engineered in India. Shop heavyweight hoodies, boxy tees, and utility cargos.",
    images: ["/images/hero-1.jpg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${syne.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-white text-neutral-950 antialiased">
        <StoreProvider>
          <AnnouncementBar />
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <SearchModal />
          <QuickViewModal />
          <ToastBanner />
        </StoreProvider>
      </body>
    </html>
  );
}
