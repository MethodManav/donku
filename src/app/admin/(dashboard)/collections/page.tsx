"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Plus, Trash2, Edit3, Check, Upload } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  ConfirmDialog,
  StatusPill,
} from "@/components/admin/AdminPrimitives";

interface CollectionRow {
  id: string;
  slug: string;
  name: string;
  season: string;
  tagline: string;
  description: string;
  image: string;
  hero_image: string;
  display_order: number;
  published: number;
  product_count: number;
}

interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  parent_id: string | null;
  tagline: string;
  image: string;
  display_order: number;
  published: number;
  product_count: number;
}

interface ProductSummary {
  id: string;
  name: string;
  collection_slug: string;
}

export default function AdminCollectionsPage() {
  const [tab, setTab] = useState<"collections" | "categories">("collections");
  const [collections, setCollections] = useState<CollectionRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [allProducts, setAllProducts] = useState<ProductSummary[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingCol, setEditingCol] = useState<Partial<CollectionRow> & { productIds?: string[] } | null>(null);
  const [editingCat, setEditingCat] = useState<Partial<CategoryRow> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: "col" | "cat"; id: string; name: string } | null>(null);

  const loadData = useCallback(async () => {
    const [colRes, catRes, prodRes] = await Promise.all([
      fetch("/api/admin/collections"),
      fetch("/api/admin/categories"),
      fetch("/api/admin/products?pageSize=100"),
    ]);
    if (colRes.ok) {
      const d = (await colRes.json()) as { collections: CollectionRow[] };
      setCollections(d.collections);
    }
    if (catRes.ok) {
      const d = (await catRes.json()) as { categories: CategoryRow[] };
      setCategories(d.categories);
    }
    if (prodRes.ok) {
      const d = (await prodRes.json()) as { products: ProductSummary[] };
      setAllProducts(d.products);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadData]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2800);
  };

  const uploadImg = async (
    file: File,
    onDone: (url: string) => void
  ) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    if (res.ok) {
      const d = (await res.json()) as { url: string };
      onDone(d.url);
    }
  };

  const saveCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCol) return;
    const isNew = !editingCol.id;
    const url = isNew
      ? "/api/admin/collections"
      : `/api/admin/collections/${editingCol.id}`;
    const res = await fetch(url, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editingCol.name,
        slug: editingCol.slug,
        season: editingCol.season || "",
        tagline: editingCol.tagline || "",
        description: editingCol.description || "",
        image: editingCol.image || "/images/col-concrete-echoes.jpg",
        heroImage: editingCol.hero_image || "/images/hero-1.jpg",
        displayOrder: Number(editingCol.display_order ?? 0),
        published: editingCol.published !== 0,
        productIds: editingCol.productIds,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      flash(d.error || "Failed to save collection");
      return;
    }
    setEditingCol(null);
    flash("Collection saved & synced to storefront");
    loadData();
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat) return;
    const isNew = !editingCat.id;
    const url = isNew
      ? "/api/admin/categories"
      : `/api/admin/categories/${editingCat.id}`;
    const res = await fetch(url, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editingCat.name,
        slug: editingCat.slug,
        parentId: editingCat.parent_id || null,
        tagline: editingCat.tagline || "",
        image: editingCat.image || "/images/prod-tee-bone.jpg",
        displayOrder: Number(editingCat.display_order ?? 0),
        published: editingCat.published !== 0,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      flash(d.error || "Failed to save category");
      return;
    }
    setEditingCat(null);
    flash("Category saved & synced to storefront");
    loadData();
  };

  const confirmDeleteAction = async () => {
    if (!deleteTarget) return;
    const url =
      deleteTarget.type === "col"
        ? `/api/admin/collections/${deleteTarget.id}`
        : `/api/admin/categories/${deleteTarget.id}`;
    const res = await fetch(url, { method: "DELETE" });
    if (res.ok) {
      flash(`${deleteTarget.name} deleted`);
      loadData();
    }
    setDeleteTarget(null);
  };

  return (
    <div>
      <AdminPageHeader
        title="Collections & Categories"
        description="Manage seasonal collections, categories, subcategories, cover media, and display order."
        actions={
          <button
            type="button"
            onClick={() => {
              if (tab === "collections") {
                setEditingCol({
                  name: "",
                  slug: "",
                  season: "AW26",
                  tagline: "",
                  description: "",
                  image: "/images/col-concrete-echoes.jpg",
                  hero_image: "/images/hero-1.jpg",
                  display_order: collections.length + 1,
                  published: 1,
                  productIds: [],
                });
              } else {
                setEditingCat({
                  name: "",
                  slug: "",
                  parent_id: null,
                  tagline: "",
                  image: "/images/prod-tee-bone.jpg",
                  display_order: categories.length + 1,
                  published: 1,
                });
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-neutral-950 px-3.5 py-2 text-xs font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {tab === "collections" ? "New Collection" : "New Category"}
            </span>
          </button>
        }
      />

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-4 py-2.5 text-xs font-medium dark:border-neutral-800 dark:bg-neutral-900">
          <Check className="h-3.5 w-3.5 text-emerald-500" />
          <span>{notice}</span>
        </div>
      )}

      <div className="mb-5 flex gap-2 border-b border-neutral-200 dark:border-neutral-800">
        {(["collections", "categories"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
              tab === t
                ? "border-neutral-950 text-neutral-950 dark:border-white dark:text-white"
                : "border-transparent text-neutral-500 hover:text-neutral-800"
            }`}
          >
            {t === "collections"
              ? `Collections (${collections.length})`
              : `Categories (${categories.length})`}
          </button>
        ))}
      </div>

      {tab === "collections" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {collections.map((col) => (
            <AdminCard key={col.id} className="flex gap-4 p-4">
              <div className="relative h-28 w-22 shrink-0 overflow-hidden rounded bg-neutral-100">
                <Image
                  src={col.image || "/images/col-concrete-echoes.jpg"}
                  alt={col.name}
                  fill
                  sizes="100px"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between min-w-0">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold truncate">{col.name}</h3>
                    <StatusPill
                      status={col.published === 1 ? "published" : "draft"}
                    />
                  </div>
                  <p className="mt-0.5 text-[11px] text-neutral-500">
                    {col.season} · Order #{col.display_order} · {col.product_count} products
                  </p>
                  <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                    {col.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingCol({
                        ...col,
                        productIds: allProducts
                          .filter((p) => p.collection_slug === col.slug)
                          .map((p) => p.id),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded border border-neutral-200 px-2.5 py-1 text-[11px] font-medium hover:bg-neutral-50 dark:border-neutral-700 cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" />
                    <span>Edit & Products</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({ type: "col", id: col.id, name: col.name })
                    }
                    className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </AdminCard>
          ))}
        </div>
      ) : (
        <AdminCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Parent</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-9 w-9 overflow-hidden rounded bg-neutral-100">
                          <Image
                            src={cat.image || "/images/prod-tee-bone.jpg"}
                            alt={cat.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-medium">{cat.name}</p>
                          <p className="text-[11px] text-neutral-500">
                            {cat.tagline}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-neutral-500">
                      {cat.slug}
                    </td>
                    <td className="px-4 py-3 text-neutral-500">
                      {cat.parent_id
                        ? categories.find((c) => c.id === cat.parent_id)?.name ??
                          "—"
                        : "Root"}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{cat.display_order}</td>
                    <td className="px-4 py-3 tabular-nums">{cat.product_count}</td>
                    <td className="px-4 py-3">
                      <StatusPill
                        status={cat.published === 1 ? "published" : "draft"}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setEditingCat(cat)}
                        className="p-1.5 text-neutral-500 hover:text-neutral-950 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            type: "cat",
                            id: cat.id,
                            name: cat.name,
                          })
                        }
                        className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminCard>
      )}

      {/* Collection Editor Modal */}
      {editingCol && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setEditingCol(null)}
            className="fixed inset-0 bg-black/50"
          />
          <form
            onSubmit={saveCollection}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg border border-neutral-200 bg-white p-6 space-y-4 dark:border-neutral-800 dark:bg-[#111113]"
          >
            <h3 className="text-sm font-semibold">
              {editingCol.id ? `Edit ${editingCol.name}` : "New Collection"}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Name *
                </label>
                <input
                  required
                  value={editingCol.name || ""}
                  onChange={(e) =>
                    setEditingCol((p) => ({
                      ...p,
                      name: e.target.value,
                      slug: p?.id
                        ? p.slug
                        : e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9\s-]/g, "")
                            .replace(/\s+/g, "-"),
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Slug *
                </label>
                <input
                  required
                  value={editingCol.slug || ""}
                  onChange={(e) =>
                    setEditingCol((p) => ({ ...p, slug: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 font-mono text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Season / Subtitle
                </label>
                <input
                  value={editingCol.season || ""}
                  onChange={(e) =>
                    setEditingCol((p) => ({ ...p, season: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Display Order
                </label>
                <input
                  type="number"
                  value={editingCol.display_order ?? 0}
                  onChange={(e) =>
                    setEditingCol((p) => ({
                      ...p,
                      display_order: Number(e.target.value),
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingCol.published !== 0}
                    onChange={(e) =>
                      setEditingCol((p) => ({
                        ...p,
                        published: e.target.checked ? 1 : 0,
                      }))
                    }
                    className="h-3.5 w-3.5 accent-neutral-950"
                  />
                  <span>Published</span>
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Description
              </label>
              <textarea
                rows={3}
                value={editingCol.description || ""}
                onChange={(e) =>
                  setEditingCol((p) => ({ ...p, description: e.target.value }))
                }
                className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Cover Image URL
                </label>
                <div className="flex gap-1.5">
                  <input
                    value={editingCol.image || ""}
                    onChange={(e) =>
                      setEditingCol((p) => ({ ...p, image: e.target.value }))
                    }
                    className="h-9 flex-1 rounded border border-neutral-200 px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                  />
                  <label className="inline-flex h-9 items-center px-2.5 border border-neutral-200 rounded cursor-pointer dark:border-neutral-700">
                    <Upload className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f)
                          uploadImg(f, (url) =>
                            setEditingCol((p) => ({ ...p, image: url }))
                          );
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Hero Banner URL
                </label>
                <input
                  value={editingCol.hero_image || ""}
                  onChange={(e) =>
                    setEditingCol((p) => ({ ...p, hero_image: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </div>

            {/* Assign Products */}
            <div>
              <p className="mb-2 text-[11px] font-medium text-neutral-500">
                Products in Collection ({editingCol.productIds?.length ?? 0})
              </p>
              <div className="max-h-40 overflow-y-auto rounded border border-neutral-200 p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 dark:border-neutral-800">
                {allProducts.map((prod) => {
                  const checked = editingCol.productIds?.includes(prod.id) ?? false;
                  return (
                    <label
                      key={prod.id}
                      className="flex items-center gap-2 text-xs px-2 py-1 rounded hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setEditingCol((p) => {
                            const curr = p?.productIds ?? [];
                            return {
                              ...p,
                              productIds: e.target.checked
                                ? [...curr, prod.id]
                                : curr.filter((x) => x !== prod.id),
                            };
                          });
                        }}
                        className="h-3.5 w-3.5 accent-neutral-950"
                      />
                      <span className="truncate">{prod.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCol(null)}
                className="rounded border border-neutral-200 px-3.5 py-1.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-neutral-950 px-4 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                Save Collection
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Category Editor Modal */}
      {editingCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setEditingCat(null)}
            className="fixed inset-0 bg-black/50"
          />
          <form
            onSubmit={saveCategory}
            className="relative z-10 w-full max-w-md rounded-lg border border-neutral-200 bg-white p-6 space-y-4 dark:border-neutral-800 dark:bg-[#111113]"
          >
            <h3 className="text-sm font-semibold">
              {editingCat.id ? `Edit ${editingCat.name}` : "New Category"}
            </h3>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Category Name *
              </label>
              <input
                required
                value={editingCat.name || ""}
                onChange={(e) =>
                  setEditingCat((p) => ({
                    ...p,
                    name: e.target.value,
                    slug: p?.id
                      ? p.slug
                      : e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9\s-]/g, "")
                          .replace(/\s+/g, "-"),
                  }))
                }
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>

            {!editingCat.id && (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Slug *
                </label>
                <input
                  required
                  value={editingCat.slug || ""}
                  onChange={(e) =>
                    setEditingCat((p) => ({ ...p, slug: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 font-mono text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Parent Category (for Subcategories)
              </label>
              <select
                value={editingCat.parent_id || ""}
                onChange={(e) =>
                  setEditingCat((p) => ({
                    ...p,
                    parent_id: e.target.value || null,
                  }))
                }
                className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              >
                <option value="">None (Top-Level Category)</option>
                {categories
                  .filter((c) => c.id !== editingCat.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Tagline
              </label>
              <input
                value={editingCat.tagline || ""}
                onChange={(e) =>
                  setEditingCat((p) => ({ ...p, tagline: e.target.value }))
                }
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Display Order
                </label>
                <input
                  type="number"
                  value={editingCat.display_order ?? 0}
                  onChange={(e) =>
                    setEditingCat((p) => ({
                      ...p,
                      display_order: Number(e.target.value),
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingCat.published !== 0}
                    onChange={(e) =>
                      setEditingCat((p) => ({
                        ...p,
                        published: e.target.checked ? 1 : 0,
                      }))
                    }
                    className="h-3.5 w-3.5 accent-neutral-950"
                  />
                  <span>Published</span>
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Image URL
              </label>
              <input
                value={editingCat.image || ""}
                onChange={(e) =>
                  setEditingCat((p) => ({ ...p, image: e.target.value }))
                }
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCat(null)}
                className="rounded border border-neutral-200 px-3.5 py-1.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-neutral-950 px-4 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                Save Category
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.type === "col" ? "Collection" : "Category"}`}
        description={`Delete "${deleteTarget?.name}"? Products assigned to it will remain in the catalog.`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDeleteAction}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
