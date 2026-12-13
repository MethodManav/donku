"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, Download, ShoppingCart } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  StatusPill,
  TableSkeleton,
} from "@/components/admin/AdminPrimitives";
import { formatINR } from "@/lib/utils";

interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  total: number;
  payment_method: string;
  payment_status: string;
  fulfillment_status: string;
  courier: string;
  tracking_number: string;
  item_count: number;
  country: string;
  created_at: string;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (paymentStatus) params.set("paymentStatus", paymentStatus);
    if (from) params.set("from", from);
    if (to) params.set("to", to);

    try {
      const res = await fetch(`/api/admin/orders?${params.toString()}`);
      if (res.ok) {
        const d = (await res.json()) as { orders: OrderRow[] };
        setOrders(d.orders);
      }
    } finally {
      setLoading(false);
    }
  }, [q, status, paymentStatus, from, to]);

  useEffect(() => {
    const t = window.setTimeout(fetchOrders, 150);
    return () => window.clearTimeout(t);
  }, [fetchOrders]);

  const exportCsvUrl = () => {
    const params = new URLSearchParams({ format: "csv" });
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (paymentStatus) params.set("paymentStatus", paymentStatus);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return `/api/admin/orders?${params.toString()}`;
  };

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        description={`${orders.length} order(s) matching current filters.`}
        actions={
          <a
            href={exportCsvUrl()}
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium text-neutral-800 hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </a>
        }
      />

      <AdminCard className="mb-4 p-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Order ID, customer, tracking..."
              className="h-9 w-full rounded-md border border-neutral-200 pl-8 pr-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-md border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
          >
            <option value="">All Fulfillment Statuses</option>
            {[
              "pending",
              "confirmed",
              "processing",
              "packed",
              "shipped",
              "delivered",
              "cancelled",
              "returned",
            ].map((s) => (
              <option key={s} value={s}>
                {s.toUpperCase()}
              </option>
            ))}
          </select>

          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="h-9 rounded-md border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
          >
            <option value="">All Payment Statuses</option>
            {["pending", "paid", "failed", "refunded", "partially_refunded"].map(
              (s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ").toUpperCase()}
                </option>
              )
            )}
          </select>

          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-label="From date"
            className="h-9 rounded-md border border-neutral-200 px-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label="To date"
            className="h-9 rounded-md border border-neutral-200 px-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900"
          />
        </div>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : orders.length === 0 ? (
          <div className="py-16 text-center px-4">
            <ShoppingCart className="mx-auto h-8 w-8 text-neutral-400" />
            <p className="mt-3 text-sm font-medium">No orders found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Fulfillment</th>
                  <th className="px-4 py-3">Shipping</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40"
                  >
                    <td className="px-4 py-3 font-mono font-semibold">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="hover:underline"
                      >
                        {o.order_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-neutral-500 tabular-nums">
                      {o.created_at.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.customer_name}</p>
                      <p className="text-[11px] text-neutral-500">
                        {o.customer_email}
                      </p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {o.item_count} pcs
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">
                      {formatINR(o.total)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1 items-start">
                        <StatusPill status={o.payment_status} />
                        <span className="text-[10px] uppercase text-neutral-400">
                          {o.payment_method}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={o.fulfillment_status} />
                    </td>
                    <td className="px-4 py-3 text-[11px] text-neutral-500">
                      {o.tracking_number ? (
                        <div>
                          <p className="font-medium text-neutral-800 dark:text-neutral-200">
                            {o.courier || "Courier"}
                          </p>
                          <p className="font-mono">{o.tracking_number}</p>
                        </div>
                      ) : (
                        <span>{o.country} · Unassigned</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
