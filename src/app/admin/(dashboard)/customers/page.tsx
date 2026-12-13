"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, Download, X, Users } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  StatusPill,
  TableSkeleton,
} from "@/components/admin/AdminPrimitives";
import { formatINR } from "@/lib/utils";

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  segment: string;
  order_count: number;
  total_spent: number;
  created_at: string;
}

interface CustomerDetail {
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
    default_address_json: string | null;
    segment: string;
    notes: string;
    created_at: string;
  };
  orders: Array<{
    id: string;
    order_number: string;
    total: number;
    payment_status: string;
    fulfillment_status: string;
    created_at: string;
  }>;
  returns: Array<{
    id: string;
    return_number: string;
    order_number: string;
    request_type: string;
    status: string;
  }>;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [segment, setSegment] = useState("");
  const [selected, setSelected] = useState<CustomerDetail | null>(null);
  const [notesInput, setNotesInput] = useState("");
  const [segmentInput, setSegmentInput] = useState("regular");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (segment) params.set("segment", segment);
    try {
      const res = await fetch(`/api/admin/customers?${params.toString()}`);
      if (res.ok) {
        const d = (await res.json()) as { customers: CustomerRow[] };
        setCustomers(d.customers);
      }
    } finally {
      setLoading(false);
    }
  }, [q, segment]);

  useEffect(() => {
    const t = window.setTimeout(loadCustomers, 150);
    return () => window.clearTimeout(t);
  }, [loadCustomers]);

  const openCustomer = async (id: string) => {
    const res = await fetch(`/api/admin/customers/${id}`);
    if (res.ok) {
      const d = (await res.json()) as CustomerDetail;
      setSelected(d);
      setNotesInput(d.customer.notes || "");
      setSegmentInput(d.customer.segment || "regular");
    }
  };

  const saveCustomerProfile = async () => {
    if (!selected) return;
    const res = await fetch(`/api/admin/customers/${selected.customer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ segment: segmentInput, notes: notesInput }),
    });
    if (res.ok) {
      openCustomer(selected.customer.id);
      loadCustomers();
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        description="Centralized customer directory with lifetime value, segmentation, and order history."
        actions={
          <a
            href={`/api/admin/customers?format=csv${q ? `&q=${encodeURIComponent(q)}` : ""}${segment ? `&segment=${segment}` : ""}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </a>
        }
      />

      <AdminCard className="mb-4 p-3.5 flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search customer name, email, phone..."
            className="h-9 w-full rounded-md border border-neutral-200 pl-8 pr-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
          />
        </div>
        <select
          value={segment}
          onChange={(e) => setSegment(e.target.value)}
          className="h-9 rounded-md border border-neutral-200 bg-white px-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
        >
          <option value="">All Segments</option>
          <option value="vip">VIP</option>
          <option value="repeat">Repeat</option>
          <option value="regular">Regular</option>
          <option value="new">New</option>
          <option value="at_risk">At Risk</option>
        </select>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} />
        ) : customers.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="mx-auto h-8 w-8 text-neutral-400" />
            <p className="mt-2 text-sm font-medium">No customers found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Segment</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Total Spending</th>
                  <th className="px-4 py-3">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {customers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => openCustomer(c.id)}
                    className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40 cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-[11px] text-neutral-500">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
                      {c.phone || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={c.segment} />
                    </td>
                    <td className="px-4 py-3 tabular-nums">{c.order_count}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums">
                      {formatINR(c.total_spent)}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-neutral-500 tabular-nums">
                      {c.created_at.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {/* Customer Profile Slide-Over */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setSelected(null)}
            className="fixed inset-0 bg-black/50"
          />
          <div className="relative z-10 h-full w-full max-w-lg overflow-y-auto border-l border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#111113]">
            <div className="flex items-start justify-between border-b border-neutral-200 pb-4 dark:border-neutral-800">
              <div>
                <h3 className="text-base font-semibold">{selected.customer.name}</h3>
                <p className="text-xs text-neutral-500">
                  {selected.customer.email} · {selected.customer.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 text-neutral-400 hover:text-neutral-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(() => {
              const validOrders = selected.orders.filter(
                (o) => o.fulfillment_status !== "cancelled"
              );
              const ltv = validOrders.reduce((s, o) => s + o.total, 0);
              const aov =
                validOrders.length > 0 ? Math.round(ltv / validOrders.length) : 0;
              const addr = selected.customer.default_address_json
                ? (JSON.parse(selected.customer.default_address_json) as Record<
                    string,
                    string
                  >)
                : null;

              return (
                <div className="mt-5 space-y-6 text-xs">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded border border-neutral-200 p-3 dark:border-neutral-800">
                      <p className="text-[10px] uppercase text-neutral-500">
                        Lifetime Spend
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums">
                        {formatINR(ltv)}
                      </p>
                    </div>
                    <div className="rounded border border-neutral-200 p-3 dark:border-neutral-800">
                      <p className="text-[10px] uppercase text-neutral-500">
                        Avg Order
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums">
                        {formatINR(aov)}
                      </p>
                    </div>
                    <div className="rounded border border-neutral-200 p-3 dark:border-neutral-800">
                      <p className="text-[10px] uppercase text-neutral-500">
                        Returns
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums">
                        {selected.returns.length}
                      </p>
                    </div>
                  </div>

                  {addr && (
                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        Saved Address
                      </p>
                      <p className="text-neutral-600 dark:text-neutral-300">
                        {addr.addressLine1}, {addr.city}, {addr.state}{" "}
                        {addr.pincode} ({addr.country || "India"})
                      </p>
                    </div>
                  )}

                  <div className="space-y-3 border-t border-neutral-200 pt-4 dark:border-neutral-800">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                        Customer Segment
                      </label>
                      <select
                        value={segmentInput}
                        onChange={(e) => setSegmentInput(e.target.value)}
                        className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                      >
                        <option value="vip">VIP</option>
                        <option value="repeat">Repeat</option>
                        <option value="regular">Regular</option>
                        <option value="new">New</option>
                        <option value="at_risk">At Risk</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                        Customer Notes
                      </label>
                      <textarea
                        rows={2}
                        value={notesInput}
                        onChange={(e) => setNotesInput(e.target.value)}
                        className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={saveCustomerProfile}
                      className="rounded bg-neutral-950 px-3.5 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
                    >
                      Save Customer Profile
                    </button>
                  </div>

                  <div className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                      Order History ({selected.orders.length})
                    </p>
                    <div className="space-y-2">
                      {selected.orders.map((o) => (
                        <Link
                          key={o.id}
                          href={`/admin/orders/${o.id}`}
                          className="flex items-center justify-between rounded border border-neutral-200 p-2.5 hover:border-neutral-400 dark:border-neutral-800"
                        >
                          <div>
                            <p className="font-mono font-semibold">
                              {o.order_number}
                            </p>
                            <p className="text-[10px] text-neutral-500">
                              {o.created_at.slice(0, 10)}
                            </p>
                          </div>
                          <div className="text-right">
                            <StatusPill status={o.fulfillment_status} />
                            <p className="mt-1 font-semibold">
                              {formatINR(o.total)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
