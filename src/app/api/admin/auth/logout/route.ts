import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  destroyStaffSession,
  getAdminSession,
} from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/services/audit";

export async function POST() {
  const session = await getAdminSession();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  destroyStaffSession(token);

  if (session) {
    recordAuditLog({
      actor: session,
      action: "staff.logout",
      resourceType: "staff_user",
      resourceId: session.id,
    });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ADMIN_SESSION_COOKIE);
  return response;
}
