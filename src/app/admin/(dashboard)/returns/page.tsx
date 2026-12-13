"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RotateCcw, Check, ShieldAlert, Plus } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  StatusPill,
  TableSkeleton,
} from "@/components/admin/AdminPrimitives";
import { formatINR } from "@/lib/utils";

interface ReturnRow {
  id: string;
  return_number: string;
  order_id: string;
  order_number: string;
  customer_name: string;
  request_type: "return" | "exchange";
  reason: string;
  condition_note: string;
  inspection_passed: number;
  restocked: number;
  status: string;
  refund_amount: number;
  admin_notes: string;
  created_at: string;
}

const RETURN_STATUSES = [
  "requested",
  "under_review",
  "approved",
  "rejected",
  "received",
  "quality_check",
  "refunded",
  "exchanged",
  "closed",
];

export default function AdminReturnsPage() {
  const [returns, setReturns] = useState<ReturnRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<ReturnRow | null>(null);
  const [nextStatus, setNextStatus] = useState("under_review");
  const [conditionNote, setConditionNote] = useState("");
  const [inspectionPassed, setInspectionPassed] = useState(false);
  const [restockApproved, setRestockApproved] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [orders, setOrders] = useState<
    { id: string; order_number: string; customer_name: string; total: number }[]
  >([]);
  const [newReturn, setNewReturn] = useState({
    orderId: "",
    requestType: "return" as "return" | "exchange",
    reason: "",
    refundAmount: 0,
  });

  const loadReturns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/returns");
      if (res.ok) {
        const d = (await res.json()) as { returns: ReturnRow[] };
        setReturns(d.returns);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadReturns();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadReturns]);

  const openCreateModal = async () => {
    const res = await fetch("/api/admin/orders");
    if (res.ok) {
      const d = (await res.json()) as {
        orders: { id: string; order_number: string; customer_name: string; total: number }[];
      };
      setOrders(d.orders);
      if (d.orders[0]) {
        setNewReturn((p) => ({
          ...p,
          orderId: d.orders[0].id,
          refundAmount: d.orders[0].total,
        }));
      }
    }
    setCreateOpen(true);
  };

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newReturn),
    });
    if (res.ok) {
      setCreateOpen(false);
      setNotice("Return request created");
      loadReturns();
    }
  };

  const openReview = (row: ReturnRow) => {
    setActive(row);
    setNextStatus(row.status);
    setConditionNote(row.condition_note || "");
    setInspectionPassed(row.inspection_passed === 1);
    setRestockApproved(false);
    setAdminNotes(row.admin_notes || "");
    setError(null);
  };

  const submitUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setError(null);
    const res = await fetch(`/api/admin/returns/${active.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        conditionNote,
        inspectionPassed,
        restockApproved,
        adminNotes,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(d.error || "Update failed");
      return;
    }
    setActive(null);
    setNotice("Return workflow updated");
    loadReturns();
  };

  return (
    <div>
      <AdminPageHeader
        title="Returns & Refunds"
        description="Requested → Review → Approved/Rejected → Received → Quality Check → Refund/Exchange → Closed."
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-neutral-950 px-3.5 py-2 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Log Return</span>
          </button>
        }
      />

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          <span>{notice}</span>
        </div>
      )}

      <AdminCard className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={4} />
        ) : returns.length === 0 ? (
          <div className="py-16 text-center">
            <RotateCcw className="mx-auto h-8 w-8 text-neutral-400" />
            <p className="mt-2 text-sm font-medium">No return requests</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
                <tr>
                  <th className="px-4 py-3">Return ID</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Inspection & Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {returns.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-mono font-semibold">
                      {r.return_number}
                    </td>
                    <td className="px-4 py-3 font-mono">{r.order_number}</td>
                    <td className="px-4 py-3">{r.customer_name}</td>
                    <td className="px-4 py-3 uppercase text-[10px] font-semibold">
                      {r.request_type}
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate">{r.reason}</td>
                    <td className="px-4 py-3">
                      {r.restocked === 1 ? (
                        <span className="text-emerald-600 font-medium">
                          Passed · Restocked
                        </span>
                      ) : r.inspection_passed === 1 ? (
                        <span className="text-blue-600 font-medium">
                          QC Passed (Not Restocked)
                        </span>
                      ) : (
                        <span className="text-neutral-400">
                          Awaiting QC Inspection
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openReview(r)}
                        className="rounded border border-neutral-200 px-2.5 py-1 text-[11px] font-medium hover:bg-neutral-50 dark:border-neutral-700 cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {/* Manage Return Workflow Modal */}
      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setActive(null)}
            className="fixed inset-0 bg-black/50"
          />
          <form
            onSubmit={submitUpdate}
            className="relative z-10 w-full max-w-lg rounded-lg border border-neutral-200 bg-white p-6 space-y-4 dark:border-neutral-800 dark:bg-[#111113]"
          >
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-semibold">
                  {active.return_number} ({active.order_number})
                </h3>
                <p className="text-xs text-neutral-500">
                  {active.customer_name} · {active.reason}
                </p>
              </div>
              {active.refund_amount > 0 && (
                <span className="text-xs font-semibold">
                  Refund: {formatINR(active.refund_amount)}
                </span>
              )}
            </div>

            {error && (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Workflow Stage
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              >
                {RETURN_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, " ").toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Product Condition / Inspection Note
              </label>
              <input
                value={conditionNote}
                onChange={(e) => setConditionNote(e.target.value)}
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>

            <div className="rounded border border-amber-200 bg-amber-50/70 p-3 space-y-2 dark:border-amber-900 dark:bg-amber-950/30">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Quality Inspection Gate</span>
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={inspectionPassed}
                  onChange={(e) => {
                    setInspectionPassed(e.target.checked);
                    if (!e.target.checked) setRestockApproved(false);
                  }}
                  className="h-3.5 w-3.5 accent-neutral-950"
                />
                <span>Item received & passed resale quality inspection</span>
              </label>

              {active.restocked === 0 ? (
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!inspectionPassed}
                    checked={restockApproved}
                    onChange={(e) => setRestockApproved(e.target.checked)}
                    className="h-3.5 w-3.5 accent-neutral-950 disabled:opacity-40"
                  />
                  <span className={!inspectionPassed ? "text-neutral-400" : ""}>
                    Restore returned units to sellable inventory now
                  </span>
                </label>
              ) : (
                <p className="text-[11px] font-medium text-emerald-700">
                  Units already restored to inventory.
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Admin Notes
              </label>
              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                className="w-full rounded border border-neutral-200 p-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActive(null)}
                className="rounded border border-neutral-200 px-3.5 py-1.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-neutral-950 px-4 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                Update Return
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Return Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setCreateOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <form
            onSubmit={handleCreateReturn}
            className="relative z-10 w-full max-w-md rounded-lg border border-neutral-200 bg-white p-6 space-y-4 dark:border-neutral-800 dark:bg-[#111113]"
          >
            <h3 className="text-sm font-semibold">Log Return / Exchange</h3>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Order
              </label>
              <select
                value={newReturn.orderId}
                onChange={(e) => {
                  const ord = orders.find((o) => o.id === e.target.value);
                  setNewReturn((p) => ({
                    ...p,
                    orderId: e.target.value,
                    refundAmount: ord?.total ?? 0,
                  }));
                }}
                className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.order_number} — {o.customer_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Request Type
                </label>
                <select
                  value={newReturn.requestType}
                  onChange={(e) =>
                    setNewReturn((p) => ({
                      ...p,
                      requestType: e.target.value as "return" | "exchange",
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                >
                  <option value="return">Return</option>
                  <option value="exchange">Exchange</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                  Refund Amount (₹)
                </label>
                <input
                  type="number"
                  value={newReturn.refundAmount}
                  onChange={(e) =>
                    setNewReturn((p) => ({
                      ...p,
                      refundAmount: Number(e.target.value),
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                Reason *
              </label>
              <input
                required
                value={newReturn.reason}
                onChange={(e) =>
                  setNewReturn((p) => ({ ...p, reason: e.target.value }))
                }
                placeholder="Size issue / Defect / Color preference"
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded border border-neutral-200 px-3 py-1.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-neutral-950 px-4 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                Create Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
