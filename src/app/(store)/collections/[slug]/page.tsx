import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getStorefrontCollections,
  getStorefrontProducts,
} from "@/lib/services/storefront";
import { ProductListingView } from "@/components/catalog/ProductListingView";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const collections = await getStorefrontCollections();
  const col = collections.find((c) => c.slug === slug);
  if (!col) return { title: "Collection Not Found" };

  return {
    title: col.name,
    description: col.description,
    openGraph: {
      title: `${col.name} | DONKU`,
      description: col.description,
      images: [{ url: col.image }],
    },
  };
}

async function CollectionContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [collections, allProducts] = await Promise.all([
    getStorefrontCollections(),
    getStorefrontProducts(),
  ]);

  const collection = collections.find((c) => c.slug === slug);
  if (!collection) {
    notFound();
  }

  const products = allProducts.filter((p) => p.collection === collection.slug);

  return (
    <div>
      <section className="relative overflow-hidden bg-neutral-950 text-white">
        <div className="relative h-[44vh] min-h-[340px] max-h-[520px] w-full">
          <Image
            src={collection.heroImage}
            alt={collection.name}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/25" />

          <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-4 pb-10 sm:px-6 lg:px-10 lg:pb-14">
            <nav
              aria-label="Breadcrumb"
              className="mb-4 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-300"
            >
              <Link href="/" className="hover:text-white">
                Home
              </Link>
              <span>/</span>
              <span>Collections</span>
              <span>/</span>
              <span className="text-white">{collection.name}</span>
            </nav>

            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-neutral-300">
              {collection.season}
            </p>
            <h1 className="mt-1.5 font-[family-name:var(--font-display)] text-3xl font-bold uppercase tracking-tight sm:text-5xl">
              {collection.name}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-200">
              {collection.description}
            </p>
          </div>
        </div>
      </section>

      <ProductListingView products={products} showCategoryFilter={true} />
    </div>
  );
}

export default function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="min-h-[60vh] bg-neutral-100 animate-pulse" />}
    >
      <CollectionContent params={params} />
    </Suspense>
  );
}
