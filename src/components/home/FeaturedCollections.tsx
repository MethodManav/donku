"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { COLLECTIONS as DEFAULT_COLLECTIONS } from "@/data/collections";
import type { CollectionInfo } from "@/types/store";
import { Button } from "@/components/ui/button";

interface FeaturedCollectionsProps {
  collections?: CollectionInfo[];
}

export function FeaturedCollections({
  collections = DEFAULT_COLLECTIONS,
}: FeaturedCollectionsProps) {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            Seasonal Capsules
          </p>
          <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-neutral-950 sm:text-3xl">
            Featured Collections
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-neutral-500 sm:text-right">
          Limited-batch capsules built around custom textile weights, raw
          monochrome washes, and intentional proportion.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
        {collections.map((col, idx) => (
          <motion.div
            key={col.slug}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration: 0.55,
              delay: idx * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="group relative aspect-[4/5] overflow-hidden bg-neutral-900 sm:aspect-[16/13]"
          >
            <Image
              src={col.image}
              alt={col.name}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />

            <div className="absolute inset-x-5 bottom-5 z-10 text-white sm:inset-x-8 sm:bottom-8">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-300">
                {col.season}
              </span>
              <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight sm:text-3xl">
                {col.name}
              </h3>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-neutral-200 sm:text-sm">
                {col.description}
              </p>
              <Link href={`/collections/${col.slug}`} className="mt-5 inline-block">
                <Button variant="outlineLight" size="md">
                  <span>Shop Collection</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
