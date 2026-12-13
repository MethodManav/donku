import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getStorefrontCategories,
  getStorefrontProducts,
} from "@/lib/services/storefront";
import { ProductListingView } from "@/components/catalog/ProductListingView";

const SPECIAL_TITLES: Record<
  string,
  { title: string; eyebrow: string; description: string }
> = {
  all: {
    title: "All Pieces",
    eyebrow: "Complete Archive",
    description:
      "Browse every heavyweight jersey tee, 500 GSM French terry hoodie, utility cargo, and raw selvedge silhouette engineered by DONKU.",
  },
  "new-arrivals": {
    title: "New Arrivals",
    eyebrow: "Drop 04 · Just Landed",
    description:
      "Fresh seasonal silhouettes cut from custom-milled Indian organic cotton and technical Japanese-inspired twill.",
  },
  bestsellers: {
    title: "Bestsellers",
    eyebrow: "Community Icons",
    description:
      "Our highest-demand signature pieces, restocked in measured runs.",
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const special = SPECIAL_TITLES[slug];
  const categories = await getStorefrontCategories();
  const category = categories.find((c) => c.slug === slug);

  if (!special && !category) {
    return { title: "Category Not Found" };
  }

  const title = special ? special.title : category!.name;
  const description = special
    ? special.description
    : `${category!.name} — ${category!.tagline}. Shop luxury Indian streetwear by DONKU.`;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | DONKU`,
      description,
      images: category
        ? [{ url: category.image }]
        : [{ url: "/images/hero-1.jpg" }],
    },
  };
}

async function CategoryContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [categories, allProducts] = await Promise.all([
    getStorefrontCategories(),
    getStorefrontProducts(),
  ]);

  const special = SPECIAL_TITLES[slug];
  const category = categories.find((c) => c.slug === slug);

  if (!special && !category) {
    notFound();
  }

  const products =
    slug === "all"
      ? allProducts
      : slug === "new-arrivals"
        ? allProducts.filter((p) => p.isNewArrival)
        : slug === "bestsellers"
          ? allProducts.filter((p) => p.isBestseller)
          : allProducts.filter((p) => p.category === slug);

  const title = special ? special.title : category!.name;
  const eyebrow = special ? special.eyebrow : category!.tagline;
  const description = special
    ? special.description
    : `Architectural ${category!.name.toLowerCase()} engineered with heavyweight fabrics and signature DONKU proportions.`;

  const isMultiCategory =
    slug === "all" || slug === "new-arrivals" || slug === "bestsellers";

  return (
    <div>
      <section className="border-b border-neutral-200 bg-[#FAF9F7]">
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-500"
          >
            <Link href="/" className="hover:text-neutral-950">
              Home
            </Link>
            <span>/</span>
            <span className="text-neutral-950">{title}</span>
          </nav>

          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            {eyebrow}
          </p>
          <h1 className="mt-1.5 font-[family-name:var(--font-display)] text-3xl font-bold uppercase tracking-tight text-neutral-950 sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-600">
            {description}
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href="/categories/all"
              className={`border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                slug === "all"
                  ? "border-neutral-950 bg-neutral-950 text-white"
                  : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-950"
              }`}
            >
              All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className={`border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                  slug === cat.slug
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-950"
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ProductListingView
        products={products}
        showCategoryFilter={isMultiCategory}
      />
    </div>
  );
}

export default function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-6 py-16 animate-pulse">
          <div className="h-10 w-64 bg-neutral-200 mb-6" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="aspect-[3/4] bg-neutral-100" />
            ))}
          </div>
        </div>
      }
    >
      <CategoryContent params={params} />
    </Suspense>
  );
}
