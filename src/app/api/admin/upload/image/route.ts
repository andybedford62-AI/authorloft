import { NextRequest, NextResponse } from "next/server";
import { checkStorageQuota } from "@/lib/storage-quota";
import nodePath from "path";
import fs from "fs/promises";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/api-rate-limit";

const MAX_BYTES    = 8 * 1024 * 1024; // 8 MB
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];

const SUPABASE_CONFIGURED =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function POST(req: NextRequest) {
  const authorId = await getAdminAuthorIdForApi();
  if (!authorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const _rl = await enforceRateLimit(req, { bucket: "upload", maxRequests: 20, windowSeconds: 60, userId: authorId });
  if (_rl) return _rl;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart request" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!ALLOWED_MIME.includes(file.type)) {
    return NextResponse.json(
      { error: "Only JPEG, PNG, WebP, GIF and SVG images are allowed" },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be 8 MB or smaller" },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const rawBuffer   = Buffer.from(arrayBuffer);
  const { optimizeImageForWeb } = await import("@/lib/image-processing");
  const { buffer, contentType, ext } = await optimizeImageForWeb(rawBuffer, file.type, { maxDimension: 2000 });

  let publicUrl: string;

  if (SUPABASE_CONFIGURED) {
    // ── Supabase Storage (production) ────────────────────────────────────────
    // Plan storage limit (src/lib/storage-quota.ts)
    const overQuota = await checkStorageQuota(authorId, (file as File).size);
    if (overQuota) return overQuota;
    const { uploadToSupabaseStorage, ONE_YEAR_CACHE } = await import("@/lib/supabase-storage");
    const storagePath = `${authorId}/blog-images/${Date.now()}.${ext}`;
    try {
      // Reuse the existing "book-covers" bucket (same bucket, different subfolder)
      publicUrl = await uploadToSupabaseStorage("book-covers", storagePath, buffer, contentType, ONE_YEAR_CACHE);
    } catch (err) {
      console.error("[upload/image] Supabase error:", err);
      return NextResponse.json(
        { error: "Upload failed. Check your Supabase Storage configuration." },
        { status: 500 }
      );
    }
  } else {
    // ── Local filesystem fallback (development) ───────────────────────────────
    const uploadsDir = nodePath.join(process.cwd(), "public", "uploads", "blog-images");
    await fs.mkdir(uploadsDir, { recursive: true });

    const filename = `${authorId}-${Date.now()}.${ext}`;
    await fs.writeFile(nodePath.join(uploadsDir, filename), buffer);
    publicUrl = `/uploads/blog-images/${filename}`;
  }

  return NextResponse.json({ url: publicUrl });
}
