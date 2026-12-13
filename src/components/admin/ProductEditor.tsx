"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Upload,
  Star,
  Sparkles,
  Check,
} from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
} from "@/components/admin/AdminPrimitives";

export interface VariantFormRow {
  id?: string;
  size: string;
  colorName: string;
  colorHex: string;
  sku: string;
  barcode: string;
  priceOverride: string;
  stockQty: number;
  lowStockThreshold: number;
  imageUrl: string;
  available: boolean;
}

export interface ProductEditorInitial {
  id?: string;
  name: string;
  slug: string;
  subtitle: string;
  shortDescription: string;
  description: string;
  brand: string;
  categorySlug: string;
  collectionSlug: string;
  tags: string;
  price: number;
  compareAtPrice: string;
  costPrice: string;
  status: "draft" | "active" | "archived";
  featured: boolean;
  isNewArrival: boolean;
  isBestseller: boolean;
  badge: string;
  gsm: string;
  fit: string;
  modelNote: string;
  fabricDetails: string;
  washCare: string;
  sizeGuideType: "tops" | "bottoms" | "accessories";
  seoTitle: string;
  seoDescription: string;
  images: { url: string; isPrimary: boolean }[];
  variants: VariantFormRow[];
}

const DEFAULT_INITIAL: ProductEditorInitial = {
  name: "",
  slug: "",
  subtitle: "",
  shortDescription: "",
  description: "",
  brand: "DONKU",
  categorySlug: "t-shirts",
  collectionSlug: "concrete-echoes",
  tags: "Streetwear, Heavyweight",
  price: 2999,
  compareAtPrice: "",
  costPrice: "1200",
  status: "draft",
  featured: false,
  isNewArrival: true,
  isBestseller: false,
  badge: "New Arrival",
  gsm: "260 GSM",
  fit: "Oversized Boxy Fit",
  modelNote: 'Model is 6\'0" wearing size L.',
  fabricDetails: "100% Combed Organic Cotton\nReinforced high-density rib collar",
  washCare: "Machine wash cold inside out\nDry flat in shade",
  sizeGuideType: "tops",
  seoTitle: "",
  seoDescription: "",
  images: [{ url: "/images/prod-tee-bone.jpg", isPrimary: true }],
  variants: [
    {
      size: "M",
      colorName: "Obsidian Black",
      colorHex: "#141414",
      sku: "DK-NEW-OBS-M",
      barcode: "",
      priceOverride: "",
      stockQty: 15,
      lowStockThreshold: 5,
      imageUrl: "/images/prod-tee-bone.jpg",
      available: true,
    },
    {
      size: "L",
      colorName: "Obsidian Black",
      colorHex: "#141414",
      sku: "DK-NEW-OBS-L",
      barcode: "",
      priceOverride: "",
      stockQty: 15,
      lowStockThreshold: 5,
      imageUrl: "/images/prod-tee-bone.jpg",
      available: true,
    },
  ],
};

function slugify(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function ProductEditor({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: ProductEditorInitial;
}) {
  const router = useRouter();
  const [form, setForm] = useState<ProductEditorInitial>(
    initial ?? DEFAULT_INITIAL
  );
  const [categories, setCategories] = useState<{ slug: string; name: string }[]>(
    []
  );
  const [collections, setCollections] = useState<
    { slug: string; name: string }[]
  >([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Matrix generator inputs
  const [matrixColorName, setMatrixColorName] = useState("Bone Cream");
  const [matrixColorHex, setMatrixColorHex] = useState("#E8E3D9");
  const [matrixSizes, setMatrixSizes] = useState<string[]>(["S", "M", "L", "XL"]);
  const [matrixStock, setMatrixStock] = useState(12);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/categories").then((r) => r.json()),
      fetch("/api/admin/collections").then((r) => r.json()),
    ]).then(([catData, colData]) => {
      if (catData.categories) setCategories(catData.categories);
      if (colData.collections) setCollections(colData.collections);
    });
  }, []);

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || "Image upload failed");
      } else {
        setForm((prev) => ({
          ...prev,
          images: [
            ...prev.images,
            { url: data.url!, isPrimary: prev.images.length === 0 },
          ],
        }));
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const generateMatrix = () => {
    const prefix = (form.slug || "DK")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    const colorCode = matrixColorName
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase();

    const existingKeys = new Set(
      form.variants.map((v) => `${v.size}::${v.colorName.toLowerCase()}`)
    );

    const added: VariantFormRow[] = [];
    for (const sz of matrixSizes) {
      const key = `${sz}::${matrixColorName.toLowerCase()}`;
      if (existingKeys.has(key)) continue;
      added.push({
        size: sz,
        colorName: matrixColorName,
        colorHex: matrixColorHex,
        sku: `DK-${prefix}-${colorCode}-${sz}`,
        barcode: "",
        priceOverride: "",
        stockQty: matrixStock,
        lowStockThreshold: 5,
        imageUrl: form.images[0]?.url || "",
        available: true,
      });
    }
    if (added.length > 0) {
      setForm((prev) => ({ ...prev, variants: [...prev.variants, ...added] }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(null);

    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        subtitle: form.subtitle.trim(),
        shortDescription: form.shortDescription.trim(),
        description: form.description.trim(),
        brand: form.brand.trim() || "DONKU",
        categorySlug: form.categorySlug,
        collectionSlug: form.collectionSlug,
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        costPrice: form.costPrice !== "" ? Number(form.costPrice) : null,
        status: form.status,
        featured: form.featured,
        isNewArrival: form.isNewArrival,
        isBestseller: form.isBestseller,
        badge: form.badge || null,
        gsm: form.gsm || null,
        fit: form.fit,
        modelNote: form.modelNote,
        fabricDetails: form.fabricDetails
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        washCare: form.washCare
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        sizeGuideType: form.sizeGuideType,
        seoTitle: form.seoTitle || `${form.name} | DONKU`,
        seoDescription: form.seoDescription || form.description.slice(0, 155),
        images: form.images,
        variants: form.variants.map((v) => ({
          id: v.id,
          size: v.size,
          colorName: v.colorName,
          colorHex: v.colorHex,
          sku: v.sku,
          barcode: v.barcode,
          priceOverride: v.priceOverride ? Number(v.priceOverride) : null,
          stockQty: Number(v.stockQty),
          lowStockThreshold: Number(v.lowStockThreshold),
          imageUrl: v.imageUrl,
          available: v.available,
        })),
      };

      const url =
        mode === "create"
          ? "/api/admin/products"
          : `/api/admin/products/${initial?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { id?: string; error?: string };

      if (!res.ok) {
        setError(data.error || "Failed to save product");
        setSaving(false);
        return;
      }

      if (mode === "create" && data.id) {
        router.push(`/admin/products/${data.id}`);
        router.refresh();
      } else {
        setSavedNotice("Product saved & storefront cache invalidated.");
        setSaving(false);
      }
    } catch {
      setError("Network error while saving product");
      setSaving(false);
    }
  };

  const marginPercent =
    form.costPrice && Number(form.price) > 0
      ? Math.round(
          ((Number(form.price) - Number(form.costPrice)) / Number(form.price)) *
            100
        )
      : null;

  return (
    <form onSubmit={handleSubmit}>
      <AdminPageHeader
        title={mode === "create" ? "Create Product" : `Edit: ${form.name}`}
        description="Canonical product data shared between Admin and the customer storefront."
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-neutral-950 px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950 cursor-pointer"
            >
              {saving
                ? "Saving..."
                : mode === "create"
                  ? "Save Product"
                  : "Save Changes"}
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Left Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Basic Details */}
          <AdminCard className="p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Basic Information
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Product Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name,
                      slug: mode === "create" ? slugify(name) : prev.slug,
                    }));
                  }}
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-sm dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  URL Slug *
                </label>
                <input
                  required
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 font-mono text-xs dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Subtitle / Short Description
                </label>
                <input
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      subtitle: e.target.value,
                      shortDescription: e.target.value,
                    }))
                  }
                  placeholder="500 GSM Pigment-Dyed French Terry"
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Brand
                </label>
                <input
                  value={form.brand}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, brand: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                Full Description
              </label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                className="w-full rounded border border-neutral-200 p-3 text-xs leading-relaxed dark:border-neutral-800 dark:bg-neutral-900"
              />
            </div>
          </AdminCard>

          {/* Media Manager */}
          <AdminCard className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Media Gallery
              </h2>
              <label className="inline-flex items-center gap-1.5 rounded border border-neutral-200 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploading ? "Uploading..." : "Upload Image"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadFile}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Or paste image path/URL (e.g. /images/prod-hoodie-bone.jpg)"
                className="h-9 flex-1 rounded border border-neutral-200 px-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newImageUrl.trim()) return;
                  setForm((prev) => ({
                    ...prev,
                    images: [
                      ...prev.images,
                      {
                        url: newImageUrl.trim(),
                        isPrimary: prev.images.length === 0,
                      },
                    ],
                  }));
                  setNewImageUrl("");
                }}
                className="rounded border border-neutral-200 px-3 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-700 cursor-pointer"
              >
                Add URL
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {form.images.map((img, idx) => (
                <div
                  key={img.url + idx}
                  className="group relative rounded border border-neutral-200 p-1.5 dark:border-neutral-800"
                >
                  <div className="relative aspect-[3/4] overflow-hidden rounded bg-neutral-100">
                    <Image
                      src={img.url}
                      alt={`Media ${idx + 1}`}
                      fill
                      sizes="150px"
                      className="object-cover"
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          images: prev.images.map((im, i) => ({
                            ...im,
                            isPrimary: i === idx,
                          })),
                        }))
                      }
                      className={`inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer ${
                        img.isPrimary ? "text-amber-600" : "text-neutral-400"
                      }`}
                    >
                      <Star className="h-3 w-3" />
                      <span>{img.isPrimary ? "Primary" : "Set"}</span>
                    </button>
                    <div className="flex items-center gap-0.5">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => {
                              const next = [...prev.images];
                              [next[idx - 1], next[idx]] = [
                                next[idx],
                                next[idx - 1],
                              ];
                              return { ...prev, images: next };
                            })
                          }
                          className="p-0.5 text-neutral-400 hover:text-neutral-900 cursor-pointer"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                      )}
                      {idx < form.images.length - 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => {
                              const next = [...prev.images];
                              [next[idx + 1], next[idx]] = [
                                next[idx],
                                next[idx + 1],
                              ];
                              return { ...prev, images: next };
                            })
                          }
                          className="p-0.5 text-neutral-400 hover:text-neutral-900 cursor-pointer"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, i) => i !== idx),
                          }))
                        }
                        className="p-0.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

          {/* Variants Matrix */}
          <AdminCard className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Variants & Size/Colour Stock ({form.variants.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    variants: [
                      ...prev.variants,
                      {
                        size: "M",
                        colorName: "Obsidian Black",
                        colorHex: "#141414",
                        sku: `DK-${Date.now().toString().slice(-5)}`,
                        barcode: "",
                        priceOverride: "",
                        stockQty: 10,
                        lowStockThreshold: 5,
                        imageUrl: prev.images[0]?.url || "",
                        available: true,
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded border border-neutral-200 px-2.5 py-1 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Row</span>
              </button>
            </div>

            {/* Quick Matrix Builder */}
            <div className="rounded-md border border-dashed border-neutral-300 bg-neutral-50/70 p-3 dark:border-neutral-700 dark:bg-neutral-900/40">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <Sparkles className="h-3 w-3" />
                <span>Quick Variant Generator</span>
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <input
                  value={matrixColorName}
                  onChange={(e) => setMatrixColorName(e.target.value)}
                  placeholder="Color name"
                  className="h-8 rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={matrixColorHex}
                    onChange={(e) => setMatrixColorHex(e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded border border-neutral-200"
                  />
                  <input
                    type="number"
                    min={0}
                    value={matrixStock}
                    onChange={(e) => setMatrixStock(Number(e.target.value))}
                    placeholder="Stock"
                    className="h-8 w-full rounded border border-neutral-200 bg-white px-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                  />
                </div>
                <div className="flex flex-wrap gap-1 items-center">
                  {["XS", "S", "M", "L", "XL", "XXL"].map((sz) => {
                    const on = matrixSizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          setMatrixSizes((prev) =>
                            on ? prev.filter((x) => x !== sz) : [...prev, sz]
                          )
                        }
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                          on
                            ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                            : "border border-neutral-200 text-neutral-500"
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={generateMatrix}
                  className="h-8 rounded bg-neutral-950 px-3 text-[11px] font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 cursor-pointer"
                >
                  Generate SKUs
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-200 text-[10px] uppercase tracking-wider text-neutral-500 dark:border-neutral-800">
                  <tr>
                    <th className="py-2 pr-2">Size</th>
                    <th className="py-2 pr-2">Colour</th>
                    <th className="py-2 pr-2">SKU</th>
                    <th className="py-2 pr-2">Stock</th>
                    <th className="py-2 pr-2">Price Ovrd</th>
                    <th className="py-2 pr-2">Avail</th>
                    <th className="py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {form.variants.map((v, idx) => (
                    <tr key={v.id || idx}>
                      <td className="py-2 pr-2">
                        <input
                          value={v.size}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((row, i) =>
                                i === idx ? { ...row, size: e.target.value } : row
                              ),
                            }))
                          }
                          className="h-8 w-14 rounded border border-neutral-200 px-2 text-xs dark:border-neutral-800 dark:bg-neutral-900"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={v.colorHex}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                variants: prev.variants.map((row, i) =>
                                  i === idx
                                    ? { ...row, colorHex: e.target.value }
                                    : row
                                ),
                              }))
                            }
                            className="h-7 w-7 shrink-0 rounded border border-neutral-200 cursor-pointer"
                          />
                          <input
                            value={v.colorName}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                variants: prev.variants.map((row, i) =>
                                  i === idx
                                    ? { ...row, colorName: e.target.value }
                                    : row
                                ),
                              }))
                            }
                            className="h-8 w-28 rounded border border-neutral-200 px-2 text-xs dark:border-neutral-800 dark:bg-neutral-900"
                          />
                        </div>
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          required
                          value={v.sku}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((row, i) =>
                                i === idx ? { ...row, sku: e.target.value } : row
                              ),
                            }))
                          }
                          className="h-8 w-32 rounded border border-neutral-200 px-2 font-mono text-[11px] dark:border-neutral-800 dark:bg-neutral-900"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          min={0}
                          value={v.stockQty}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((row, i) =>
                                i === idx
                                  ? { ...row, stockQty: Number(e.target.value) }
                                  : row
                              ),
                            }))
                          }
                          className="h-8 w-16 rounded border border-neutral-200 px-2 text-xs tabular-nums dark:border-neutral-800 dark:bg-neutral-900"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          placeholder="—"
                          value={v.priceOverride}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((row, i) =>
                                i === idx
                                  ? { ...row, priceOverride: e.target.value }
                                  : row
                              ),
                            }))
                          }
                          className="h-8 w-20 rounded border border-neutral-200 px-2 text-xs tabular-nums dark:border-neutral-800 dark:bg-neutral-900"
                        />
                      </td>
                      <td className="py-2 pr-2 text-center">
                        <input
                          type="checkbox"
                          checked={v.available}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((row, i) =>
                                i === idx
                                  ? { ...row, available: e.target.checked }
                                  : row
                              ),
                            }))
                          }
                          className="h-3.5 w-3.5 accent-neutral-950"
                        />
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          disabled={form.variants.length <= 1}
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.filter((_, i) => i !== idx),
                            }))
                          }
                          className="p-1 text-neutral-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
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

          {/* Fashion Specifications */}
          <AdminCard className="p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Fashion & Fabric Specifications
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  GSM / Fabric Weight
                </label>
                <input
                  value={form.gsm}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, gsm: e.target.value }))
                  }
                  placeholder="500 GSM"
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Fit Profile
                </label>
                <input
                  value={form.fit}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, fit: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Size Guide Chart
                </label>
                <select
                  value={form.sizeGuideType}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      sizeGuideType: e.target.value as
                        | "tops"
                        | "bottoms"
                        | "accessories",
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <option value="tops">Tops (Chest / Shoulder / Length)</option>
                  <option value="bottoms">Bottoms (Waist / Outseam / Hem)</option>
                  <option value="accessories">Accessories Dimensions</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                Model Note
              </label>
              <input
                value={form.modelNote}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, modelNote: e.target.value }))
                }
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Fabric & Material Composition (one per line)
                </label>
                <textarea
                  rows={4}
                  value={form.fabricDetails}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      fabricDetails: e.target.value,
                    }))
                  }
                  className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Wash & Care Instructions (one per line)
                </label>
                <textarea
                  rows={4}
                  value={form.washCare}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, washCare: e.target.value }))
                  }
                  className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>
            </div>
          </AdminCard>
        </div>

        {/* Right Sidebar Column */}
        <div className="space-y-6 lg:col-span-4">
          {/* Status & Organization */}
          <AdminCard className="p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Visibility & Status
            </h2>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                Product Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    status: e.target.value as "draft" | "active" | "archived",
                  }))
                }
                className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
              >
                <option value="draft">Draft (Hidden from Storefront)</option>
                <option value="active">Active (Live on Storefront)</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                Category *
              </label>
              <select
                value={form.categorySlug}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, categorySlug: e.target.value }))
                }
                className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                Collection
              </label>
              <select
                value={form.collectionSlug}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    collectionSlug: e.target.value,
                  }))
                }
                className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
              >
                <option value="">None</option>
                {collections.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                Badge Label
              </label>
              <select
                value={form.badge}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, badge: e.target.value }))
                }
                className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
              >
                <option value="">None</option>
                <option value="New Arrival">New Arrival</option>
                <option value="Bestseller">Bestseller</option>
                <option value="Limited Drop">Limited Drop</option>
                <option value="Archive">Archive</option>
              </select>
            </div>

            <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              {[
                { key: "featured" as const, label: "Featured Product" },
                { key: "isNewArrival" as const, label: "Show in Latest Drops" },
                { key: "isBestseller" as const, label: "Show in Bestsellers" },
              ].map((flag) => (
                <label
                  key={flag.key}
                  className="flex items-center justify-between text-xs cursor-pointer"
                >
                  <span>{flag.label}</span>
                  <input
                    type="checkbox"
                    checked={form[flag.key]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [flag.key]: e.target.checked,
                      }))
                    }
                    className="h-3.5 w-3.5 accent-neutral-950"
                  />
                </label>
              ))}
            </div>
          </AdminCard>

          {/* Pricing */}
          <AdminCard className="p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Pricing (INR ₹)
            </h2>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                Selling Price (₹) *
              </label>
              <input
                type="number"
                required
                min={1}
                value={form.price}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, price: Number(e.target.value) }))
                }
                className="h-9 w-full rounded border border-neutral-200 px-3 text-sm font-semibold tabular-nums dark:border-neutral-800 dark:bg-neutral-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Compare-At (₹)
                </label>
                <input
                  type="number"
                  value={form.compareAtPrice}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      compareAtPrice: e.target.value,
                    }))
                  }
                  placeholder="Optional"
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs tabular-nums dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Cost Price (₹)
                </label>
                <input
                  type="number"
                  value={form.costPrice}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, costPrice: e.target.value }))
                  }
                  placeholder="Optional"
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs tabular-nums dark:border-neutral-800 dark:bg-neutral-900"
                />
              </div>
            </div>

            {marginPercent !== null && (
              <div className="flex justify-between rounded bg-neutral-50 px-3 py-2 text-xs dark:bg-neutral-900">
                <span className="text-neutral-500">Gross Margin</span>
                <span className="font-semibold text-emerald-600">
                  {marginPercent}% (₹
                  {(Number(form.price) - Number(form.costPrice)).toLocaleString(
                    "en-IN"
                  )}
                  )
                </span>
              </div>
            )}
          </AdminCard>

          {/* SEO & Tags */}
          <AdminCard className="p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              SEO & Tags
            </h2>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                Tags (comma-separated)
              </label>
              <input
                value={form.tags}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, tags: e.target.value }))
                }
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                SEO Title
              </label>
              <input
                value={form.seoTitle}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, seoTitle: e.target.value }))
                }
                placeholder={`${form.name || "Product"} | DONKU`}
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                SEO Meta Description
              </label>
              <textarea
                rows={3}
                value={form.seoDescription}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    seoDescription: e.target.value,
                  }))
                }
                className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
              />
            </div>
          </AdminCard>
        </div>
      </div>
    </form>
  );
}
