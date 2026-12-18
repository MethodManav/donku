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

interface SignedPayload {
  sid: string;
  uid: string;
  exp: number;
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "donku_dev_session_secret_change_in_production_2026"
  );
}

function signPayload(payload: SignedPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("hex");
  return `${encoded}.${sig}`;
}

function verifySignedPayload(cookieValue: string): SignedPayload | null {
  const dotIdx = cookieValue.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = cookieValue.slice(0, dotIdx);
  const providedSig = cookieValue.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("hex");

  const a = Buffer.from(providedSig, "hex");
  const b = Buffer.from(expectedSig, "hex");
  if (a.length === 0 || a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SignedPayload;
    if (!parsed.sid || !parsed.uid || !parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createStaffSession(userId: string): {
  cookieValue: string;
  expiresAt: Date;
} {
  const db = getDb();
  const sid = crypto.randomBytes(24).toString("hex");
  const tokenHash = hashToken(sid);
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
    cookieValue: signPayload({
      sid,
      uid: userId,
      exp: expiresAt.getTime(),
    }),
    expiresAt,
  };
}

export function destroyStaffSession(cookieValue: string | undefined): void {
  if (!cookieValue) return;
  const payload = verifySignedPayload(cookieValue);
  if (!payload) return;
  const db = getDb();
  db.prepare(`DELETE FROM staff_sessions WHERE token_hash = ?`).run(
    hashToken(payload.sid)
  );
}

export async function getAdminSession(): Promise<AdminUserSession | null> {
  const cookieStore = await cookies();
  const cookieVal = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!cookieVal) return null;

  const payload = verifySignedPayload(cookieVal);
  if (!payload) return null;

  const db = getDb();
  const tokenHash = hashToken(payload.sid);

  // Check expiration in SQLite to avoid unstable Date.now() during Next 16 prerendering
  const sessionRow = db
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

  if (sessionRow) {
    if (sessionRow.active !== 1) return null;
    if (sessionRow.is_expired === 1) {
      db.prepare(`DELETE FROM staff_sessions WHERE token_hash = ?`).run(
        tokenHash
      );
      return null;
    }
    return {
      id: sessionRow.id,
      name: sessionRow.name,
      email: sessionRow.email,
      role: sessionRow.role,
      permissions: resolvePermissions(
        sessionRow.role,
        sessionRow.custom_permissions_json
      ),
    };
  }

  // Stateless HMAC fallback for ephemeral serverless /tmp SQLite cold starts
  const timeRow = db
    .prepare(
      `SELECT CASE WHEN ? <= (strftime('%s','now') * 1000) THEN 1 ELSE 0 END as is_expired`
    )
    .get(payload.exp) as { is_expired: number };

  if (timeRow.is_expired === 1) return null;

  const userRow = db
    .prepare(
      `SELECT id, name, email, role, custom_permissions_json, active
       FROM staff_users WHERE id = ?`
    )
    .get(payload.uid) as
    | {
        id: string;
        name: string;
        email: string;
        role: StaffRole;
        custom_permissions_json: string | null;
        active: number;
      }
    | undefined;

  if (!userRow || userRow.active !== 1) return null;

  return {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    role: userRow.role,
    permissions: resolvePermissions(
      userRow.role,
      userRow.custom_permissions_json
    ),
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
