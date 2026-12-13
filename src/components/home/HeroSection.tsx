"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { HERO_CAMPAIGNS as DEFAULT_CAMPAIGNS } from "@/data/collections";
import type { HeroCampaign } from "@/types/store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HeroSectionProps {
  campaigns?: HeroCampaign[];
}

export function HeroSection({ campaigns }: HeroSectionProps) {
  const list =
    campaigns && campaigns.length > 0 ? campaigns : DEFAULT_CAMPAIGNS;
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex % list.length;

  useEffect(() => {
    if (list.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % list.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [list.length]);

  const campaign = list[safeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + list.length) % list.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % list.length);
  };

  return (
    <section
      aria-label="Featured Campaigns"
      className="relative w-full overflow-hidden bg-neutral-950 text-white"
    >
      <div className="relative h-[78vh] min-h-[540px] max-h-[860px] w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={campaign.id}
            initial={{ opacity: 0.35, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.35 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <Image
              src={campaign.desktopImage}
              alt={campaign.headline}
              fill
              priority
              sizes="100vw"
              className="hidden md:block object-cover object-center"
            />
            <Image
              src={campaign.mobileImage || campaign.desktopImage}
              alt={campaign.headline}
              fill
              priority
              sizes="100vw"
              className="block md:hidden object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/15 md:bg-gradient-to-r md:from-black/75 md:via-black/35 md:to-transparent" />
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pb-14 sm:px-8 md:pb-20 lg:px-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={campaign.id + "-copy"}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-xl"
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-neutral-300">
                {campaign.eyebrow}
              </p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-bold uppercase leading-[0.98] tracking-tight text-white sm:text-5xl lg:text-6xl">
                {campaign.headline}
              </h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-200 sm:text-base">
                {campaign.subheadline}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href={campaign.ctaHref}>
                  <Button
                    variant="outlineLight"
                    size="lg"
                    className="bg-white text-neutral-950 border-white hover:bg-neutral-200 hover:border-neutral-200"
                  >
                    <span>{campaign.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                {campaign.secondaryCtaLabel && campaign.secondaryCtaHref && (
                  <Link href={campaign.secondaryCtaHref}>
                    <Button variant="outlineLight" size="lg">
                      {campaign.secondaryCtaLabel}
                    </Button>
                  </Link>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          {list.length > 1 && (
            <div className="mt-8 flex items-center justify-between border-t border-white/15 pt-5">
              <div className="flex items-center gap-3">
                {list.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View campaign ${idx + 1}`}
                    className="group flex items-center gap-2 cursor-pointer py-1"
                  >
                    <span
                      className={cn(
                        "block h-[2px] transition-all duration-300",
                        safeIndex === idx
                          ? "w-10 bg-white"
                          : "w-5 bg-white/35 group-hover:bg-white/70"
                      )}
                    />
                    <span className="text-[10px] font-mono text-white/70">
                      0{idx + 1}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous campaign"
                  className="flex h-9 w-9 items-center justify-center border border-white/25 bg-black/25 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-neutral-950 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next campaign"
                  className="flex h-9 w-9 items-center justify-center border border-white/25 bg-black/25 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-neutral-950 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
