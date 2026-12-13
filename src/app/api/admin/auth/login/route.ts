import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { verifyPassword } from "@/lib/auth/crypto";
import { ADMIN_SESSION_COOKIE, createStaffSession } from "@/lib/auth/session";
import { resolvePermissions, type StaffRole } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/services/audit";

const loginSchema = z.object({
  email: z.string().email("Enter a valid work email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const db = getDb();
    const user = db
      .prepare(
        `SELECT id, name, email, password_hash, role, custom_permissions_json, active
         FROM staff_users WHERE email = ?`
      )
      .get(parsed.data.email.trim().toLowerCase()) as
      | {
          id: string;
          name: string;
          email: string;
          password_hash: string;
          role: StaffRole;
          custom_permissions_json: string | null;
          active: number;
        }
      | undefined;

    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (user.active !== 1) {
      return NextResponse.json(
        { error: "This staff account is deactivated. Contact Super Admin." },
        { status: 403 }
      );
    }

    const { cookieValue, expiresAt } = createStaffSession(user.id);
    const permissions = resolvePermissions(
      user.role,
      user.custom_permissions_json
    );

    recordAuditLog({
      actor: { id: user.id, name: user.name, role: user.role },
      action: "staff.login",
      resourceType: "staff_user",
      resourceId: user.id,
      newValue: { email: user.email },
    });

    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      process.env.COOKIE_SECURE === "true";

    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions,
      },
    });

    response.cookies.set(ADMIN_SESSION_COOKIE, cookieValue, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      expires: expiresAt,
    });

    return response;
  } catch (err) {
    console.error("Admin login error:", err);
    return NextResponse.json(
      { error: "Authentication service error" },
      { status: 500 }
    );
  }
}
