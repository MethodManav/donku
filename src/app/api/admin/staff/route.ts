import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/crypto";
import { recordAuditLog } from "@/lib/services/audit";

const createStaffSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum([
    "super_admin",
    "admin",
    "product_manager",
    "order_manager",
    "marketing_manager",
    "analyst",
  ]),
  customPermissions: z.record(z.string(), z.array(z.string())).nullable().optional(),
});

export async function GET() {
  const auth = await requireAdminApi("staff", "read");
  if (auth.error) return auth.error;

  const db = getDb();
  const staff = db
    .prepare(
      `SELECT id, name, email, role, custom_permissions_json, active, last_login_at, created_at
       FROM staff_users
       ORDER BY created_at ASC`
    )
    .all();

  return NextResponse.json({ staff });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("staff", "write");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid staff data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const id = generateId("staff");
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO staff_users (
        id, name, email, password_hash, role, custom_permissions_json, active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
    ).run(
      id,
      d.name.trim(),
      d.email.trim().toLowerCase(),
      hashPassword(d.password),
      d.role,
      d.customPermissions ? JSON.stringify(d.customPermissions) : null,
      now
    );

    recordAuditLog({
      actor: auth.session,
      action: "staff.created",
      resourceType: "staff_user",
      resourceId: id,
      newValue: { name: d.name, email: d.email, role: d.role },
    });

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create staff user";
    return NextResponse.json(
      { error: msg.includes("UNIQUE") ? "Email already exists" : msg },
      { status: msg.includes("UNIQUE") ? 409 : 400 }
    );
  }
}
