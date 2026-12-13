"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  ChevronRight,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";
import { DonkuLogo } from "@/components/brand/DonkuLogo";
import { CATEGORIES as DEFAULT_CATEGORIES } from "@/data/categories";
import { COLLECTIONS as DEFAULT_COLLECTIONS } from "@/data/collections";
import type { CategoryInfo, CollectionInfo } from "@/types/store";
import { useStore } from "@/context/store-context";
import { Drawer } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

type MegaMenuKey = "collections" | "categories" | null;

interface HeaderProps {
  categories?: CategoryInfo[];
  collections?: CollectionInfo[];
  headerLinks?: { label: string; href: string }[];
}

export function Header({
  categories = DEFAULT_CATEGORIES,
  collections = DEFAULT_COLLECTIONS,
}: HeaderProps) {
  const { cartCount, isHydrated, openCart, openSearch } = useStore();
  const [activeMenu, setActiveMenu] = useState<MegaMenuKey>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<
    "collections" | "categories" | null
  >("categories");

  return (
    <header
      className="sticky top-0 z-30 w-full border-b border-neutral-200/80 bg-white/95 backdrop-blur-md transition-colors"
      onMouseLeave={() => setActiveMenu(null)}
    >
      <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:h-[74px] sm:px-6 lg:h-[82px] lg:px-10">
        {/* Left: Mobile Menu Controls / Desktop Brand Logo */}
        <div className="flex items-center justify-start">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center text-neutral-950 hover:bg-neutral-100 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search products"
              className="inline-flex h-10 w-10 items-center justify-center text-neutral-950 hover:bg-neutral-100 cursor-pointer"
            >
              <Search className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="hidden lg:flex items-center">
            <DonkuLogo variant="dark" size="md" />
          </div>
        </div>

        {/* Center: Mobile Brand Logo / Desktop Navigation */}
        <div className="flex items-center justify-center">
          <div className="lg:hidden">
            <DonkuLogo variant="dark" size="md" />
          </div>

          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center justify-center gap-7"
          >
            <Link
              href="/categories/new-arrivals"
              onMouseEnter={() => setActiveMenu(null)}
              className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-900 transition-colors hover:text-neutral-500 whitespace-nowrap"
            >
              New Arrivals
            </Link>

            <button
              type="button"
              onMouseEnter={() => setActiveMenu("collections")}
              onClick={() =>
                setActiveMenu((prev) =>
                  prev === "collections" ? null : "collections"
                )
              }
              aria-expanded={activeMenu === "collections"}
              className={cn(
                "inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors cursor-pointer py-2 whitespace-nowrap",
                activeMenu === "collections"
                  ? "text-neutral-950 underline underline-offset-8"
                  : "text-neutral-900 hover:text-neutral-500"
              )}
            >
              <span>Collections</span>
              <ChevronDown
                className={cn(
                  "h-3 w-3 transition-transform duration-200",
                  activeMenu === "collections" && "rotate-180"
                )}
              />
            </button>

            <button
              type="button"
              onMouseEnter={() => setActiveMenu("categories")}
              onClick={() =>
                setActiveMenu((prev) =>
                  prev === "categories" ? null : "categories"
                )
              }
              aria-expanded={activeMenu === "categories"}
              className={cn(
                "inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors cursor-pointer py-2 whitespace-nowrap",
                activeMenu === "categories"
                  ? "text-neutral-950 underline underline-offset-8"
                  : "text-neutral-900 hover:text-neutral-500"
              )}
            >
              <span>Shop by Category</span>
              <ChevronDown
                className={cn(
                  "h-3 w-3 transition-transform duration-200",
                  activeMenu === "categories" && "rotate-180"
                )}
              />
            </button>

            <Link
              href="/categories/bestsellers"
              onMouseEnter={() => setActiveMenu(null)}
              className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-900 transition-colors hover:text-neutral-500 whitespace-nowrap"
            >
              Bestsellers
            </Link>
          </nav>
        </div>

        {/* Right Utility Icons */}
        <div className="flex items-center justify-end gap-1 sm:gap-2">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search store"
            className="hidden lg:inline-flex h-10 w-10 items-center justify-center text-neutral-900 transition-colors hover:bg-neutral-100 cursor-pointer"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>

          <Link
            href="/account"
            aria-label="Account"
            className="inline-flex h-10 w-10 items-center justify-center text-neutral-900 transition-colors hover:bg-neutral-100"
          >
            <User className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </Link>

          <button
            type="button"
            onClick={openCart}
            aria-label="Open shopping bag"
            className="relative inline-flex h-10 items-center gap-2 px-2.5 text-neutral-950 transition-colors hover:bg-neutral-100 cursor-pointer"
          >
            <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <span className="min-w-[18px] rounded-full bg-neutral-950 px-1.5 py-0.5 text-center text-[10px] font-semibold leading-none text-white">
              {isHydrated ? cartCount : 0}
            </span>
          </button>
        </div>
      </div>

      {/* Desktop Mega-Menu */}
      <AnimatePresence>
        {activeMenu && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:block absolute left-0 right-0 top-full z-30 border-b border-neutral-200 bg-white/98 backdrop-blur-xl shadow-xl"
          >
            <div className="mx-auto max-w-[1440px] px-10 py-8">
              {activeMenu === "categories" ? (
                <div className="grid grid-cols-12 gap-8">
                  <div className="col-span-4 border-r border-neutral-200 pr-8">
                    <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                      Apparel & Objects
                    </p>
                    <ul className="grid grid-cols-2 gap-y-3 gap-x-4">
                      {categories.map((cat) => (
                        <li key={cat.slug}>
                          <Link
                            href={`/categories/${cat.slug}`}
                            onClick={() => setActiveMenu(null)}
                            className="group flex items-center justify-between text-sm text-neutral-800 hover:text-neutral-950"
                          >
                            <span className="font-medium group-hover:translate-x-0.5 transition-transform">
                              {cat.name}
                            </span>
                            <ChevronRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-6 pt-5 border-t border-neutral-100">
                      <Link
                        href="/categories/all"
                        onClick={() => setActiveMenu(null)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-950 hover:underline underline-offset-4"
                      >
                        <span>View Entire Catalog</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                  <div className="col-span-8 grid grid-cols-4 gap-4">
                    {categories.slice(0, 4).map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/categories/${cat.slug}`}
                        onClick={() => setActiveMenu(null)}
                        className="group block"
                      >
                        <div className="relative aspect-[3/4] overflow-hidden bg-[#F4F3F0]">
                          <Image
                            src={cat.image}
                            alt={cat.name}
                            fill
                            sizes="200px"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <p className="mt-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-950">
                          {cat.name}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {cat.tagline}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-12 gap-8">
                  <div className="col-span-4 border-r border-neutral-200 pr-8">
                    <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                      Seasonal Capsules
                    </p>
                    <ul className="space-y-4">
                      {collections.map((col) => (
                        <li key={col.slug}>
                          <Link
                            href={`/collections/${col.slug}`}
                            onClick={() => setActiveMenu(null)}
                            className="group block"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-semibold text-neutral-950 group-hover:underline underline-offset-4">
                                {col.name}
                              </span>
                              <span className="text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                                {col.season}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-neutral-500">
                              {col.tagline}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="col-span-8 grid grid-cols-2 gap-6">
                    {collections.slice(0, 2).map((col) => (
                      <Link
                        key={col.slug}
                        href={`/collections/${col.slug}`}
                        onClick={() => setActiveMenu(null)}
                        className="group relative aspect-[16/10] overflow-hidden bg-neutral-900"
                      >
                        <Image
                          src={col.heroImage}
                          alt={col.name}
                          fill
                          sizes="420px"
                          className="object-cover opacity-85 transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4 text-white">
                          <span className="text-[10px] uppercase tracking-[0.2em] text-neutral-300">
                            {col.season}
                          </span>
                          <p className="mt-1 text-lg font-semibold tracking-tight">
                            {col.name}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Slide-Out Navigation Drawer */}
      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        side="left"
        title="DONKU Menu"
      >
        <div className="flex flex-col divide-y divide-neutral-200 px-5 py-2">
          <Link
            href="/categories/new-arrivals"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950"
          >
            <span>New Arrivals</span>
            <ChevronRight className="h-4 w-4 text-neutral-400" />
          </Link>

          <Link
            href="/categories/bestsellers"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950"
          >
            <span>Bestsellers</span>
            <ChevronRight className="h-4 w-4 text-neutral-400" />
          </Link>

          {/* Shop by Category Accordion */}
          <div className="py-2">
            <button
              type="button"
              onClick={() =>
                setMobileAccordion((prev) =>
                  prev === "categories" ? null : "categories"
                )
              }
              className="flex w-full items-center justify-between py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950 cursor-pointer"
            >
              <span>Shop by Category</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  mobileAccordion === "categories" && "rotate-180"
                )}
              />
            </button>
            {mobileAccordion === "categories" && (
              <div className="mt-2 grid grid-cols-2 gap-2 pb-3">
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/categories/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="border border-neutral-200 bg-[#F9F8F6] px-3 py-2.5 text-xs font-medium text-neutral-900 hover:border-neutral-950"
                  >
                    {cat.name}
                  </Link>
                ))}
                <Link
                  href="/categories/all"
                  onClick={() => setMobileOpen(false)}
                  className="col-span-2 bg-neutral-950 px-3 py-2.5 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-white"
                >
                  View All Pieces
                </Link>
              </div>
            )}
          </div>

          {/* Collections Accordion */}
          <div className="py-2">
            <button
              type="button"
              onClick={() =>
                setMobileAccordion((prev) =>
                  prev === "collections" ? null : "collections"
                )
              }
              className="flex w-full items-center justify-between py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950 cursor-pointer"
            >
              <span>Collections</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  mobileAccordion === "collections" && "rotate-180"
                )}
              />
            </button>
            {mobileAccordion === "collections" && (
              <div className="mt-1 space-y-2 pb-3">
                {collections.map((col) => (
                  <Link
                    key={col.slug}
                    href={`/collections/${col.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between py-2 text-sm text-neutral-800"
                  >
                    <span className="font-medium">{col.name}</span>
                    <span className="text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                      {col.season}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/info/about"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950"
          >
            <span>Brand Story</span>
            <ChevronRight className="h-4 w-4 text-neutral-400" />
          </Link>

          <Link
            href="/account"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950"
          >
            <span>Account & Orders</span>
            <ChevronRight className="h-4 w-4 text-neutral-400" />
          </Link>
        </div>

        <div className="mt-6 border-t border-neutral-200 px-5 py-6 bg-[#F4F3F0]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            DONKU India
          </p>
          <p className="mt-1.5 text-xs text-neutral-600 leading-relaxed">
            Complimentary Pan-India shipping above ₹2,999. 7-day size exchanges.
          </p>
        </div>
      </Drawer>
    </header>
  );
}
