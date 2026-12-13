"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, ScrollText } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  TableSkeleton,
} from "@/components/admin/AdminPrimitives";

interface AuditRow {
  id: string;
  actor_name: string;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string;
  previous_value_json: string | null;
  new_value_json: string | null;
  created_at: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [resourceType, setResourceType] = useState("");

  const loadLogs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (resourceType) params.set("resourceType", resourceType);
    try {
      const res = await fetch(`/api/admin/logs?${params.toString()}`);
      if (res.ok) {
        const d = (await res.json()) as { logs: AuditRow[] };
        setLogs(d.logs);
      }
    } finally {
      setLoading(false);
    }
  }, [q, resourceType]);

  useEffect(() => {
    const t = window.setTimeout(loadLogs, 150);
    return () => window.clearTimeout(t);
  }, [loadLogs]);

  return (
    <div>
      <AdminPageHeader
        title="Activity & Audit Logs"
        description="Immutable audit trail across catalog, inventory, orders, refunds, permissions, and storefront updates."
      />

      <AdminCard className="mb-4 p-3.5 flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search actor, action, resource ID..."
            className="h-9 w-full rounded-md border border-neutral-200 pl-8 pr-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
          />
        </div>
        <select
          value={resourceType}
          onChange={(e) => setResourceType(e.target.value)}
          className="h-9 rounded-md border border-neutral-200 bg-white px-3 text-xs dark:border-neutral-800 dark:bg-neutral-900"
        >
          <option value="">All Resources</option>
          <option value="product">Products</option>
          <option value="collection">Collections</option>
          <option value="inventory">Inventory</option>
          <option value="order">Orders</option>
          <option value="return">Returns</option>
          <option value="promotion">Promotions</option>
          <option value="storefront_config">Storefront CMS</option>
          <option value="staff_user">Staff & RBAC</option>
        </select>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : logs.length === 0 ? (
          <div className="py-16 text-center">
            <ScrollText className="mx-auto h-8 w-8 text-neutral-400" />
            <p className="mt-2 text-sm font-medium">No audit entries found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Resource</th>
                  <th className="px-4 py-3">Previous → Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 font-mono text-[11px] text-neutral-500 tabular-nums whitespace-nowrap">
                      {log.created_at.replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{log.actor_name}</p>
                      <p className="text-[10px] uppercase text-neutral-400">
                        {log.actor_role}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] font-semibold">
                      {log.action}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-neutral-500">{log.resource_type}:</span>{" "}
                      <span className="font-mono text-[11px]">
                        {log.resource_id || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      {log.previous_value_json && (
                        <p className="truncate font-mono text-[10px] text-neutral-400">
                          Prev: {log.previous_value_json}
                        </p>
                      )}
                      {log.new_value_json && (
                        <p className="truncate font-mono text-[10px] text-neutral-600 dark:text-neutral-300">
                          New: {log.new_value_json}
                        </p>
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
