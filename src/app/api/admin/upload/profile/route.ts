import { NextRequest, NextResponse } from "next/server";
import { checkStorageQuota } from "@/lib/storage-quota";
import { prisma } from "@/lib/db";
import nodePath from "path";
import fs from "fs/promises";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/api-rate-limit";

const MAX_BYTES    = 5 * 1024 * 1024;
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"];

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
      { error: "Only JPEG, PNG, WebP and GIF images are allowed" },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be 5 MB or smaller" },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const rawBuffer   = Buffer.from(arrayBuffer);
  const { optimizeImageForWeb } = await import("@/lib/image-processing");
  const { buffer, contentType, ext } = await optimizeImageForWeb(rawBuffer, file.type, { maxDimension: 1200 });

  let publicUrl: string;

  if (SUPABASE_CONFIGURED) {
    // ── Supabase Storage (production) ────────────────────────────────────────
    // Plan storage limit (src/lib/storage-quota.ts)
    const overQuota = await checkStorageQuota(authorId, (file as File).size);
    if (overQuota) return overQuota;
    const { uploadToSupabaseStorage, ONE_YEAR_CACHE } = await import("@/lib/supabase-storage");
    const storagePath = `${authorId}/profiles/${Date.now()}.${ext}`;
    try {
      publicUrl = await uploadToSupabaseStorage("book-covers", storagePath, buffer, contentType, ONE_YEAR_CACHE);
    } catch (err) {
      console.error("[upload/profile] Supabase error:", err);
      return NextResponse.json(
        { error: "Upload failed. Check your Supabase Storage configuration." },
        { status: 500 }
      );
    }
  } else {
    // ── Local filesystem fallback (development, no Supabase needed) ──────────
    // Saves to /public/uploads/profiles/ and serves as a static asset URL.
    const uploadsDir = nodePath.join(process.cwd(), "public", "uploads", "profiles");
    await fs.mkdir(uploadsDir, { recursive: true });

    const filename = `${authorId}-${Date.now()}.${ext}`;
    await fs.writeFile(nodePath.join(uploadsDir, filename), buffer);
    publicUrl = `/uploads/profiles/${filename}`;
  }

  // Immediately persist the URL so the live site reflects the change
  await prisma.author.update({
    where: { id: authorId },
    data: { profileImageUrl: publicUrl },
  });

  return NextResponse.json({ url: publicUrl });
}
