"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { CATEGORIES as DEFAULT_CATEGORIES } from "@/data/categories";
import type { CategoryInfo } from "@/types/store";

interface CategoryGridProps {
  categories?: CategoryInfo[];
}

export function CategoryGrid({
  categories = DEFAULT_CATEGORIES,
}: CategoryGridProps) {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            Curated Uniforms
          </p>
          <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-neutral-950 sm:text-3xl">
            Shop by Category
          </h2>
        </div>
        <Link
          href="/categories/all"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-950 hover:underline underline-offset-4"
        >
          <span>Explore Full Catalog</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {categories.map((category, idx) => (
          <motion.div
            key={category.slug}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration: 0.45,
              delay: Math.min(idx * 0.05, 0.25),
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <Link
              href={`/categories/${category.slug}`}
              className="group relative block aspect-[3/4] overflow-hidden bg-[#F4F3F0]"
            >
              <Image
                src={category.image}
                alt={category.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 25vw"
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent transition-opacity duration-300 group-hover:from-black/85" />
              <div className="absolute inset-x-3.5 bottom-3.5 flex items-end justify-between text-white sm:inset-x-4 sm:bottom-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-neutral-300">
                    {category.tagline}
                  </p>
                  <h3 className="mt-0.5 text-base font-semibold uppercase tracking-wider sm:text-lg">
                    {category.name}
                  </h3>
                </div>
                <span className="flex h-8 w-8 items-center justify-center border border-white/30 bg-white/10 backdrop-blur-sm transition-all duration-300 group-hover:bg-white group-hover:text-neutral-950">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
