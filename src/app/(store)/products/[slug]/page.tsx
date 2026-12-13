import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getStorefrontProductBySlug,
  getStorefrontProducts,
} from "@/lib/services/storefront";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getStorefrontProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };

  return {
    title: product.name,
    description: `${product.name} — ${product.subtitle}. ${product.description}`,
    openGraph: {
      title: `${product.name} | DONKU`,
      description: product.subtitle,
      images: [{ url: product.images[0] }],
    },
  };
}

async function ProductContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const allProducts = await getStorefrontProducts();
  const product = allProducts.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  const sameCatOrCol = allProducts.filter(
    (p) =>
      p.id !== product.id &&
      (p.category === product.category || p.collection === product.collection)
  );
  const others = allProducts.filter(
    (p) => p.id !== product.id && !sameCatOrCol.includes(p)
  );
  const related = [...sameCatOrCol, ...others].slice(0, 4);

  return <ProductDetailClient product={product} relatedProducts={related} />;
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="min-h-[70vh] bg-neutral-50 animate-pulse" />}
    >
      <ProductContent params={params} />
    </Suspense>
  );
}
