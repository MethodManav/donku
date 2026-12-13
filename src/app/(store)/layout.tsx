import { Suspense } from "react";
import { StoreProvider } from "@/context/store-context";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { SearchModal } from "@/components/layout/SearchModal";
import { QuickViewModal } from "@/components/product/QuickViewModal";
import { ToastBanner } from "@/components/layout/ToastBanner";
import {
  getStorefrontCategories,
  getStorefrontCollections,
  getStorefrontSettings,
} from "@/lib/services/storefront";

async function StorefrontHeader() {
  const [categories, collections, settings] = await Promise.all([
    getStorefrontCategories(),
    getStorefrontCollections(),
    getStorefrontSettings(false),
  ]);

  return (
    <>
      <AnnouncementBar messages={settings.announcements} />
      <Header
        categories={categories}
        collections={collections}
        headerLinks={settings.navigation.headerLinks}
      />
    </>
  );
}

async function StorefrontFooter() {
  const [categories, settings] = await Promise.all([
    getStorefrontCategories(),
    getStorefrontSettings(false),
  ]);

  return <Footer categories={categories} navigation={settings.navigation} />;
}

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <StoreProvider>
      <Suspense
        fallback={
          <>
            <div className="h-8 bg-neutral-950" />
            <div className="h-16 sm:h-[74px] lg:h-[82px] border-b border-neutral-200 bg-white" />
          </>
        }
      >
        <StorefrontHeader />
      </Suspense>
      <main className="flex-1 bg-white text-neutral-950">{children}</main>
      <Suspense fallback={<div className="h-72 bg-[#0A0A0A]" />}>
        <StorefrontFooter />
      </Suspense>
      <CartDrawer />
      <SearchModal />
      <QuickViewModal />
      <ToastBanner />
    </StoreProvider>
  );
}
