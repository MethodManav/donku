"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AlertTriangle, Clock, ArrowUpRight, Info } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  StatusPill,
} from "@/components/admin/AdminPrimitives";
import { formatINR } from "@/lib/utils";
import type { DateRangeKey } from "@/lib/services/metrics";

interface OverviewPayload {
  kpis: {
    totalRevenue: number;
    prevRevenue: number;
    totalOrders: number;
    prevOrders: number;
    aov: number;
    prevAov: number;
    totalCustomers: number;
    grossProfit: number | null;
    conversionRate: number | null;
    conversionNote: string;
  };
  charts: {
    timeSeries: Array<{ date: string; revenue: number; orders: number }>;
    topProducts: Array<{ name: string; revenue: number; units: number }>;
    salesByCollection: Array<{ name: string; revenue: number; units: number }>;
    salesByCountry: Array<{ country: string; revenue: number; orders: number }>;
    customerSplit: Array<{ name: string; value: number }>;
    statusDistribution: Array<{ status: string; count: number }>;
  };
  widgets: {
    recentOrders: Array<{
      id: string;
      order_number: string;
      customer_name: string;
      total: number;
      payment_status: string;
      fulfillment_status: string;
      created_at: string;
    }>;
    lowStockAlerts: Array<{
      id: string;
      product_id: string;
      product_name: string;
      sku: string;
      size: string;
      color_name: string;
      stock_qty: number;
    }>;
    recentActivity: Array<{
      id: string;
      actor_name: string;
      action: string;
      resource_type: string;
      resource_id: string;
      created_at: string;
    }>;
    pendingActions: {
      pendingOrdersCount: number;
      pendingReturnsCount: number;
      lowStockCount: number;
    };
  };
}

const DATE_RANGES: { key: DateRangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "90d", label: "90D" },
  { key: "year", label: "This Year" },
  { key: "custom", label: "Custom" },
];

function calcDelta(current: number, previous: number): string | null {
  if (previous === 0) return current > 0 ? "+100%" : null;
  const pct = Math.round(((current - previous) / previous) * 100);
  return `${pct >= 0 ? "+" : ""}${pct}% vs prev`;
}

export default function AdminOverviewPage() {
  const [range, setRange] = useState<DateRangeKey>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ range });
    if (range === "custom" && customFrom && customTo) {
      params.set("from", customFrom);
      params.set("to", customTo);
    }
    try {
      const res = await fetch(`/api/admin/overview?${params.toString()}`);
      if (res.ok) {
        setData((await res.json()) as OverviewPayload);
      }
    } finally {
      setLoading(false);
    }
  }, [range, customFrom, customTo]);

  useEffect(() => {
    if (range === "custom" && (!customFrom || !customTo)) return;
    const id = window.setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => window.clearTimeout(id);
  }, [range, customFrom, customTo, loadOverview]);

  return (
    <div>
      <AdminPageHeader
        title="Overview"
        description="Real-time business performance computed directly from canonical database records."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {DATE_RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                  range === r.key
                    ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                    : "border border-neutral-200 bg-white text-neutral-600 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                }`}
              >
                {r.label}
              </button>
            ))}
            {range === "custom" && (
              <div className="flex items-center gap-1.5 ml-1">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="h-8 rounded border border-neutral-200 px-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="h-8 rounded border border-neutral-200 px-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            )}
          </div>
        }
      />

      {loading || !data ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-24 rounded-lg bg-neutral-200 dark:bg-neutral-800"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            <AdminCard className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Total Revenue
              </p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums">
                {formatINR(data.kpis.totalRevenue)}
              </p>
              <p className="mt-1 text-[11px] text-neutral-500">
                {calcDelta(data.kpis.totalRevenue, data.kpis.prevRevenue) ??
                  "Current window"}
              </p>
            </AdminCard>

            <AdminCard className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Total Orders
              </p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums">
                {data.kpis.totalOrders}
              </p>
              <p className="mt-1 text-[11px] text-neutral-500">
                {calcDelta(data.kpis.totalOrders, data.kpis.prevOrders) ??
                  "Non-cancelled"}
              </p>
            </AdminCard>

            <AdminCard className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Avg Order Value
              </p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums">
                {formatINR(data.kpis.aov)}
              </p>
              <p className="mt-1 text-[11px] text-neutral-500">
                {calcDelta(data.kpis.aov, data.kpis.prevAov) ?? "Per order"}
              </p>
            </AdminCard>

            <AdminCard className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Total Customers
              </p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums">
                {data.kpis.totalCustomers}
              </p>
              <p className="mt-1 text-[11px] text-neutral-500">
                Registered directory
              </p>
            </AdminCard>

            {data.kpis.grossProfit !== null && (
              <AdminCard className="p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                  Gross Profit
                </p>
                <p className="mt-1.5 text-xl font-semibold tabular-nums text-emerald-600">
                  {formatINR(data.kpis.grossProfit)}
                </p>
                <p className="mt-1 text-[11px] text-neutral-500">
                  From SKU cost data
                </p>
              </AdminCard>
            )}

            <AdminCard className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                  Conversion Rate
                </p>
                <span title={data.kpis.conversionNote}>
                  <Info className="h-3 w-3 text-neutral-400" />
                </span>
              </div>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-400">
                {data.kpis.conversionRate ?? "—"}
              </p>
              <p className="mt-1 text-[10px] text-neutral-400 leading-tight">
                Awaiting session tracking
              </p>
            </AdminCard>
          </div>

          {/* Pending Actions Bar */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Link href="/admin/orders">
              <AdminCard className="p-4 flex items-center justify-between hover:border-neutral-400 transition-colors">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                    Orders to Fulfill
                  </p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {data.widgets.pendingActions.pendingOrdersCount}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-neutral-400" />
              </AdminCard>
            </Link>
            <Link href="/admin/returns">
              <AdminCard className="p-4 flex items-center justify-between hover:border-neutral-400 transition-colors">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                    Open Returns / QC
                  </p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {data.widgets.pendingActions.pendingReturnsCount}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-neutral-400" />
              </AdminCard>
            </Link>
            <Link href="/admin/inventory?filter=low">
              <AdminCard className="p-4 flex items-center justify-between hover:border-neutral-400 transition-colors">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                    Low-Stock SKUs
                  </p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-amber-600">
                    {data.widgets.pendingActions.lowStockCount}
                  </p>
                </div>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </AdminCard>
            </Link>
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <AdminCard className="p-5 lg:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                    Revenue Over Time
                  </h2>
                  <p className="text-[11px] text-neutral-400">
                    Prev period: {formatINR(data.kpis.prevRevenue)}
                  </p>
                </div>
              </div>
              <div className="h-64 w-full">
                {data.charts.timeSeries.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                    No order revenue recorded in selected window
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.charts.timeSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip
                        formatter={(val) => formatINR(Number(val))}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#0a0a0a"
                        fill="#0a0a0a"
                        fillOpacity={0.08}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </AdminCard>

            <AdminCard className="p-5 lg:col-span-4">
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Sales by Collection
              </h2>
              <div className="h-64 w-full">
                {data.charts.salesByCollection.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                    No collection sales yet
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.charts.salesByCollection}
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 10 }} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={100}
                        tick={{ fontSize: 10 }}
                      />
                      <Tooltip formatter={(val) => formatINR(Number(val))} />
                      <Bar dataKey="revenue" fill="#171717" radius={[0, 3, 3, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </AdminCard>
          </div>

          {/* Charts Row 2: Orders over time, Customer split, Country, Status */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <AdminCard className="p-5">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Orders Over Time
              </h2>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.timeSeries}>
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="orders" fill="#262626" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </AdminCard>

            <AdminCard className="p-5">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                New vs Returning & Top Markets
              </h2>
              <div className="space-y-2.5 text-xs">
                {data.charts.customerSplit.map((cs) => (
                  <div key={cs.name} className="flex justify-between">
                    <span className="text-neutral-600 dark:text-neutral-400">
                      {cs.name}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {cs.value} orders
                    </span>
                  </div>
                ))}
                <div className="border-t border-neutral-100 pt-2.5 dark:border-neutral-800 space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase text-neutral-400">
                    Sales by Country
                  </p>
                  {data.charts.salesByCountry.map((sc) => (
                    <div key={sc.country} className="flex justify-between">
                      <span>{sc.country}</span>
                      <span className="font-semibold tabular-nums">
                        {formatINR(sc.revenue)} ({sc.orders})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </AdminCard>

            <AdminCard className="p-5">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Order Status Distribution
              </h2>
              <div className="space-y-2 text-xs">
                {data.charts.statusDistribution.map((st) => (
                  <div
                    key={st.status}
                    className="flex items-center justify-between"
                  >
                    <StatusPill status={st.status} />
                    <span className="font-semibold tabular-nums">
                      {st.count}
                    </span>
                  </div>
                ))}
              </div>
            </AdminCard>
          </div>

          {/* Bottom Lists: Recent Orders, Top Products, Low Stock & Activity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <AdminCard className="p-5 lg:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                  Recent Orders
                </h2>
                <Link
                  href="/admin/orders"
                  className="text-[11px] font-medium underline"
                >
                  All Orders
                </Link>
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                {data.widgets.recentOrders.map((o) => (
                  <Link
                    key={o.id}
                    href={`/admin/orders/${o.id}`}
                    className="flex items-center justify-between py-2.5 hover:opacity-80"
                  >
                    <div>
                      <p className="font-mono font-semibold">{o.order_number}</p>
                      <p className="text-[11px] text-neutral-500">
                        {o.customer_name}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">
                        {formatINR(o.total)}
                      </p>
                      <StatusPill status={o.fulfillment_status} />
                    </div>
                  </Link>
                ))}
              </div>
            </AdminCard>

            <AdminCard className="p-5 lg:col-span-4">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Low-Stock Alerts
              </h2>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                {data.widgets.lowStockAlerts.length === 0 ? (
                  <p className="py-6 text-center text-neutral-400">
                    All active variants are healthy
                  </p>
                ) : (
                  data.widgets.lowStockAlerts.slice(0, 6).map((a) => (
                    <Link
                      key={a.id}
                      href={`/admin/products/${a.product_id}`}
                      className="flex items-center justify-between py-2"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-medium">{a.product_name}</p>
                        <p className="font-mono text-[10px] text-neutral-500">
                          {a.sku} · {a.size}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-semibold tabular-nums ${
                          a.stock_qty === 0 ? "text-red-600" : "text-amber-600"
                        }`}
                      >
                        {a.stock_qty} left
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </AdminCard>

            <AdminCard className="p-5 lg:col-span-3">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                  Admin Activity
                </h2>
                <Link
                  href="/admin/logs"
                  className="text-[11px] font-medium underline"
                >
                  Audit Log
                </Link>
              </div>
              <ul className="space-y-3 text-xs">
                {data.widgets.recentActivity.slice(0, 6).map((ev) => (
                  <li key={ev.id} className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-3 w-3 shrink-0 text-neutral-400" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{ev.action}</p>
                      <p className="text-[10px] text-neutral-500 truncate">
                        {ev.actor_name} · {ev.resource_id || ev.resource_type}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </AdminCard>
          </div>
        </div>
      )}
    </div>
  );
}
