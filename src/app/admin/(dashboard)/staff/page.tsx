"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Shield, Trash2, Check } from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
  ConfirmDialog,
  StatusPill,
} from "@/components/admin/AdminPrimitives";
import {
  ROLE_DEFAULT_PERMISSIONS,
  ROLE_LABELS,
  type StaffRole,
} from "@/lib/auth/permissions";

interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  active: number;
  last_login_at: string | null;
  created_at: string;
}

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<StaffRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "product_manager" as StaffRole,
  });

  const loadStaff = useCallback(async () => {
    const res = await fetch("/api/admin/staff");
    if (res.ok) {
      const d = (await res.json()) as { staff: StaffRow[] };
      setStaff(d.staff);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadStaff();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadStaff]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2800);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(d.error || "Failed to add staff member");
      return;
    }
    setModalOpen(false);
    setForm({ name: "", email: "", password: "", role: "product_manager" });
    flash("Staff member created");
    loadStaff();
  };

  const updateStaff = async (id: string, body: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/staff/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      flash(d.error || "Update blocked");
      return;
    }
    flash("Permissions updated & active sessions refreshed");
    loadStaff();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/staff/${deleteTarget.id}`, {
      method: "DELETE",
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) {
      flash(d.error || "Delete blocked");
    } else {
      flash("Staff member removed");
      loadStaff();
    }
    setDeleteTarget(null);
  };

  return (
    <div>
      <AdminPageHeader
        title="Staff & Permissions"
        description="Role-based access control enforced on every server API endpoint."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-neutral-950 px-3.5 py-2 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Invite Staff</span>
          </button>
        }
      />

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-4 py-2.5 text-xs font-medium dark:border-neutral-800 dark:bg-neutral-900">
          <Check className="h-3.5 w-3.5 text-emerald-500" />
          <span>{notice}</span>
        </div>
      )}

      <AdminCard className="mb-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Module Permissions</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Login</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {staff.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{s.name}</p>
                    <p className="font-mono text-[11px] text-neutral-500">
                      {s.email}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={s.role}
                      onChange={(e) =>
                        updateStaff(s.id, { role: e.target.value })
                      }
                      className="h-8 rounded border border-neutral-200 bg-white px-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                    >
                      {(Object.keys(ROLE_LABELS) as StaffRole[]).map((role) => (
                        <option key={role} value={role}>
                          {ROLE_LABELS[role]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-[11px] text-neutral-500">
                    {Object.keys(ROLE_DEFAULT_PERMISSIONS[s.role] || {}).join(
                      ", "
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        updateStaff(s.id, { active: s.active !== 1 })
                      }
                      className="cursor-pointer"
                    >
                      <StatusPill
                        status={s.active === 1 ? "active" : "archived"}
                      />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-[11px] text-neutral-500 tabular-nums">
                    {s.last_login_at
                      ? s.last_login_at.replace("T", " ").slice(0, 16)
                      : "Never"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(s)}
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

      {/* Role Matrix Summary */}
      <AdminCard className="p-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
          <Shield className="h-3.5 w-3.5" />
          <span>RBAC Permission Matrix</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {(Object.keys(ROLE_LABELS) as StaffRole[]).map((role) => (
            <div
              key={role}
              className="rounded border border-neutral-200 p-3 dark:border-neutral-800"
            >
              <p className="font-semibold">{ROLE_LABELS[role]}</p>
              <p className="mt-1 text-[11px] text-neutral-500 leading-relaxed">
                {Object.entries(ROLE_DEFAULT_PERMISSIONS[role])
                  .map(([mod, acts]) => `${mod} (${acts?.join("/")})`)
                  .join(" · ")}
              </p>
            </div>
          ))}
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
            className="relative z-10 w-full max-w-md rounded-lg border border-neutral-200 bg-white p-6 space-y-4 dark:border-neutral-800 dark:bg-[#111113]"
          >
            <h3 className="text-sm font-semibold">Add Staff Account</h3>
            {error && (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}
            <div>
              <label className="mb-1 block text-[11px] text-neutral-500">
                Full Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-neutral-500">
                Work Email *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) =>
                  setForm((p) => ({ ...p, email: e.target.value }))
                }
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-neutral-500">
                Temporary Password (min 8 chars) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) =>
                  setForm((p) => ({ ...p, password: e.target.value }))
                }
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-neutral-500">
                Role *
              </label>
              <select
                value={form.role}
                onChange={(e) =>
                  setForm((p) => ({ ...p, role: e.target.value as StaffRole }))
                }
                className="h-9 w-full rounded border border-neutral-200 bg-white px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              >
                {(Object.keys(ROLE_LABELS) as StaffRole[]).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded border border-neutral-200 px-3 py-1.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-neutral-950 px-4 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                Create Staff
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Staff Account"
        description={`Permanently delete ${deleteTarget?.name} (${deleteTarget?.email})?`}
        confirmLabel="Remove"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
