"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, AlertTriangle, Check, Plus, Minus } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  TableSkeleton,
} from "@/components/admin/AdminPrimitives";
import { formatINR } from "@/lib/utils";

interface InventoryVariantRow {
  id: string;
  product_id: string;
  product_name: string;
  size: string;
  color_name: string;
  color_hex: string;
  sku: string;
  stock_qty: number;
  low_stock_threshold: number;
  price: number;
  cost_price: number | null;
}

interface InventoryTxRow {
  id: string;
  product_name: string | null;
  sku: string;
  delta: number;
  previous_qty: number;
  new_qty: number;
  reason: string;
  reference_type: string;
  actor_name: string;
  created_at: string;
}

interface InventorySummary {
  totalSkus: number;
  totalUnits: number;
  lowStockCount: number;
  outOfStockCount: number;
  retailValuation: number;
  costValuation: number;
}

export default function AdminInventoryPage() {
  const [variants, setVariants] = useState<InventoryVariantRow[]>([]);
  const [transactions, setTransactions] = useState<InventoryTxRow[]>([]);
  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"stock" | "ledger">("stock");

  const [adjusting, setAdjusting] = useState<InventoryVariantRow | null>(null);
  const [adjMode, setAdjMode] = useState<"delta" | "set">("delta");
  const [adjQty, setAdjQty] = useState("10");
  const [adjReason, setAdjReason] = useState("Supplier restock");
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkEdits, setBulkEdits] = useState<Record<string, number>>({});
  const [bulkReason, setBulkReason] = useState("Cycle count reconciliation");
  const [notice, setNotice] = useState<string | null>(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ filter });
    if (q) params.set("q", q);
    try {
      const res = await fetch(`/api/admin/inventory?${params.toString()}`);
      if (res.ok) {
        const d = (await res.json()) as {
          variants: InventoryVariantRow[];
          transactions: InventoryTxRow[];
          summary: InventorySummary;
        };
        setVariants(d.variants);
        setTransactions(d.transactions);
        setSummary(d.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [filter, q]);

  useEffect(() => {
    const t = window.setTimeout(loadInventory, 150);
    return () => window.clearTimeout(t);
  }, [loadInventory]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3000);
  };

  const submitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjusting) return;
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        adjustments: [
          {
            variantId: adjusting.id,
            mode: adjMode,
            quantity: Number(adjQty),
            reason: adjReason,
          },
        ],
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      flash(d.error || "Adjustment failed");
      return;
    }
    setAdjusting(null);
    flash("Inventory adjusted & logged");
    loadInventory();
  };

  const saveBulkUpdates = async () => {
    const entries = Object.entries(bulkEdits);
    if (entries.length === 0) {
      setBulkMode(false);
      return;
    }
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        adjustments: entries.map(([variantId, quantity]) => ({
          variantId,
          mode: "set",
          quantity,
          reason: bulkReason || "Bulk stock update",
        })),
      }),
    });
    if (res.ok) {
      setBulkEdits({});
      setBulkMode(false);
      flash(`Updated ${entries.length} SKU(s)`);
      loadInventory();
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Inventory"
        description="SKU-level variant stock tracking with transactional movement history."
        actions={
          bulkMode ? (
            <div className="flex items-center gap-2">
              <input
                value={bulkReason}
                onChange={(e) => setBulkReason(e.target.value)}
                placeholder="Bulk update reason"
                className="h-9 rounded border border-neutral-300 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
              <button
                type="button"
                onClick={saveBulkUpdates}
                className="rounded-md bg-neutral-950 px-3.5 py-2 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                Save Bulk ({Object.keys(bulkEdits).length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setBulkMode(false);
                  setBulkEdits({});
                }}
                className="rounded-md border border-neutral-200 px-3 py-2 text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setBulkMode(true)}
              className="rounded-md border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 cursor-pointer"
            >
              Bulk Stock Update
            </button>
          )
        }
      />

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-4 py-2.5 text-xs font-medium dark:border-neutral-800 dark:bg-neutral-900">
          <Check className="h-3.5 w-3.5 text-emerald-500" />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI Summary Strip */}
      {summary && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { label: "Tracked SKUs", value: String(summary.totalSkus) },
            { label: "Total Units", value: String(summary.totalUnits) },
            {
              label: "Low Stock Alerts",
              value: String(summary.lowStockCount),
              warn: summary.lowStockCount > 0,
            },
            {
              label: "Out of Stock",
              value: String(summary.outOfStockCount),
              danger: summary.outOfStockCount > 0,
            },
            {
              label: "Retail Stock Value",
              value: formatINR(summary.retailValuation),
            },
          ].map((stat) => (
            <AdminCard key={stat.label} className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                {stat.label}
              </p>
              <p
                className={`mt-1 text-xl font-semibold tabular-nums ${
                  stat.danger
                    ? "text-red-600"
                    : stat.warn
                      ? "text-amber-600"
                      : ""
                }`}
              >
                {stat.value}
              </p>
            </AdminCard>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("stock")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              tab === "stock"
                ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                : "border border-neutral-200 dark:border-neutral-800"
            }`}
          >
            Variant Stock Matrix
          </button>
          <button
            type="button"
            onClick={() => setTab("ledger")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              tab === "ledger"
                ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                : "border border-neutral-200 dark:border-neutral-800"
            }`}
          >
            Movement History ({transactions.length})
          </button>
        </div>

        {tab === "stock" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search SKU or product..."
                className="h-9 rounded-md border border-neutral-200 pl-8 pr-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
              />
            </div>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="h-9 rounded-md border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
            >
              <option value="all">All Variants</option>
              <option value="low">Low Stock Only</option>
              <option value="out">Out of Stock</option>
              <option value="in">Healthy Stock</option>
            </select>
          </div>
        )}
      </div>

      {tab === "stock" ? (
        <AdminCard className="overflow-hidden">
          {loading ? (
            <TableSkeleton rows={6} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Variant</th>
                    <th className="px-4 py-3">Stock Qty</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {variants.map((v) => {
                    const isOut = v.stock_qty === 0;
                    const isLow =
                      v.stock_qty > 0 && v.stock_qty <= v.low_stock_threshold;
                    return (
                      <tr key={v.id}>
                        <td className="px-4 py-3 font-mono text-[11px] font-medium">
                          {v.sku}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/admin/products/${v.product_id}`}
                            className="font-medium hover:underline"
                          >
                            {v.product_name}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-neutral-300"
                              style={{ backgroundColor: v.color_hex }}
                            />
                            <span>
                              {v.color_name} · {v.size}
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums font-semibold">
                          {bulkMode ? (
                            <input
                              type="number"
                              min={0}
                              value={bulkEdits[v.id] ?? v.stock_qty}
                              onChange={(e) =>
                                setBulkEdits((prev) => ({
                                  ...prev,
                                  [v.id]: Math.max(0, Number(e.target.value)),
                                }))
                              }
                              className="h-8 w-20 rounded border border-neutral-300 px-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                            />
                          ) : (
                            v.stock_qty
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {isOut ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600">
                              <AlertTriangle className="h-3 w-3" /> Out of stock
                            </span>
                          ) : isLow ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                              <AlertTriangle className="h-3 w-3" /> Low stock
                            </span>
                          ) : (
                            <span className="text-[11px] text-emerald-600">
                              In stock
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjusting(v);
                              setAdjMode("delta");
                              setAdjQty("10");
                              setAdjReason("Supplier restock");
                            }}
                            className="rounded border border-neutral-200 px-2.5 py-1 text-[11px] font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800 cursor-pointer"
                          >
                            Adjust
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>
      ) : (
        <AdminCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Delta</th>
                  <th className="px-4 py-3">Stock Change</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-4 py-3 text-[11px] text-neutral-500 tabular-nums">
                      {tx.created_at.replace("T", " ").slice(0, 16)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      {tx.sku}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-semibold">
                      <span
                        className={`inline-flex items-center gap-0.5 ${
                          tx.delta >= 0 ? "text-emerald-600" : "text-red-600"
                        }`}
                      >
                        {tx.delta >= 0 ? (
                          <Plus className="h-3 w-3" />
                        ) : (
                          <Minus className="h-3 w-3" />
                        )}
                        {Math.abs(tx.delta)}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-neutral-500">
                      {tx.previous_qty} → {tx.new_qty}
                    </td>
                    <td className="px-4 py-3">{tx.reason}</td>
                    <td className="px-4 py-3 text-neutral-500">{tx.actor_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminCard>
      )}

      {/* Single SKU Adjustment Modal */}
      {adjusting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setAdjusting(null)}
            className="fixed inset-0 bg-black/50"
          />
          <form
            onSubmit={submitAdjustment}
            className="relative z-10 w-full max-w-md rounded-lg border border-neutral-200 bg-white p-6 space-y-4 dark:border-neutral-800 dark:bg-[#111113]"
          >
            <h3 className="text-sm font-semibold">
              Adjust Stock: {adjusting.sku}
            </h3>
            <p className="text-xs text-neutral-500">
              {adjusting.product_name} ({adjusting.color_name} · {adjusting.size}) — Current stock:{" "}
              <strong className="text-neutral-950 dark:text-white">
                {adjusting.stock_qty}
              </strong>
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Adjustment Mode
                </label>
                <select
                  value={adjMode}
                  onChange={(e) => setAdjMode(e.target.value as "delta" | "set")}
                  className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                >
                  <option value="delta">Add / Subtract (+/-)</option>
                  <option value="set">Set Exact Quantity</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Quantity
                </label>
                <input
                  type="number"
                  required
                  value={adjQty}
                  onChange={(e) => setAdjQty(e.target.value)}
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Audit Reason *
              </label>
              <input
                required
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder="e.g. Supplier restock, Damaged item write-off"
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjusting(null)}
                className="rounded border border-neutral-200 px-3.5 py-1.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-neutral-950 px-4 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                Record Adjustment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
