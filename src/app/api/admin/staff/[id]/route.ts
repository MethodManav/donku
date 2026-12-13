import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";

const patchStaffSchema = z.object({
  role: z
    .enum([
      "super_admin",
      "admin",
      "product_manager",
      "order_manager",
      "marketing_manager",
      "analyst",
    ])
    .optional(),
  active: z.boolean().optional(),
  customPermissions: z.record(z.string(), z.array(z.string())).nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("staff", "write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();

  const existing = db
    .prepare(`SELECT id, name, email, role, active FROM staff_users WHERE id = ?`)
    .get(id) as
    | { id: string; name: string; email: string; role: string; active: number }
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = patchStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update" }, { status: 400 });
    }

    const d = parsed.data;
    if (id === auth.session.id && d.active === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own active session." },
        { status: 400 }
      );
    }

    db.prepare(
      `UPDATE staff_users SET
        role = COALESCE(?, role),
        active = COALESCE(?, active),
        custom_permissions_json = ?
       WHERE id = ?`
    ).run(
      d.role ?? null,
      d.active !== undefined ? (d.active ? 1 : 0) : null,
      d.customPermissions !== undefined
        ? d.customPermissions
          ? JSON.stringify(d.customPermissions)
          : null
        : null,
      id
    );

    if (d.active === false || (d.role && d.role !== existing.role)) {
      db.prepare(`DELETE FROM staff_sessions WHERE user_id = ?`).run(id);
    }

    recordAuditLog({
      actor: auth.session,
      action: "staff.permissions_updated",
      resourceType: "staff_user",
      resourceId: existing.email,
      previousValue: { role: existing.role, active: existing.active === 1 },
      newValue: d,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update staff" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("staff", "delete");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  if (id === auth.session.id) {
    return NextResponse.json(
      { error: "You cannot delete your own account." },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db
    .prepare(`SELECT id, email, role FROM staff_users WHERE id = ?`)
    .get(id) as { id: string; email: string; role: string } | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Staff not found" }, { status: 404 });
  }

  db.prepare(`DELETE FROM staff_users WHERE id = ?`).run(id);

  recordAuditLog({
    actor: auth.session,
    action: "staff.deleted",
    resourceType: "staff_user",
    resourceId: existing.email,
    previousValue: existing,
  });

  return NextResponse.json({ ok: true });
}
