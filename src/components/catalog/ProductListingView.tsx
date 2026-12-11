"use client";

import React, { useMemo, useState } from "react";
import { SlidersHorizontal, X, ArrowUpDown } from "lucide-react";
import type { CategorySlug, Product, Size } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SortOption = "newest" | "popularity" | "price-asc" | "price-desc";
type PriceRangeKey = "all" | "under-3500" | "3500-6000" | "above-6000";

interface ProductListingViewProps {
  products: Product[];
  showCategoryFilter?: boolean;
}

const ALL_SIZES: Size[] = ["XS", "S", "M", "L", "XL", "XXL"];

const PRICE_RANGES: { key: PriceRangeKey; label: string }[] = [
  { key: "all", label: "All Prices" },
  { key: "under-3500", label: "Under ₹3,500" },
  { key: "3500-6000", label: "₹3,500 – ₹6,000" },
  { key: "above-6000", label: "Above ₹6,000" },
];

export function ProductListingView({
  products,
  showCategoryFilter = true,
}: ProductListingViewProps) {
  const [selectedSizes, setSelectedSizes] = useState<Size[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<CategorySlug[]>(
    []
  );
  const [priceRange, setPriceRange] = useState<PriceRangeKey>("all");
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [desktopFiltersOpen, setDesktopFiltersOpen] = useState(true);

  // Derive available categories and colors from current product list
  const availableCategories = useMemo(() => {
    const map = new Map<CategorySlug, string>();
    products.forEach((p) => map.set(p.category, p.categoryLabel));
    return Array.from(map.entries()).map(([slug, label]) => ({ slug, label }));
  }, [products]);

  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => {
      p.colors.forEach((c) => {
        if (!map.has(c.name)) map.set(c.name, c.hex);
      });
    });
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [products]);

  const toggleSize = (size: Size) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const toggleColor = (colorName: string) => {
    setSelectedColors((prev) =>
      prev.includes(colorName)
        ? prev.filter((c) => c !== colorName)
        : [...prev, colorName]
    );
  };

  const toggleCategory = (slug: CategorySlug) => {
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
  };

  const clearAllFilters = () => {
    setSelectedSizes([]);
    setSelectedColors([]);
    setSelectedCategories([]);
    setPriceRange("all");
    setOnlyInStock(false);
  };

  const activeFilterCount =
    selectedSizes.length +
    selectedColors.length +
    selectedCategories.length +
    (priceRange !== "all" ? 1 : 0) +
    (onlyInStock ? 1 : 0);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(p.category)
      ) {
        return false;
      }

      if (selectedSizes.length > 0) {
        const hasMatchingSize = selectedSizes.some(
          (sz) => p.sizes.includes(sz) && !p.outOfStockSizes?.includes(sz)
        );
        if (!hasMatchingSize) return false;
      }

      if (selectedColors.length > 0) {
        const hasColor = p.colors.some((c) =>
          selectedColors.includes(c.name)
        );
        if (!hasColor) return false;
      }

      if (priceRange === "under-3500" && p.price >= 3500) return false;
      if (priceRange === "3500-6000" && (p.price < 3500 || p.price > 6000))
        return false;
      if (priceRange === "above-6000" && p.price <= 6000) return false;

      if (onlyInStock && !p.inStock) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      if (sortBy === "popularity")
        return b.popularityScore - a.popularityScore;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [
    products,
    selectedCategories,
    selectedSizes,
    selectedColors,
    priceRange,
    onlyInStock,
    sortBy,
  ]);

  const filterPanelContent = (
    <div className="space-y-7">
      {/* Category */}
      {showCategoryFilter && availableCategories.length > 1 && (
        <div>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Category
          </p>
          <div className="flex flex-wrap gap-1.5">
            {availableCategories.map((cat) => {
              const active = selectedCategories.includes(cat.slug);
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => toggleCategory(cat.slug)}
                  className={cn(
                    "border px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider transition-colors cursor-pointer",
                    active
                      ? "border-neutral-950 bg-neutral-950 text-white"
                      : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-950"
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Size */}
      <div>
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
          Size
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {ALL_SIZES.map((size) => {
            const active = selectedSizes.includes(size);
            return (
              <button
                key={size}
                type="button"
                onClick={() => toggleSize(size)}
                className={cn(
                  "h-9 border text-xs font-medium uppercase tracking-wider transition-colors cursor-pointer",
                  active
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-950"
                )}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color */}
      <div>
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
          Color
        </p>
        <div className="space-y-2">
          {availableColors.map((color) => {
            const active = selectedColors.includes(color.name);
            return (
              <button
                key={color.name}
                type="button"
                onClick={() => toggleColor(color.name)}
                className={cn(
                  "flex w-full items-center justify-between border px-3 py-2 text-xs transition-colors cursor-pointer",
                  active
                    ? "border-neutral-950 bg-[#F4F3F0] font-semibold text-neutral-950"
                    : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-neutral-300"
                    style={{ backgroundColor: color.hex }}
                  />
                  <span>{color.name}</span>
                </span>
                {active && <span className="text-[10px] uppercase">Active</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price */}
      <div>
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
          Price (INR)
        </p>
        <div className="space-y-1.5">
          {PRICE_RANGES.map((range) => {
            const active = priceRange === range.key;
            return (
              <button
                key={range.key}
                type="button"
                onClick={() => setPriceRange(range.key)}
                className={cn(
                  "flex w-full items-center justify-between border px-3 py-2 text-xs transition-colors cursor-pointer",
                  active
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-950"
                )}
              >
                <span>{range.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Availability */}
      <div>
        <label className="flex items-center justify-between border border-neutral-200 px-3 py-2.5 cursor-pointer">
          <span className="text-xs font-medium text-neutral-800">
            In Stock Only
          </span>
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(e) => setOnlyInStock(e.target.checked)}
            className="h-4 w-4 accent-neutral-950"
          />
        </label>
      </div>

      {activeFilterCount > 0 && (
        <Button
          variant="outline"
          size="sm"
          onClick={clearAllFilters}
          className="w-full"
        >
          Reset All Filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      {/* Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-neutral-200 py-3.5">
        <div className="flex items-center gap-3">
          {/* Mobile Filter Trigger */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex lg:hidden items-center gap-2 border border-neutral-300 bg-white px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-950 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </span>
          </button>

          {/* Desktop Filter Toggle */}
          <button
            type="button"
            onClick={() => setDesktopFiltersOpen((prev) => !prev)}
            className="hidden lg:inline-flex items-center gap-2 border border-neutral-300 bg-white px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-950 transition-colors hover:border-neutral-950 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              {desktopFiltersOpen ? "Hide Filters" : "Show Filters"}
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </span>
          </button>

          <span className="text-xs text-neutral-500">
            {filteredProducts.length} Piece
            {filteredProducts.length === 1 ? "" : "s"}
          </span>
        </div>

        {/* Sort Control */}
        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-neutral-500 hidden sm:block" />
          <label htmlFor="sort-select" className="sr-only">
            Sort products
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-9 border border-neutral-300 bg-white px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-neutral-950 focus:border-neutral-950 focus:outline-none cursor-pointer"
          >
            <option value="newest">Sort: Newest</option>
            <option value="popularity">Sort: Popularity</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeFilterCount > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {selectedCategories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => toggleCategory(c)}
              className="inline-flex items-center gap-1.5 bg-[#F4F3F0] px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-neutral-900 hover:bg-neutral-200 cursor-pointer"
            >
              <span>{c}</span>
              <X className="h-3 w-3" />
            </button>
          ))}
          {selectedSizes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggleSize(s)}
              className="inline-flex items-center gap-1.5 bg-[#F4F3F0] px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-neutral-900 hover:bg-neutral-200 cursor-pointer"
            >
              <span>Size: {s}</span>
              <X className="h-3 w-3" />
            </button>
          ))}
          {selectedColors.map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => toggleColor(col)}
              className="inline-flex items-center gap-1.5 bg-[#F4F3F0] px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-neutral-900 hover:bg-neutral-200 cursor-pointer"
            >
              <span>{col}</span>
              <X className="h-3 w-3" />
            </button>
          ))}
          {priceRange !== "all" && (
            <button
              type="button"
              onClick={() => setPriceRange("all")}
              className="inline-flex items-center gap-1.5 bg-[#F4F3F0] px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-neutral-900 hover:bg-neutral-200 cursor-pointer"
            >
              <span>
                {PRICE_RANGES.find((r) => r.key === priceRange)?.label}
              </span>
              <X className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 underline underline-offset-4 hover:text-neutral-950 cursor-pointer ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="flex gap-8 lg:gap-10">
        {/* Desktop Sidebar */}
        {desktopFiltersOpen && (
          <aside className="hidden lg:block w-60 shrink-0">
            {filterPanelContent}
          </aside>
        )}

        {/* Product Grid */}
        <div className="flex-1">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center border border-dashed border-neutral-300 bg-[#FAF9F7] px-6 py-20 text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-neutral-950">
                No pieces match your filters
              </p>
              <p className="mt-2 max-w-sm text-xs text-neutral-500">
                Try clearing one or more selected sizes, colors, or price ranges
                to browse the full archive.
              </p>
              <Button
                variant="primary"
                size="md"
                onClick={clearAllFilters}
                className="mt-6"
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div
              className={cn(
                "grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10",
                desktopFiltersOpen
                  ? "md:grid-cols-3"
                  : "md:grid-cols-3 lg:grid-cols-4"
              )}
            >
              {filteredProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={idx < 4}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <Drawer
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        side="left"
        title="Filter Pieces"
      >
        <div className="p-5 pb-24">{filterPanelContent}</div>
        <div className="sticky bottom-0 border-t border-neutral-200 bg-white p-4">
          <Button
            variant="primary"
            size="lg"
            onClick={() => setMobileFiltersOpen(false)}
            className="w-full"
          >
            Show {filteredProducts.length} Result
            {filteredProducts.length === 1 ? "" : "s"}
          </Button>
        </div>
      </Drawer>
    </div>
  );
}
