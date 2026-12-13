"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Copy,
  Trash2,
  Edit3,
  Check,
  Percent,
  Package,
} from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  ConfirmDialog,
  StatusPill,
  TableSkeleton,
} from "@/components/admin/AdminPrimitives";
import { formatINR } from "@/lib/utils";

interface ProductListRow {
  id: string;
  slug: string;
  name: string;
  category_slug: string;
  category_name: string;
  collection_slug: string;
  collection_name: string;
  price: number;
  compare_at_price: number | null;
  status: "draft" | "active" | "archived";
  primary_image: string | null;
  total_stock: number;
  variant_count: number;
  primary_sku: string | null;
  created_at: string;
}

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductListRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [collection, setCollection] = useState("");
  const [status, setStatus] = useState("");
  const [availability, setAvailability] = useState("");
  const [sort, setSort] = useState("newest");

  const [categories, setCategories] = useState<{ slug: string; name: string }[]>([]);
  const [collections, setCollections] = useState<{ slug: string; name: string }[]>([]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<{
    ids: string[];
    label: string;
  } | null>(null);
  const [bulkPriceModal, setBulkPriceModal] = useState(false);
  const [percentDelta, setPercentDelta] = useState("10");
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchMeta = useCallback(async () => {
    const [catRes, colRes] = await Promise.all([
      fetch("/api/admin/categories"),
      fetch("/api/admin/collections"),
    ]);
    if (catRes.ok) {
      const cData = (await catRes.json()) as {
        categories: { slug: string; name: string }[];
      };
      setCategories(cData.categories);
    }
    if (colRes.ok) {
      const colData = (await colRes.json()) as {
        collections: { slug: string; name: string }[];
      };
      setCollections(colData.collections);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "15",
      sort,
    });
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (collection) params.set("collection", collection);
    if (status) params.set("status", status);
    if (availability) params.set("availability", availability);

    try {
      const res = await fetch(`/api/admin/products?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as {
          products: ProductListRow[];
          total: number;
          totalPages: number;
        };
        setProducts(data.products);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      }
    } finally {
      setLoading(false);
    }
  }, [page, sort, q, category, collection, status, availability]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void fetchMeta();
    }, 0);
    return () => window.clearTimeout(id);
  }, [fetchMeta]);

  useEffect(() => {
    const t = window.setTimeout(fetchProducts, 150);
    return () => window.clearTimeout(t);
  }, [fetchProducts]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3000);
  };

  const toggleAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const runBulkAction = async (
    action: "publish" | "unpublish" | "archive" | "delete" | "price_percent",
    ids: string[],
    pct?: number
  ) => {
    const res = await fetch("/api/admin/products/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids, action, percentDelta: pct }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showNotice(data.error || "Action failed");
      return;
    }
    setSelectedIds([]);
    setConfirmDelete(null);
    setBulkPriceModal(false);
    showNotice(`Updated ${ids.length} product(s)`);
    fetchProducts();
  };

  const handleDuplicate = async (id: string) => {
    const res = await fetch(`/api/admin/products/${id}`, { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { id: string };
      showNotice("Product duplicated as draft");
      router.push(`/admin/products/${data.id}`);
    } else {
      const err = (await res.json()) as { error?: string };
      showNotice(err.error || "Duplicate failed");
    }
  };

  const handleQuickStatus = async (
    p: ProductListRow,
    nextStatus: "active" | "draft"
  ) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      showNotice(`${p.name} marked ${nextStatus}`);
      fetchProducts();
    } else {
      const err = (await res.json()) as { error?: string };
      showNotice(err.error || "Failed to update status");
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description={`${total} canonical products synced directly to the DONKU storefront.`}
        actions={
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 rounded-md bg-neutral-950 px-3.5 py-2 text-xs font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Product</span>
          </Link>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-4 py-2.5 text-xs font-medium text-neutral-900 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100">
          <Check className="h-3.5 w-3.5 text-emerald-500" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <AdminCard className="mb-4 p-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, SKU, slug..."
              className="h-9 w-full rounded-md border border-neutral-200 bg-transparent pl-8 pr-3 text-xs focus:border-neutral-950 focus:outline-none dark:border-neutral-800 dark:focus:border-neutral-400"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-[#111113]"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={collection}
            onChange={(e) => {
              setCollection(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-[#111113]"
          >
            <option value="">All Collections</option>
            {collections.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-[#111113]"
          >
            <option value="">All Statuses</option>
            <option value="active">Active (Published)</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-9 rounded-md border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-[#111113]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="name_asc">Name: A–Z</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="stock_asc">Stock: Low to High</option>
          </select>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800/80">
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: "", label: "All Availability" },
              { key: "in_stock", label: "In Stock" },
              { key: "low_stock", label: "Low Stock (≤10)" },
              { key: "out_of_stock", label: "Out of Stock" },
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setAvailability(pill.key);
                  setPage(1);
                }}
                className={`rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  availability === pill.key
                    ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 mr-1">
                {selectedIds.length} selected:
              </span>
              <button
                type="button"
                onClick={() => runBulkAction("publish", selectedIds)}
                className="rounded border border-neutral-200 px-2.5 py-1 text-[11px] font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800 cursor-pointer"
              >
                Publish
              </button>
              <button
                type="button"
                onClick={() => runBulkAction("unpublish", selectedIds)}
                className="rounded border border-neutral-200 px-2.5 py-1 text-[11px] font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800 cursor-pointer"
              >
                Unpublish
              </button>
              <button
                type="button"
                onClick={() => setBulkPriceModal(true)}
                className="inline-flex items-center gap-1 rounded border border-neutral-200 px-2.5 py-1 text-[11px] font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <Percent className="h-3 w-3" />
                <span>Adjust Price</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setConfirmDelete({
                    ids: selectedIds,
                    label: `${selectedIds.length} selected product(s)`,
                  })
                }
                className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300 cursor-pointer"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </AdminCard>

      {/* Products Table */}
      <AdminCard className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : products.length === 0 ? (
          <div className="py-16 text-center px-4">
            <Package className="mx-auto h-8 w-8 text-neutral-400" />
            <p className="mt-3 text-sm font-medium">No products matched</p>
            <p className="mt-1 text-xs text-neutral-500">
              Adjust your search or create a new product.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
                <tr>
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={
                        products.length > 0 &&
                        selectedIds.length === products.length
                      }
                      onChange={toggleAll}
                      aria-label="Select all products"
                      className="h-3.5 w-3.5 accent-neutral-950"
                    />
                  </th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Category / Collection</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Inventory</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {products.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={() => toggleRow(p.id)}
                        aria-label={`Select ${p.name}`}
                        className="h-3.5 w-3.5 accent-neutral-950"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-9 shrink-0 overflow-hidden rounded bg-neutral-100 dark:bg-neutral-800">
                          {p.primary_image && (
                            <Image
                              src={p.primary_image}
                              alt={p.name}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${p.id}`}
                            className="font-medium text-neutral-950 hover:underline dark:text-neutral-100 line-clamp-1"
                          >
                            {p.name}
                          </Link>
                          <p className="font-mono text-[10px] text-neutral-400">
                            /{p.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-neutral-500">
                      {p.primary_sku || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-neutral-800 dark:text-neutral-200">
                        {p.category_name}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        {p.collection_name || "No collection"}
                      </p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span className="font-semibold text-neutral-950 dark:text-neutral-100">
                        {formatINR(p.price)}
                      </span>
                      {p.compare_at_price && (
                        <span className="ml-1.5 text-[11px] text-neutral-400 line-through">
                          {formatINR(p.compare_at_price)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span
                        className={
                          p.total_stock === 0
                            ? "font-semibold text-red-600"
                            : p.total_stock <= 10
                              ? "font-semibold text-amber-600"
                              : "text-neutral-700 dark:text-neutral-300"
                        }
                      >
                        {p.total_stock} in stock
                      </span>
                      <p className="text-[10px] text-neutral-400">
                        {p.variant_count} variants
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickStatus(
                            p,
                            p.status === "active" ? "draft" : "active"
                          )
                        }
                        title="Click to toggle publish state"
                        className="cursor-pointer"
                      >
                        <StatusPill status={p.status} />
                      </button>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-neutral-500 tabular-nums">
                      {p.created_at.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/admin/products/${p.id}`}
                          title="Edit"
                          className="p-1.5 text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(p.id)}
                          title="Duplicate"
                          className="p-1.5 text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({ ids: [p.id], label: p.name })
                          }
                          title="Delete"
                          className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-xs dark:border-neutral-800">
            <span className="text-neutral-500">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded border border-neutral-200 px-3 py-1 disabled:opacity-40 dark:border-neutral-700 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border border-neutral-200 px-3 py-1 disabled:opacity-40 dark:border-neutral-700 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </AdminCard>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Product(s)"
        description={`Are you sure you want to permanently delete ${confirmDelete?.label}? This removes all associated images and variants.`}
        confirmLabel="Delete Permanently"
        destructive
        onConfirm={() => {
          if (confirmDelete) runBulkAction("delete", confirmDelete.ids);
        }}
        onCancel={() => setConfirmDelete(null)}
      />

      {bulkPriceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setBulkPriceModal(false)}
            className="fixed inset-0 bg-black/50"
          />
          <div className="relative z-10 w-full max-w-sm rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#111113]">
            <h3 className="text-sm font-semibold">Bulk Price Adjustment</h3>
            <p className="mt-1 text-xs text-neutral-500">
              Adjust selling price by percentage across {selectedIds.length} selected product(s) (e.g. 10 or -15).
            </p>
            <input
              type="number"
              value={percentDelta}
              onChange={(e) => setPercentDelta(e.target.value)}
              className="mt-4 h-9 w-full rounded border border-neutral-300 px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkPriceModal(false)}
                className="rounded border border-neutral-200 px-3 py-1.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  runBulkAction(
                    "price_percent",
                    selectedIds,
                    Number(percentDelta) || 0
                  )
                }
                className="rounded bg-neutral-950 px-3 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                Apply Change
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
