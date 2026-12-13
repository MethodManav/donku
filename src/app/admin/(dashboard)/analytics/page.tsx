"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import { Download, Info } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
} from "@/components/admin/AdminPrimitives";
import { formatINR } from "@/lib/utils";
import type { DateRangeKey } from "@/lib/services/metrics";

interface AnalyticsPayload {
  sales: {
    grossSales: number;
    netSales: number;
    prevNetSales: number;
    discounts: number;
    refunds: number;
    aov: number;
    orderCount: number;
    salesByDate: Array<{
      date: string;
      gross: number;
      net: number;
      discounts: number;
      orders: number;
    }>;
  };
  products: {
    bestSellingProducts: Array<{ id: string; name: string; units: number; revenue: number }>;
    slowMovingProducts: Array<{ id: string; name: string; units: number; revenue: number }>;
    sizePopularity: Array<{ size: string; units: number }>;
    colorPopularity: Array<{ color: string; units: number }>;
  };
  customers: {
    totalCustomers: number;
    newCustomersCount: number;
    repeatCustomersCount: number;
    repeatPurchaseRate: number;
    avgClv: number;
  };
  inventory: {
    totalStockUnits: number;
    retailValuation: number;
    costValuation: number;
    lowStockCount: number;
    outOfStockCount: number;
    sellThroughRate: number;
  };
  geography: {
    byCountry: Array<{ country: string; orders: number; revenue: number }>;
    byRegion: Array<{ region: string; orders: number; revenue: number }>;
    domesticOrders: number;
    internationalOrders: number;
  };
  marketing: {
    discountPerformance: Array<{
      code: string;
      orders: number;
      discountGiven: number;
      attributedRevenue: number;
    }>;
    attributedRevenue: number;
    adMetricsAvailable: boolean;
    adMetricsNote: string;
  };
}

type AnalyticsTab =
  | "sales"
  | "products"
  | "customers"
  | "inventory"
  | "geography"
  | "marketing";

export default function AdminAnalyticsPage() {
  const [range, setRange] = useState<DateRangeKey>("30d");
  const [tab, setTab] = useState<AnalyticsTab>("sales");
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?range=${range}`);
      if (res.ok) setData((await res.json()) as AnalyticsPayload);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadAnalytics();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadAnalytics]);

  return (
    <div>
      <AdminPageHeader
        title="Analytics & Intelligence"
        description="Sales, product velocity, customer retention, inventory valuation, and geographic metrics."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(["7d", "30d", "90d", "year"] as DateRangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium uppercase cursor-pointer ${
                  range === r
                    ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                    : "border border-neutral-200 dark:border-neutral-800"
                }`}
              >
                {r}
              </button>
            ))}
            <a
              href={`/api/admin/analytics?range=${range}&format=csv`}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium dark:border-neutral-800 dark:bg-neutral-900"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </a>
          </div>
        }
      />

      <div className="mb-5 flex flex-wrap gap-1.5 border-b border-neutral-200 pb-3 dark:border-neutral-800">
        {(
          [
            { id: "sales", label: "Sales" },
            { id: "products", label: "Products" },
            { id: "customers", label: "Customers" },
            { id: "inventory", label: "Inventory" },
            { id: "geography", label: "Geography" },
            { id: "marketing", label: "Marketing" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              tab === t.id
                ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading || !data ? (
        <div className="py-16 text-center text-xs text-neutral-500">
          Computing analytics...
        </div>
      ) : (
        <div className="space-y-6">
          {tab === "sales" && (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                {[
                  { label: "Gross Sales", value: formatINR(data.sales.grossSales) },
                  { label: "Net Sales", value: formatINR(data.sales.netSales) },
                  { label: "Discounts", value: formatINR(data.sales.discounts) },
                  { label: "Refunds", value: formatINR(data.sales.refunds) },
                  { label: "Average Order Value", value: formatINR(data.sales.aov) },
                ].map((k) => (
                  <AdminCard key={k.label} className="p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                      {k.label}
                    </p>
                    <p className="mt-1 text-xl font-semibold tabular-nums">
                      {k.value}
                    </p>
                  </AdminCard>
                ))}
              </div>
              <AdminCard className="p-5">
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Gross vs Net Sales Trend
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.sales.salesByDate}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(val) => formatINR(Number(val))} />
                      <Line type="monotone" dataKey="gross" stroke="#737373" strokeWidth={1.5} />
                      <Line type="monotone" dataKey="net" stroke="#0a0a0a" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </AdminCard>
            </>
          )}

          {tab === "products" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <AdminCard className="p-5">
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Best-Selling Products
                </h2>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                  {data.products.bestSellingProducts.map((p) => (
                    <div key={p.id} className="flex justify-between py-2.5">
                      <span className="font-medium">{p.name}</span>
                      <span className="tabular-nums font-semibold">
                        {formatINR(p.revenue)} ({p.units} sold)
                      </span>
                    </div>
                  ))}
                </div>
              </AdminCard>
              <AdminCard className="p-5">
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Slow-Moving Products
                </h2>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                  {data.products.slowMovingProducts.map((p) => (
                    <div key={p.id} className="flex justify-between py-2.5">
                      <span>{p.name}</span>
                      <span className="tabular-nums text-neutral-500">
                        {p.units} units · {formatINR(p.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              </AdminCard>
              <AdminCard className="p-5">
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Size Popularity
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.products.sizePopularity}>
                      <XAxis dataKey="size" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="units" fill="#0a0a0a" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </AdminCard>
              <AdminCard className="p-5">
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Colour Popularity
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.products.colorPopularity}>
                      <XAxis dataKey="color" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="units" fill="#404040" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </AdminCard>
            </div>
          )}

          {tab === "customers" && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              {[
                { label: "Total Customers", value: String(data.customers.totalCustomers) },
                { label: "New in Window", value: String(data.customers.newCustomersCount) },
                { label: "Repeat Buyers", value: String(data.customers.repeatCustomersCount) },
                { label: "Repeat Purchase Rate", value: `${data.customers.repeatPurchaseRate}%` },
                { label: "Avg Customer LTV", value: formatINR(data.customers.avgClv) },
              ].map((k) => (
                <AdminCard key={k.label} className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                    {k.label}
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {k.value}
                  </p>
                </AdminCard>
              ))}
            </div>
          )}

          {tab === "inventory" && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
              {[
                { label: "Sellable Units", value: String(data.inventory.totalStockUnits) },
                { label: "Retail Stock Value", value: formatINR(data.inventory.retailValuation) },
                { label: "Cost Stock Value", value: formatINR(data.inventory.costValuation) },
                { label: "Sell-Through Rate", value: `${data.inventory.sellThroughRate}%` },
                { label: "Low-Stock SKUs", value: String(data.inventory.lowStockCount) },
                { label: "Out-of-Stock SKUs", value: String(data.inventory.outOfStockCount) },
              ].map((k) => (
                <AdminCard key={k.label} className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                    {k.label}
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {k.value}
                  </p>
                </AdminCard>
              ))}
            </div>
          )}

          {tab === "geography" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <AdminCard className="p-5">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Sales by Country (Domestic: {data.geography.domesticOrders} · Intl: {data.geography.internationalOrders})
                </h2>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                  {data.geography.byCountry.map((c) => (
                    <div key={c.country} className="flex justify-between py-2.5">
                      <span className="font-medium">{c.country}</span>
                      <span className="tabular-nums font-semibold">
                        {formatINR(c.revenue)} ({c.orders} orders)
                      </span>
                    </div>
                  ))}
                </div>
              </AdminCard>
              <AdminCard className="p-5">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Sales by State / Region
                </h2>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                  {data.geography.byRegion.map((r) => (
                    <div key={r.region} className="flex justify-between py-2.5">
                      <span className="font-medium">{r.region}</span>
                      <span className="tabular-nums font-semibold">
                        {formatINR(r.revenue)} ({r.orders} orders)
                      </span>
                    </div>
                  ))}
                </div>
              </AdminCard>
            </div>
          )}

          {tab === "marketing" && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-4 py-3 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                <Info className="h-4 w-4 shrink-0 text-neutral-500" />
                <span>{data.marketing.adMetricsNote}</span>
              </div>
              <AdminCard className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Discount Code Attribution
                  </h2>
                  <span className="text-xs font-semibold">
                    Attributed Revenue: {formatINR(data.marketing.attributedRevenue)}
                  </span>
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                  {data.marketing.discountPerformance.map((d) => (
                    <div key={d.code} className="flex justify-between py-2.5">
                      <span className="font-mono font-semibold">{d.code}</span>
                      <span className="tabular-nums">
                        {d.orders} orders · Discount {formatINR(d.discountGiven)} · Revenue{" "}
                        <strong>{formatINR(d.attributedRevenue)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </AdminCard>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
