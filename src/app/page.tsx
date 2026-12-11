import { PRODUCTS } from "@/data/products";
import { HeroSection } from "@/components/home/HeroSection";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { LatestDropsCarousel } from "@/components/home/LatestDropsCarousel";
import { FeaturedCollections } from "@/components/home/FeaturedCollections";
import { BestsellersGrid } from "@/components/home/BestsellersGrid";
import { BrandStorySection } from "@/components/home/BrandStorySection";
import { NewsletterSection } from "@/components/home/NewsletterSection";

export default function HomePage() {
  const latestDrops = PRODUCTS.filter((p) => p.isNewArrival);
  const bestsellers = PRODUCTS.filter((p) => p.isBestseller);

  return (
    <>
      <HeroSection />
      <CategoryGrid />
      <LatestDropsCarousel products={latestDrops} />
      <FeaturedCollections />
      <BestsellersGrid products={bestsellers} />
      <BrandStorySection />
      <NewsletterSection />
    </>
  );
}
