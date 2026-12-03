import { NextRequest, NextResponse } from "next/server";
import { checkStorageQuota } from "@/lib/storage-quota";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/api-rate-limit";
import { prisma } from "@/lib/db";
import nodePath from "path";
import fs from "fs/promises";

const MAX_BYTES    = 10 * 1024 * 1024; // 10 MB — hero photos can be large
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];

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
      { error: "Only JPEG, PNG or WebP images are allowed" },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be 10 MB or smaller" },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const rawBuffer   = Buffer.from(arrayBuffer);
  const { optimizeImageForWeb } = await import("@/lib/image-processing");
  const { buffer, contentType, ext } = await optimizeImageForWeb(rawBuffer, file.type, { maxDimension: 2400 });

  let publicUrl: string;

  if (SUPABASE_CONFIGURED) {
    // Plan storage limit (src/lib/storage-quota.ts)
    const overQuota = await checkStorageQuota(authorId, (file as File).size);
    if (overQuota) return overQuota;
    const { uploadToSupabaseStorage, ONE_YEAR_CACHE } = await import("@/lib/supabase-storage");
    const storagePath = `${authorId}/hero/${Date.now()}.${ext}`;
    try {
      publicUrl = await uploadToSupabaseStorage("book-covers", storagePath, buffer, contentType, ONE_YEAR_CACHE);
    } catch (err) {
      console.error("[upload/hero] Supabase error:", err);
      return NextResponse.json(
        { error: "Upload failed. Check your Supabase Storage configuration." },
        { status: 500 }
      );
    }
  } else {
    const uploadsDir = nodePath.join(process.cwd(), "public", "uploads", "hero");
    await fs.mkdir(uploadsDir, { recursive: true });
    const filename = `${authorId}-${Date.now()}.${ext}`;
    await fs.writeFile(nodePath.join(uploadsDir, filename), buffer);
    publicUrl = `/uploads/hero/${filename}`;
  }

  // Persist immediately so the live site updates right away
  await prisma.author.update({
    where: { id: authorId },
    data: { heroImageUrl: publicUrl },
  });

  return NextResponse.json({ url: publicUrl });
}
