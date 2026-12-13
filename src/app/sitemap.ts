import type { MetadataRoute } from "next";
import {
  getStorefrontCategories,
  getStorefrontCollections,
  getStorefrontProducts,
  getStorefrontSettings,
} from "@/lib/services/storefront";

const BASE_URL = "https://donku.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, collections, products, settings] = await Promise.all([
    getStorefrontCategories(),
    getStorefrontCollections(),
    getStorefrontProducts(),
    getStorefrontSettings(),
  ]);

  const staticRoutes = [
    "",
    "/categories/all",
    "/categories/new-arrivals",
    "/categories/bestsellers",
  ].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: "2026-12-13",
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  const categoryRoutes = categories.map((c) => ({
    url: `${BASE_URL}/categories/${c.slug}`,
    lastModified: "2026-12-13",
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const collectionRoutes = collections.map((c) => ({
    url: `${BASE_URL}/collections/${c.slug}`,
    lastModified: "2026-12-13",
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const productRoutes = products.map((p) => ({
    url: `${BASE_URL}/products/${p.slug}`,
    lastModified: p.createdAt,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const infoRoutes = Object.keys(settings.infoPages).map((slug) => ({
    url: `${BASE_URL}/info/${slug}`,
    lastModified: "2026-12-13",
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...collectionRoutes,
    ...productRoutes,
    ...infoRoutes,
  ];
}
