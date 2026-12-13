import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { requireAdminApi } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/services/audit";
import { revalidateStorefront } from "@/lib/services/revalidate";

const VALID_KEYS = [
  "announcements",
  "hero_campaigns",
  "homepage_layout",
  "navigation",
  "info_pages",
  "global_seo",
] as const;

const saveConfigSchema = z.object({
  key: z.enum(VALID_KEYS),
  value: z.unknown(),
  mode: z.enum(["draft", "publish"]).default("publish"),
});

export async function GET() {
  const auth = await requireAdminApi("storefront", "read");
  if (auth.error) return auth.error;

  const db = getDb();
  const rows = db
    .prepare(`SELECT key, value_json, draft_json, updated_at FROM storefront_config`)
    .all() as Array<{
    key: string;
    value_json: string;
    draft_json: string | null;
    updated_at: string;
  }>;

  const config: Record<
    string,
    { published: unknown; draft: unknown; hasDraft: boolean; updatedAt: string }
  > = {};

  for (const r of rows) {
    const published = JSON.parse(r.value_json);
    const draft = r.draft_json ? JSON.parse(r.draft_json) : null;
    config[r.key] = {
      published,
      draft: draft ?? published,
      hasDraft: Boolean(r.draft_json),
      updatedAt: r.updated_at,
    };
  }

  return NextResponse.json({ config });
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const parsed = saveConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid storefront payload" },
        { status: 400 }
      );
    }

    const { key, value, mode } = parsed.data;
    const auth = await requireAdminApi(
      "storefront",
      mode === "publish" ? "publish" : "write"
    );
    if (auth.error) return auth.error;

    if (
      mode === "publish" &&
      !hasPermission(auth.session.permissions, "storefront", "publish")
    ) {
      return NextResponse.json(
        { error: "Forbidden: requires storefront:publish permission" },
        { status: 403 }
      );
    }

    const db = getDb();
    const now = new Date().toISOString();
    const serialized = JSON.stringify(value);
    const prevRow = db
      .prepare(`SELECT value_json FROM storefront_config WHERE key = ?`)
      .get(key) as { value_json: string } | undefined;

    if (mode === "draft") {
      db.prepare(
        `INSERT INTO storefront_config (key, value_json, draft_json, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET draft_json = excluded.draft_json, updated_at = excluded.updated_at`
      ).run(key, prevRow?.value_json ?? serialized, serialized, now);
    } else {
      db.prepare(
        `INSERT INTO storefront_config (key, value_json, draft_json, updated_at)
         VALUES (?, ?, NULL, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, draft_json = NULL, updated_at = excluded.updated_at`
      ).run(key, serialized, now);

      revalidateStorefront();
    }

    recordAuditLog({
      actor: auth.session,
      action:
        mode === "publish"
          ? "storefront.published"
          : "storefront.draft_saved",
      resourceType: "storefront_config",
      resourceId: key,
      previousValue: prevRow ? JSON.parse(prevRow.value_json) : null,
      newValue: value,
    });

    return NextResponse.json({ ok: true, mode, key });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save config" },
      { status: 400 }
    );
  }
}
