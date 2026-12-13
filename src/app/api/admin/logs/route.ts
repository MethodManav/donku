import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";

export async function GET(request: Request) {
  const auth = await requireAdminApi("audit", "read");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const resourceType = searchParams.get("resourceType") || "";
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200`)
    .all() as Array<Record<string, unknown>>;

  const filtered = rows.filter((r) => {
    if (resourceType && r.resource_type !== resourceType) return false;
    if (q) {
      const hay = `${r.actor_name} ${r.action} ${r.resource_type} ${r.resource_id}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json({ logs: filtered });
}
