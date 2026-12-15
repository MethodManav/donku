import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  getStorefrontCategories,
  getStorefrontCollections,
  getStorefrontProducts,
  getStorefrontSettings,
} from "@/lib/services/storefront";
import { getAdminSession } from "@/lib/auth/session";
import { HeroSection } from "@/components/home/HeroSection";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { LatestDropsCarousel } from "@/components/home/LatestDropsCarousel";
import { FeaturedCollections } from "@/components/home/FeaturedCollections";
import { BestsellersGrid } from "@/components/home/BestsellersGrid";
import { BrandStorySection } from "@/components/home/BrandStorySection";
import { NewsletterSection } from "@/components/home/NewsletterSection";

async function HomeContent({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const sp = await searchParams;
  const wantsPreview = sp.preview === "1";
  let useDraft = false;
  if (wantsPreview) {
    await connection();
    const adminSession = await getAdminSession();
    useDraft = Boolean(adminSession);
  }

  const [products, categories, collections, settings] = await Promise.all([
    getStorefrontProducts(),
    getStorefrontCategories(),
    getStorefrontCollections(),
    getStorefrontSettings(useDraft),
  ]);

  const latestDrops = products.filter((p) => p.isNewArrival);
  const bestsellers = products.filter((p) => p.isBestseller);

  const sectionOrder =
    settings.homepageLayout.sections.length > 0
      ? [...settings.homepageLayout.sections].sort((a, b) => a.order - b.order)
      : [
          { id: "hero" as const, label: "Hero", visible: true, order: 1 },
          { id: "categories" as const, label: "Categories", visible: true, order: 2 },
          { id: "latest_drops" as const, label: "Latest Drops", visible: true, order: 3 },
          { id: "featured_collections" as const, label: "Featured Collections", visible: true, order: 4 },
          { id: "bestsellers" as const, label: "Bestsellers", visible: true, order: 5 },
          { id: "brand_story" as const, label: "Brand Story", visible: true, order: 6 },
          { id: "newsletter" as const, label: "Newsletter", visible: true, order: 7 },
        ];

  const featuredSlugSet = new Set(
    settings.homepageLayout.featuredCollectionSlugs
  );
  const displayCollections =
    featuredSlugSet.size > 0
      ? collections.filter((c) => featuredSlugSet.has(c.slug))
      : collections;

  return (
    <>
      {useDraft && (
        <div className="bg-amber-400 px-4 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-950">
          Draft Preview Mode Active — Unpublished storefront edits visible only to staff.{" "}
          <Link href="/admin/storefront" className="underline ml-2">
            Return to Storefront CMS
          </Link>
        </div>
      )}
      {sectionOrder.map((sec) => {
        if (!sec.visible) return null;
        switch (sec.id) {
          case "hero":
            return (
              <HeroSection key="hero" campaigns={settings.heroCampaigns} />
            );
          case "categories":
            return <CategoryGrid key="categories" categories={categories} />;
          case "latest_drops":
            return (
              <LatestDropsCarousel
                key="latest_drops"
                products={latestDrops.length > 0 ? latestDrops : products.slice(0, 8)}
              />
            );
          case "featured_collections":
            return (
              <FeaturedCollections
                key="featured_collections"
                collections={
                  displayCollections.length > 0 ? displayCollections : collections
                }
              />
            );
          case "bestsellers":
            return (
              <BestsellersGrid
                key="bestsellers"
                products={bestsellers.length > 0 ? bestsellers : products.slice(0, 8)}
              />
            );
          case "brand_story":
            return (
              <BrandStorySection
                key="brand_story"
                story={settings.homepageLayout.brandStory}
              />
            );
          case "newsletter":
            return <NewsletterSection key="newsletter" />;
          default:
            return null;
        }
      })}
    </>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] bg-neutral-100 animate-pulse" />
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
