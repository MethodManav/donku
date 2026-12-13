"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const SPECS = [
  { metric: "500 GSM", label: "Custom French Terry" },
  { metric: "260 GSM", label: "Suvin-Blend Jersey" },
  { metric: "14 OZ", label: "Shuttle-Loomed Denim" },
  { metric: "24–48H", label: "Mumbai Studio Dispatch" },
];

interface BrandStorySectionProps {
  story?: {
    eyebrow: string;
    headline: string;
    bodyPrimary: string;
    bodySecondary: string;
    image: string;
    badgeText: string;
  };
}

export function BrandStorySection({ story }: BrandStorySectionProps) {
  const content = story ?? {
    eyebrow: "Brand Identity · Built Different",
    headline: "Engineered Weight. Unapologetic Form.",
    bodyPrimary:
      "DONKU was founded on an obsession with tactile permanence. Every silhouette starts from custom-knitted Indian organic cotton yarns, calibrated down to collar rib recovery, shoulder drop angle, and pigment wash patina.",
    bodySecondary:
      "We reject disposable fast fashion. Our drops are produced in measured runs designed to anchor your wardrobe across years—not weeks.",
    image: "/images/col-monolith-heavy.jpg",
    badgeText: "Atelier Mumbai · Est. India",
  };

  return (
    <section className="bg-[#0A0A0A] text-white">
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-neutral-900">
              <Image
                src={content.image}
                alt="DONKU craftsmanship and architectural silhouettes"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 border border-white/25 bg-black/55 px-4 py-2 backdrop-blur-md">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-200">
                  {content.badgeText}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-neutral-400">
              {content.eyebrow}
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold uppercase leading-[1.02] tracking-tight text-white sm:text-4xl lg:text-5xl">
              {content.headline}
            </h2>

            <p className="mt-6 text-sm leading-relaxed text-neutral-300 sm:text-base">
              {content.bodyPrimary}
            </p>
            {content.bodySecondary && (
              <p className="mt-4 text-sm leading-relaxed text-neutral-400">
                {content.bodySecondary}
              </p>
            )}

            <div className="mt-10 grid grid-cols-2 gap-6 border-y border-neutral-800 py-7 sm:grid-cols-4">
              {SPECS.map((item) => (
                <div key={item.metric}>
                  <p className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-white">
                    {item.metric}
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-neutral-400">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/info/about">
                <Button variant="outlineLight" size="lg">
                  <span>Read Our Story</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/collections/concrete-echoes">
                <Button
                  variant="ghost"
                  size="lg"
                  className="text-neutral-300 hover:bg-neutral-900 hover:text-white"
                >
                  Explore AW26 Lookbook
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
