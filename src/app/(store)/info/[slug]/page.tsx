import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefrontSettings } from "@/lib/services/storefront";
import { INFO_PAGES } from "@/data/policies";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const settings = await getStorefrontSettings();
  const page = settings.infoPages[slug] ?? INFO_PAGES[slug];
  if (!page) return { title: "Information" };

  return {
    title: page.title,
    description: page.subtitle,
  };
}

async function InfoContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const settings = await getStorefrontSettings();
  const page = settings.infoPages[slug] ?? INFO_PAGES[slug];

  if (!page) {
    notFound();
  }

  return (
    <div className="bg-white">
      <div className="border-b border-neutral-200 bg-[#FAF9F7]">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-500"
          >
            <Link href="/" className="hover:text-neutral-950">
              Home
            </Link>
            <span>/</span>
            <span className="text-neutral-950">{page.title}</span>
          </nav>

          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            {page.eyebrow}
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold uppercase tracking-tight text-neutral-950 sm:text-4xl">
            {page.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-600">
            {page.subtitle}
          </p>
          <p className="mt-4 text-[11px] uppercase tracking-[0.16em] text-neutral-400">
            {page.updatedAt}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="space-y-10">
          {page.sections.map((section) => (
            <section
              key={section.heading}
              className="border-b border-neutral-200 pb-8 last:border-b-0"
            >
              <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-neutral-950">
                {section.heading}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-neutral-600">
                {section.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function InfoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="min-h-[60vh] bg-neutral-50 animate-pulse" />}
    >
      <InfoContent params={params} />
    </Suspense>
  );
}
