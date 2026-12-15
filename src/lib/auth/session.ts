import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { hashToken } from "@/lib/auth/crypto";
import {
  hasPermission,
  resolvePermissions,
  type AdminModule,
  type ModuleAction,
  type PermissionMap,
  type StaffRole,
} from "@/lib/auth/permissions";

export const ADMIN_SESSION_COOKIE = "donku_admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AdminUserSession {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  permissions: PermissionMap;
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "donku_dev_session_secret_change_in_production_2026"
  );
}

function signToken(rawToken: string): string {
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(rawToken)
    .digest("hex");
  return `${rawToken}.${sig}`;
}

function verifySignedToken(cookieValue: string): string | null {
  const dotIdx = cookieValue.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  const rawToken = cookieValue.slice(0, dotIdx);
  const providedSig = cookieValue.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(rawToken)
    .digest("hex");

  const a = Buffer.from(providedSig, "hex");
  const b = Buffer.from(expectedSig, "hex");
  if (a.length === 0 || a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  return rawToken;
}

export function createStaffSession(userId: string): {
  cookieValue: string;
  expiresAt: Date;
} {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  db.prepare(
    `INSERT INTO staff_sessions (token_hash, user_id, expires_at, created_at)
     VALUES (?, ?, ?, ?)`
  ).run(tokenHash, userId, expiresAt.toISOString(), now.toISOString());

  db.prepare(`UPDATE staff_users SET last_login_at = ? WHERE id = ?`).run(
    now.toISOString(),
    userId
  );

  return {
    cookieValue: signToken(rawToken),
    expiresAt,
  };
}

export function destroyStaffSession(cookieValue: string | undefined): void {
  if (!cookieValue) return;
  const rawToken = verifySignedToken(cookieValue);
  if (!rawToken) return;
  const db = getDb();
  db.prepare(`DELETE FROM staff_sessions WHERE token_hash = ?`).run(
    hashToken(rawToken)
  );
}

export async function getAdminSession(): Promise<AdminUserSession | null> {
  const cookieStore = await cookies();
  const cookieVal = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!cookieVal) return null;

  const rawToken = verifySignedToken(cookieVal);
  if (!rawToken) return null;

  const db = getDb();
  const tokenHash = hashToken(rawToken);

  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.custom_permissions_json, u.active,
        CASE WHEN s.expires_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now') THEN 1 ELSE 0 END as is_expired
       FROM staff_sessions s
       JOIN staff_users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        id: string;
        name: string;
        email: string;
        role: StaffRole;
        custom_permissions_json: string | null;
        active: number;
        is_expired: number;
      }
    | undefined;

  if (!row || row.active !== 1) return null;
  if (row.is_expired === 1) {
    db.prepare(`DELETE FROM staff_sessions WHERE token_hash = ?`).run(tokenHash);
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    permissions: resolvePermissions(row.role, row.custom_permissions_json),
  };
}

export async function requireAdminApi(
  module: AdminModule,
  action: ModuleAction = "read"
): Promise<
  | { session: AdminUserSession; error?: never }
  | { session?: never; error: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  if (!hasPermission(session.permissions, module, action)) {
    return {
      error: NextResponse.json(
        {
          error: `Forbidden: requires ${module}:${action} permission`,
        },
        { status: 403 }
      ),
    };
  }

  return { session };
}
