import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/services/audit";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const canUpload =
    hasPermission(session.permissions, "products", "write") ||
    hasPermission(session.permissions, "collections", "write") ||
    hasPermission(session.permissions, "storefront", "write");

  if (!canUpload) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported format. Upload JPG, PNG, WebP, or AVIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image exceeds 5 MB limit" },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());

    // Optional Cloudinary upload if configured in environment
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (cloudName && apiKey && apiSecret) {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const folder = "donku";
      const sigPayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto
        .createHash("sha1")
        .update(sigPayload)
        .digest("hex");

      const cloudForm = new FormData();
      cloudForm.append("file", new Blob([bytes], { type: file.type }), file.name);
      cloudForm.append("folder", folder);
      cloudForm.append("timestamp", timestamp);
      cloudForm.append("api_key", apiKey);
      cloudForm.append("signature", signature);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: cloudForm }
      );
      if (uploadRes.ok) {
        const result = (await uploadRes.json()) as { secure_url: string };
        recordAuditLog({
          actor: session,
          action: "media.uploaded",
          resourceType: "media",
          resourceId: result.secure_url,
          newValue: { storage: "cloudinary", url: result.secure_url },
        });
        return NextResponse.json({ url: result.secure_url, storage: "cloudinary" });
      }
    }

    // Local secure storage fallback (with data-URL fallback on read-only serverless fs)
    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const filename = `donku_${Date.now()}_${crypto.randomBytes(6).toString("hex")}${ext}`;
      const dest = path.join(uploadDir, filename);
      fs.writeFileSync(dest, bytes);

      const url = `/uploads/${filename}`;
      recordAuditLog({
        actor: session,
        action: "media.uploaded",
        resourceType: "media",
        resourceId: filename,
        newValue: { storage: "local", url },
      });

      return NextResponse.json({ url, storage: "local" });
    } catch {
      const dataUrl = `data:${file.type};base64,${bytes.toString("base64")}`;
      return NextResponse.json({ url: dataUrl, storage: "inline" });
    }
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
