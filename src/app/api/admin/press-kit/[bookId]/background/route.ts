import { NextRequest, NextResponse } from "next/server";
import { checkStorageQuota } from "@/lib/storage-quota";
import { prisma } from "@/lib/db";
import { authorizePressKit } from "@/lib/press-kit-auth";
import { enforceRateLimit } from "@/lib/api-rate-limit";

// Vercel refuses request bodies over 4.5 MB.
const MAX_BYTES    = 4 * 1024 * 1024;
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];

/** Removes a replaced background from storage, so old files don't pile up. */
async function deleteOldBackground(url: string | null | undefined, authorId: string) {
  const marker = "/storage/v1/object/public/book-covers/";
  const path = url?.split(marker)[1];
  if (!path?.startsWith(`${authorId}/press-kit/`) || path.includes("..")) return;
  try {
    const { deleteFromSupabaseStorage } = await import("@/lib/supabase-storage");
    await deleteFromSupabaseStorage("book-covers", path);
  } catch (err) {
    console.warn("[press-kit/background] old file not deleted:", path, err);
  }
}

const currentBackground = async (bookId: string) =>
  (await prisma.bookPressKit.findUnique({ where: { bookId }, select: { backgroundImageUrl: true } }))
    ?.backgroundImageUrl;

type Ctx = { params: Promise<{ bookId: string }> };

export async function POST(req: NextRequest, { params }: Ctx) {
  const auth = await authorizePressKit(params);
  if (auth.error) return auth.error;
  const limited = await enforceRateLimit(req, { bucket: "upload", maxRequests: 20, windowSeconds: 60, userId: auth.authorId });
  if (limited) return limited;

  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file provided" }, { status: 400 });
  if (!ALLOWED_MIME.includes(file.type)) {
    return NextResponse.json({ error: "Only JPEG, PNG or WebP images are allowed" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image must be 4 MB or smaller" }, { status: 400 });

  try {
    const { optimizeImageForWeb } = await import("@/lib/image-processing");
    const raw = Buffer.from(await file.arrayBuffer());
    const { buffer, contentType, ext } = await optimizeImageForWeb(raw, file.type, { maxDimension: 3000 });

    // Plan storage limit (src/lib/storage-quota.ts)
    const overQuota = await checkStorageQuota(auth.authorId, (file as File).size);
    if (overQuota) return overQuota;
    const { uploadToSupabaseStorage, ONE_YEAR_CACHE } = await import("@/lib/supabase-storage");
    const url = await uploadToSupabaseStorage(
      "book-covers", `${auth.authorId}/press-kit/${auth.bookId}-${Date.now()}.${ext}`, buffer, contentType, ONE_YEAR_CACHE,
    );
    const previous = await currentBackground(auth.bookId);
    await prisma.bookPressKit.upsert({
      where:  { bookId: auth.bookId },
      create: { bookId: auth.bookId, backgroundImageUrl: url },
      update: { backgroundImageUrl: url },
    });
    await deleteOldBackground(previous, auth.authorId);
    return NextResponse.json({ url });
  } catch (err) {
    console.error("[press-kit/background]", err);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}

/** Removes the background from this flyer. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const auth = await authorizePressKit(params);
  if (auth.error) return auth.error;
  const previous = await currentBackground(auth.bookId);
  await prisma.bookPressKit.updateMany({ where: { bookId: auth.bookId }, data: { backgroundImageUrl: null } });
  await deleteOldBackground(previous, auth.authorId);
  return NextResponse.json({ url: null });
}
