"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useStore } from "@/context/store-context";
import type { Product } from "@/types/store";
import { formatINR } from "@/lib/utils";

const TRENDING_TERMS = [
  "500 GSM",
  "Hoodie",
  "Boxy Tee",
  "Cargo",
  "Selvedge",
  "Jacket",
];

export function SearchModal() {
  const { isSearchOpen, closeSearch } = useStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSearchOpen) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/store/products?q=${encodeURIComponent(query.trim())}`
        );
        if (res.ok) {
          const data = (await res.json()) as { products: Product[] };
          if (active) setResults(data.products);
        }
      } catch {
        // ignore network glitch
      } finally {
        if (active) setLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, isSearchOpen]);

  return (
    <Modal
      open={isSearchOpen}
      onClose={closeSearch}
      title="Search DONKU"
      className="max-w-2xl p-0"
    >
      <div className="border-b border-neutral-200 px-5 py-4 pr-14">
        <div className="flex items-center gap-3">
          <Search className="h-4 w-4 text-neutral-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search hoodies, 500 GSM, cargos, selvedge..."
            className="w-full bg-transparent text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="mb-5">
          <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
            Trending Searches
          </p>
          <div className="flex flex-wrap gap-2">
            {TRENDING_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="border border-neutral-200 bg-[#F4F3F0] px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-neutral-800 transition-colors hover:border-neutral-950 hover:bg-neutral-950 hover:text-white cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
            {loading
              ? "Searching..."
              : query.trim()
                ? `${results.length} Result${results.length === 1 ? "" : "s"}`
                : "Recommended Pieces"}
          </p>
          <Link
            href="/categories/all"
            onClick={closeSearch}
            className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-950 hover:underline underline-offset-4"
          >
            <span>All Products</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {!loading && results.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-neutral-200">
            <p className="text-sm font-medium text-neutral-900">
              No pieces matched &ldquo;{query}&rdquo;
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Try searching for Hoodies, T-Shirts, Cargos, or 500 GSM.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {results.slice(0, 8).map((item) => (
              <Link
                key={item.id}
                href={`/products/${item.slug}`}
                onClick={closeSearch}
                className="group block"
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-[#F4F3F0]">
                  <Image
                    src={item.images[0]}
                    alt={item.name}
                    fill
                    sizes="160px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <p className="mt-2 text-xs font-medium text-neutral-950 line-clamp-1">
                  {item.name}
                </p>
                <p className="text-xs font-semibold text-neutral-700">
                  {formatINR(item.price)}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
