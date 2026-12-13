"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Tag, Check, Mail } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  ConfirmDialog,
  StatusPill,
} from "@/components/admin/AdminPrimitives";
import { formatINR } from "@/lib/utils";

interface PromotionRow {
  id: string;
  code: string;
  name: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_value: number;
  scope: "all" | "product" | "collection";
  target_id: string;
  first_order_only: number;
  usage_limit: number | null;
  usage_count: number;
  starts_at: string | null;
  expires_at: string | null;
  active: number;
}

export default function AdminMarketingPage() {
  const [promotions, setPromotions] = useState<PromotionRow[]>([]);
  const [newsletterCount, setNewsletterCount] = useState(0);
  const [products, setProducts] = useState<{ id: string; name: string }[]>([]);
  const [collections, setCollections] = useState<{ slug: string; name: string }[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    code: "",
    name: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: 15,
    minOrderValue: 0,
    scope: "all" as "all" | "product" | "collection",
    targetId: "",
    firstOrderOnly: false,
    usageLimit: "",
    startsAt: "",
    expiresAt: "",
    active: true,
  });

  const loadData = useCallback(async () => {
    const [pRes, prodRes, colRes] = await Promise.all([
      fetch("/api/admin/promotions"),
      fetch("/api/admin/products?pageSize=100"),
      fetch("/api/admin/collections"),
    ]);
    if (pRes.ok) {
      const d = (await pRes.json()) as {
        promotions: PromotionRow[];
        newsletterCount: number;
      };
      setPromotions(d.promotions);
      setNewsletterCount(d.newsletterCount);
    }
    if (prodRes.ok) {
      const d = (await prodRes.json()) as { products: { id: string; name: string }[] };
      setProducts(d.products);
    }
    if (colRes.ok) {
      const d = (await colRes.json()) as { collections: { slug: string; name: string }[] };
      setCollections(d.collections);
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: form.code,
        name: form.name,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderValue: Number(form.minOrderValue),
        scope: form.scope,
        targetId: form.targetId,
        firstOrderOnly: form.firstOrderOnly,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        active: form.active,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(d.error || "Failed to create promotion");
      return;
    }
    setModalOpen(false);
    setForm({
      code: "",
      name: "",
      discountType: "percentage",
      discountValue: 15,
      minOrderValue: 0,
      scope: "all",
      targetId: "",
      firstOrderOnly: false,
      usageLimit: "",
      startsAt: "",
      expiresAt: "",
      active: true,
    });
    flash("Promotion created and active on checkout");
    loadData();
  };

  const toggleActive = async (p: PromotionRow) => {
    const res = await fetch(`/api/admin/promotions/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: p.active !== 1 }),
    });
    if (res.ok) {
      flash(`${p.code} ${p.active === 1 ? "paused" : "activated"}`);
      loadData();
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const res = await fetch(`/api/admin/promotions/${deleteId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      flash("Promotion deleted");
      loadData();
    }
    setDeleteId(null);
  };

  return (
    <div>
      <AdminPageHeader
        title="Marketing & Promotions"
        description="Discount codes, product/collection offers, and newsletter audience."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-neutral-950 px-3.5 py-2 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Discount Code</span>
          </button>
        }
      />

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          <span>{notice}</span>
        </div>
      )}

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <AdminCard className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
            Active Promotions
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {promotions.filter((p) => p.active === 1).length}
          </p>
        </AdminCard>
        <AdminCard className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
            Total Code Redemptions
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {promotions.reduce((s, p) => s + p.usage_count, 0)}
          </p>
        </AdminCard>
        <AdminCard className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Newsletter Dispatch List
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {newsletterCount}
            </p>
          </div>
          <Mail className="h-5 w-5 text-neutral-400" />
        </AdminCard>
      </div>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Campaign Name</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Rules & Scope</th>
                <th className="px-4 py-3">Redemptions</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {promotions.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <Tag className="h-3 w-3 text-neutral-400" />
                      {p.code}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {p.discount_type === "percentage"
                      ? `${p.discount_value}% OFF`
                      : `${formatINR(p.discount_value)} OFF`}
                  </td>
                  <td className="px-4 py-3 text-[11px] text-neutral-500">
                    <span>Scope: {p.scope}</span>
                    {p.min_order_value > 0 && (
                      <span> · Min {formatINR(p.min_order_value)}</span>
                    )}
                    {p.first_order_only === 1 && <span> · First order only</span>}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {p.usage_count}
                    {p.usage_limit ? ` / ${p.usage_limit}` : " / ∞"}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(p)}
                      className="cursor-pointer"
                    >
                      <StatusPill
                        status={p.active === 1 ? "active" : "draft"}
                      />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteId(p.id)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <form
            onSubmit={handleCreate}
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg border border-neutral-200 bg-white p-6 space-y-4 dark:border-neutral-800 dark:bg-[#111113]"
          >
            <h3 className="text-sm font-semibold">Create Discount Code</h3>
            {error && (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Promo Code *
                </label>
                <input
                  required
                  value={form.code}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                  }
                  placeholder="AW26DROP"
                  className="h-9 w-full rounded border border-neutral-200 px-3 font-mono text-xs uppercase dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Campaign Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Winter Capsule Launch"
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Type
                </label>
                <select
                  value={form.discountType}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      discountType: e.target.value as "percentage" | "fixed",
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 bg-white px-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed (₹)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Value *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.discountValue}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      discountValue: Number(e.target.value),
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Min Order (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.minOrderValue}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      minOrderValue: Number(e.target.value),
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Applies To
                </label>
                <select
                  value={form.scope}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      scope: e.target.value as "all" | "product" | "collection",
                      targetId: "",
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 bg-white px-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                >
                  <option value="all">Entire Store</option>
                  <option value="collection">Specific Collection</option>
                  <option value="product">Specific Product</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Usage Limit
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                  value={form.usageLimit}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, usageLimit: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </div>

            {form.scope === "collection" && (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Target Collection
                </label>
                <select
                  value={form.targetId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, targetId: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                >
                  <option value="">Select collection</option>
                  {collections.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {form.scope === "product" && (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Target Product
                </label>
                <select
                  value={form.targetId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, targetId: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                >
                  <option value="">Select product</option>
                  {products.map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Starts At
                </label>
                <input
                  type="date"
                  value={form.startsAt}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, startsAt: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Expires At
                </label>
                <input
                  type="date"
                  value={form.expiresAt}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, expiresAt: e.target.value }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={form.firstOrderOnly}
                onChange={(e) =>
                  setForm((p) => ({ ...p, firstOrderOnly: e.target.checked }))
                }
                className="h-3.5 w-3.5 accent-neutral-950"
              />
              <span>First-time customers only</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded border border-neutral-200 px-3.5 py-1.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-neutral-950 px-4 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                Create Code
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Promotion"
        description="Remove this promo code permanently?"
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
