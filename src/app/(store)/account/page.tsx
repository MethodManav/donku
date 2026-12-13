"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import { Package, ArrowRight, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";

interface StoredOrder {
  orderNumber: string;
  placedAt: string;
  total: number;
  paymentMethod: string;
  recipient: string;
  city: string;
  itemCount: number;
}

const EMPTY_ORDERS: StoredOrder[] = [];
let cachedOrdersRaw: string | null = null;
let cachedOrdersParsed: StoredOrder[] = EMPTY_ORDERS;

function subscribeOrders(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

function getOrdersSnapshot(): StoredOrder[] {
  if (typeof window === "undefined") return EMPTY_ORDERS;
  try {
    const raw = localStorage.getItem("donku_orders_v1");
    if (raw !== cachedOrdersRaw) {
      cachedOrdersRaw = raw;
      const parsed = raw ? JSON.parse(raw) : EMPTY_ORDERS;
      cachedOrdersParsed = Array.isArray(parsed) ? parsed : EMPTY_ORDERS;
    }
    return cachedOrdersParsed;
  } catch {
    return EMPTY_ORDERS;
  }
}

const emptySub = () => () => {};

export default function AccountPage() {
  const orders = useSyncExternalStore(
    subscribeOrders,
    getOrdersSnapshot,
    () => EMPTY_ORDERS
  );
  const loaded = useSyncExternalStore(
    emptySub,
    () => true,
    () => false
  );

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
      <div className="border-b border-neutral-200 pb-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
          Member Portal
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold uppercase tracking-tight text-neutral-950">
            Account & Orders
          </h1>
          <Link href="/categories/new-arrivals">
            <Button variant="outline" size="sm">
              <span>Browse New Drop</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-12">
        {/* Profile Card */}
        <div className="border border-neutral-200 bg-[#FAF9F7] p-6 md:col-span-4 h-fit">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-neutral-950 text-white">
              <User className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-950">
                DONKU Guest Session
              </p>
              <p className="text-[11px] text-neutral-500">India · INR (₹)</p>
            </div>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-neutral-600">
            Your shopping bag and recent checkout orders are synced locally on
            this browser. Need support? Contact{" "}
            <Link href="/info/contact" className="underline text-neutral-950">
              concierge@donku.in
            </Link>
            .
          </p>
        </div>

        {/* Orders List */}
        <div className="md:col-span-8">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-950">
            Recent Orders
          </h2>

          {!loaded ? (
            <div className="mt-4 h-32 animate-pulse bg-[#F4F3F0]" />
          ) : orders.length === 0 ? (
            <div className="mt-4 border border-dashed border-neutral-300 bg-[#FAF9F7] p-10 text-center">
              <Package
                className="mx-auto h-8 w-8 text-neutral-400"
                strokeWidth={1.5}
              />
              <p className="mt-3 text-sm font-medium text-neutral-950">
                No orders placed in this session yet
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Completed checkouts will appear here with tracking details.
              </p>
              <Link href="/categories/all" className="mt-5 inline-block">
                <Button variant="primary" size="md">
                  Explore Collection
                </Button>
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {orders.map((order) => (
                <div
                  key={order.orderNumber}
                  className="flex flex-wrap items-center justify-between gap-4 border border-neutral-200 p-5"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-neutral-950">
                      {order.orderNumber}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">
                      {order.placedAt} · {order.itemCount} item
                      {order.itemCount === 1 ? "" : "s"} · {order.city}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                      Processing Dispatch
                    </span>
                    <p className="mt-1.5 text-sm font-semibold text-neutral-950">
                      {formatINR(order.total)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
