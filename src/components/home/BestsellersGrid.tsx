"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";

interface BestsellersGridProps {
  products: Product[];
}

export function BestsellersGrid({ products }: BestsellersGridProps) {
  return (
    <section className="border-t border-neutral-200/80 bg-white py-14 lg:py-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
              Community Icons
            </p>
            <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-neutral-950 sm:text-3xl">
              Bestsellers
            </h2>
          </div>

          <Link
            href="/categories/bestsellers"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-950 hover:underline underline-offset-4"
          >
            <span>Shop All Bestsellers</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4">
          {products.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
