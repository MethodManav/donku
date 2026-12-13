"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer, Check, RotateCcw, Ban } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  ConfirmDialog,
  StatusPill,
} from "@/components/admin/AdminPrimitives";
import { formatINR } from "@/lib/utils";

interface OrderDetailPayload {
  order: {
    id: string;
    order_number: string;
    customer_id: string | null;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    shipping_address_json: string;
    billing_address_json: string;
    subtotal: number;
    discount_code: string | null;
    discount_amount: number;
    shipping_fee: number;
    tax_amount: number;
    total: number;
    payment_method: string;
    payment_status: string;
    payment_ref: string;
    fulfillment_status: string;
    courier: string;
    tracking_number: string;
    internal_notes: string;
    created_at: string;
  };
  items: Array<{
    id: string;
    sku: string;
    product_name: string;
    size: string;
    color_name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    image_url: string;
  }>;
  timeline: Array<{
    id: string;
    status: string;
    message: string;
    actor_name: string;
    created_at: string;
  }>;
}

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;

  const [data, setData] = useState<OrderDetailPayload | null>(null);
  const [fulfillmentStatus, setFulfillmentStatus] = useState("");
  const [courier, setCourier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [paymentRefInput, setPaymentRefInput] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<"cancel" | "refund" | null>(
    null
  );
  const [printMode, setPrintMode] = useState<"invoice" | "slip" | null>(null);

  const loadOrder = useCallback(async () => {
    const res = await fetch(`/api/admin/orders/${orderId}`);
    if (res.ok) {
      const payload = (await res.json()) as OrderDetailPayload;
      setData(payload);
      setFulfillmentStatus(payload.order.fulfillment_status);
      setCourier(payload.order.courier || "");
      setTrackingNumber(payload.order.tracking_number || "");
      setInternalNotes(payload.order.internal_notes || "");
      setPaymentRefInput(payload.order.payment_ref || "");
    }
  }, [orderId]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadOrder();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadOrder]);

  const patchOrder = async (body: Record<string, unknown>, successMsg: string) => {
    setError(null);
    setNotice(null);
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(d.error || "Update failed");
      return;
    }
    setNotice(successMsg);
    loadOrder();
  };

  if (!data) {
    return (
      <div className="py-20 text-center text-xs text-neutral-500">
        Loading order details...
      </div>
    );
  }

  const { order, items, timeline } = data;
  const shipAddr = JSON.parse(order.shipping_address_json || "{}") as Record<
    string,
    string
  >;
  const billAddr = JSON.parse(order.billing_address_json || "{}") as Record<
    string,
    string
  >;

  return (
    <div>
      <AdminPageHeader
        title={`Order ${order.order_number}`}
        description={`Placed on ${order.created_at.replace("T", " ").slice(0, 16)} UTC`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-medium dark:border-neutral-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Orders</span>
            </Link>
            <button
              type="button"
              onClick={() => setPrintMode("invoice")}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-800 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Invoice</span>
            </button>
            <button
              type="button"
              onClick={() => setPrintMode("slip")}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-800 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Packing Slip</span>
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Items, Totals & Timeline */}
        <div className="space-y-6 lg:col-span-8">
          <AdminCard className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Ordered Items
              </h2>
              <div className="flex items-center gap-2">
                <StatusPill status={order.payment_status} />
                <StatusPill status={order.fulfillment_status} />
              </div>
            </div>

            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-4 py-3">
                  <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded bg-neutral-100">
                    {item.image_url && (
                      <Image
                        src={item.image_url}
                        alt={item.product_name}
                        fill
                        sizes="50px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold">{item.product_name}</p>
                    <p className="text-[11px] text-neutral-500">
                      {item.size} · {item.color_name} ·{" "}
                      <span className="font-mono">{item.sku}</span>
                    </p>
                  </div>
                  <div className="text-right text-xs tabular-nums">
                    <p>
                      {formatINR(item.unit_price)} × {item.quantity}
                    </p>
                    <p className="font-semibold">
                      {formatINR(item.total_price)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1.5 border-t border-neutral-200 pt-4 text-xs dark:border-neutral-800">
              <div className="flex justify-between text-neutral-500">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount ({order.discount_code})</span>
                  <span>-{formatINR(order.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-500">
                <span>Shipping</span>
                <span>
                  {order.shipping_fee === 0
                    ? "Complimentary"
                    : formatINR(order.shipping_fee)}
                </span>
              </div>
              <div className="flex justify-between text-neutral-500">
                <span>Included GST (12%)</span>
                <span>{formatINR(order.tax_amount)}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2 text-sm font-semibold dark:border-neutral-800">
                <span>Final Total</span>
                <span>{formatINR(order.total)}</span>
              </div>
            </div>
          </AdminCard>

          {/* Fulfillment & Tracking Controls */}
          <AdminCard className="p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Fulfillment & Tracking
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Fulfillment Status
                </label>
                <select
                  value={fulfillmentStatus}
                  onChange={(e) => setFulfillmentStatus(e.target.value)}
                  className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                >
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
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Courier Partner
                </label>
                <input
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                  placeholder="BlueDart Air / Delhivery"
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Tracking Number
                </label>
                <input
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="AWB / Tracking ID"
                  className="h-9 w-full rounded border border-neutral-200 px-3 font-mono text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Internal Staff Notes
              </label>
              <textarea
                rows={2}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                {order.fulfillment_status !== "cancelled" &&
                  order.fulfillment_status !== "delivered" && (
                    <button
                      type="button"
                      onClick={() => setConfirmAction("cancel")}
                      className="inline-flex items-center gap-1 rounded border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Cancel Order</span>
                    </button>
                  )}
                {order.payment_status === "paid" && (
                  <button
                    type="button"
                    onClick={() => setConfirmAction("refund")}
                    className="inline-flex items-center gap-1 rounded border border-purple-200 px-3 py-1.5 text-xs font-medium text-purple-700 hover:bg-purple-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Process Refund</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  patchOrder(
                    {
                      fulfillmentStatus,
                      courier,
                      trackingNumber,
                      internalNotes,
                    },
                    "Order fulfillment updated"
                  )
                }
                className="rounded-md bg-neutral-950 px-4 py-2 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                Save Fulfillment Changes
              </button>
            </div>
          </AdminCard>

          {/* Timeline */}
          <AdminCard className="p-5">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Order Timeline
            </h2>
            <ul className="space-y-3">
              {timeline.map((ev) => (
                <li key={ev.id} className="flex items-start gap-3 text-xs">
                  <span className="mt-1 h-2 w-2 rounded-full bg-neutral-950 dark:bg-white shrink-0" />
                  <div className="flex-1">
                    <p className="font-medium">{ev.message}</p>
                    <p className="text-[10px] text-neutral-500">
                      {ev.actor_name} · {ev.created_at.replace("T", " ").slice(0, 16)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </AdminCard>
        </div>

        {/* Right Column: Customer, Addresses, Payment Verification */}
        <div className="space-y-6 lg:col-span-4">
          <AdminCard className="p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Customer
            </h2>
            <div className="text-xs space-y-1">
              <p className="font-semibold text-sm">{order.customer_name}</p>
              <p className="text-neutral-600 dark:text-neutral-400">
                {order.customer_email}
              </p>
              <p className="text-neutral-600 dark:text-neutral-400">
                {order.customer_phone}
              </p>
            </div>
          </AdminCard>

          <AdminCard className="p-5 space-y-3 text-xs">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Shipping Address
            </h2>
            <div className="text-neutral-700 dark:text-neutral-300 space-y-0.5 leading-relaxed">
              <p className="font-medium">{shipAddr.fullName || order.customer_name}</p>
              <p>{shipAddr.addressLine1}</p>
              {shipAddr.addressLine2 && <p>{shipAddr.addressLine2}</p>}
              <p>
                {shipAddr.city}, {shipAddr.state} — {shipAddr.pincode}
              </p>
              <p>{shipAddr.country || "India"}</p>
            </div>
            <div className="border-t border-neutral-100 pt-3 dark:border-neutral-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                Billing Address
              </p>
              <p className="text-neutral-500">
                {billAddr.addressLine1}, {billAddr.city}, {billAddr.pincode}
              </p>
            </div>
          </AdminCard>

          <AdminCard className="p-5 space-y-3 text-xs">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Payment Verification
            </h2>
            <p className="text-neutral-600 dark:text-neutral-400">
              Method: <strong className="uppercase">{order.payment_method}</strong>
            </p>
            <p className="text-neutral-600 dark:text-neutral-400">
              Reference: <span className="font-mono">{order.payment_ref || "None"}</span>
            </p>

            {order.payment_status === "pending" && (
              <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <input
                  value={paymentRefInput}
                  onChange={(e) => setPaymentRefInput(e.target.value)}
                  placeholder={
                    order.payment_method === "cod"
                      ? "COD receipt / collection ref"
                      : "Gateway payment verification ID"
                  }
                  className="h-8 w-full rounded border border-neutral-200 px-2.5 font-mono text-[11px] dark:border-neutral-700 dark:bg-neutral-900"
                />
                <button
                  type="button"
                  onClick={() =>
                    patchOrder(
                      { paymentStatus: "paid", paymentRef: paymentRefInput },
                      "Payment verified & marked paid"
                    )
                  }
                  className="w-full rounded bg-neutral-950 py-1.5 text-[11px] font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
                >
                  Verify & Mark Paid
                </button>
              </div>
            )}
          </AdminCard>
        </div>
      </div>

      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction === "cancel"
            ? `Cancel ${order.order_number}`
            : `Refund ${order.order_number}`
        }
        description={
          confirmAction === "cancel"
            ? "Cancelling will restore ordered item quantities back into sellable variant inventory."
            : `Process full refund of ${formatINR(order.total)} for this verified paid order?`
        }
        confirmLabel={
          confirmAction === "cancel" ? "Cancel & Restock" : "Issue Refund"
        }
        destructive
        onConfirm={() => {
          const mode = confirmAction;
          setConfirmAction(null);
          if (mode === "cancel") {
            patchOrder(
              { fulfillmentStatus: "cancelled", restockOnCancel: true },
              "Order cancelled & inventory restocked"
            );
          } else if (mode === "refund") {
            patchOrder(
              { refundAction: true },
              "Order refunded"
            );
          }
        }}
        onCancel={() => setConfirmAction(null)}
      />

      {/* Printable Invoice / Packing Slip Modal */}
      {printMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-2xl bg-white text-neutral-950 p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-neutral-200 pb-4">
              <div>
                <p className="text-lg font-bold tracking-widest uppercase">
                  DONKU
                </p>
                <p className="text-[11px] text-neutral-500">
                  BUILT DIFFERENT | MADE TO LAST · Mumbai, India
                </p>
              </div>
              <div className="text-right text-xs">
                <p className="font-bold uppercase">
                  {printMode === "invoice" ? "Tax Invoice" : "Packing Slip"}
                </p>
                <p className="font-mono">{order.order_number}</p>
                <p className="text-neutral-500">{order.created_at.slice(0, 10)}</p>
              </div>
            </div>

            <div className="my-5 grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="font-semibold uppercase text-[10px] text-neutral-500">
                  Ship To
                </p>
                <p className="mt-1 font-medium">{order.customer_name}</p>
                <p>{shipAddr.addressLine1}</p>
                <p>
                  {shipAddr.city}, {shipAddr.state} {shipAddr.pincode}
                </p>
                <p>{order.customer_phone}</p>
              </div>
              {order.tracking_number && (
                <div className="text-right">
                  <p className="font-semibold uppercase text-[10px] text-neutral-500">
                    Dispatch
                  </p>
                  <p className="mt-1">{order.courier}</p>
                  <p className="font-mono">{order.tracking_number}</p>
                </div>
              )}
            </div>

            <table className="w-full border-y border-neutral-200 text-xs my-4">
              <thead className="bg-neutral-50 text-[10px] uppercase text-neutral-500">
                <tr>
                  <th className="py-2 text-left">SKU</th>
                  <th className="py-2 text-left">Item</th>
                  <th className="py-2 text-right">Qty</th>
                  {printMode === "invoice" && (
                    <th className="py-2 text-right">Amount</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {items.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2 font-mono text-[11px]">{i.sku}</td>
                    <td className="py-2">
                      {i.product_name} ({i.size} / {i.color_name})
                    </td>
                    <td className="py-2 text-right">{i.quantity}</td>
                    {printMode === "invoice" && (
                      <td className="py-2 text-right">{formatINR(i.total_price)}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {printMode === "invoice" && (
              <div className="ml-auto max-w-xs space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(order.subtotal)}</span>
                </div>
                {order.discount_amount > 0 && (
                  <div className="flex justify-between">
                    <span>Discount</span>
                    <span>-{formatINR(order.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>{formatINR(order.shipping_fee)}</span>
                </div>
                <div className="flex justify-between font-bold border-t border-neutral-200 pt-1.5">
                  <span>Total (Incl. GST)</span>
                  <span>{formatINR(order.total)}</span>
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => setPrintMode(null)}
                className="border border-neutral-300 px-3 py-1.5 text-xs cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-neutral-950 px-4 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                Print Document
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
