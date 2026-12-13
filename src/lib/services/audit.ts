import { generateId, getDb } from "@/lib/db/client";
import type { AdminUserSession } from "@/lib/auth/session";

export interface AuditEntryInput {
  actor?: Pick<AdminUserSession, "id" | "name" | "role"> | null;
  actorNameFallback?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  previousValue?: unknown;
  newValue?: unknown;
}

export function recordAuditLog(input: AuditEntryInput): void {
  const db = getDb();
  const actorId = input.actor?.id ?? "";
  const actorName = input.actor?.name ?? input.actorNameFallback ?? "System";
  const actorRole = input.actor?.role ?? "system";

  db.prepare(
    `INSERT INTO audit_logs (
      id, actor_id, actor_name, actor_role, action, resource_type, resource_id,
      previous_value_json, new_value_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    generateId("aud"),
    actorId,
    actorName,
    actorRole,
    input.action,
    input.resourceType,
    input.resourceId ?? "",
    input.previousValue !== undefined
      ? JSON.stringify(input.previousValue)
      : null,
    input.newValue !== undefined ? JSON.stringify(input.newValue) : null,
    new Date().toISOString()
  );
}
