import { NextRequest, NextResponse } from "next/server";
import { checkStorageQuota, declaredSize } from "@/lib/storage-quota";
import { prisma } from "@/lib/db";
import { deleteFromSupabaseStorage } from "@/lib/supabase-storage";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/api-rate-limit";
import { canUseFeature } from "@/lib/plan-limits";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

/**
 * POST /api/admin/upload/book-file-complete
 *
 * Step 2 of direct browser → Supabase upload.
 * Called after the browser has successfully uploaded the file directly to Supabase.
 * Records fileKey, fileUrl, and fileName on the BookDirectSaleItem.
 *
 * Body: { itemId, fileKey, fileName }
 * Returns: { ok: true, fileUrl, fileKey, fileName }
 */
export async function POST(req: NextRequest) {
  try {
    const authorId = await getAdminAuthorIdForApi();
    if (!authorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const _rl = await enforceRateLimit(req, { bucket: "upload", maxRequests: 20, windowSeconds: 60, userId: authorId });
    if (_rl) return _rl;

    const body = await req.json();
    const { itemId, fileKey, fileName } = body;

    if (!itemId || !fileKey || !fileName) {
      return NextResponse.json({ error: "itemId, fileKey, and fileName are required" }, { status: 400 });
    }

    // Ensure the fileKey is scoped to this author — prevents cross-author file association
    if (!fileKey.startsWith(`${authorId}/`)) {
      return NextResponse.json({ error: "Invalid file key" }, { status: 400 });
    }

    // Verify the sale item belongs to this author
    const saleItem = await prisma.bookDirectSaleItem.findFirst({
      where: { id: itemId, book: { authorId } },
      select: { id: true, fileKey: true, isActive: true, isReaderMagnet: true },
    });
    if (!saleItem) {
      return NextResponse.json({ error: "Sale item not found" }, { status: 404 });
    }

    // Plan storage limit, with the real size now the object exists. Only for a
    // new file: a replacement's old file is still counted until it's deleted
    // below, and the size was already checked when the upload URL was issued.
    if (!saleItem.fileKey) {
      const overQuota = await checkStorageQuota(authorId, 0);
      if (overQuota) {
        await deleteFromSupabaseStorage("book-files", fileKey).catch(() => {});
        return overQuota;
      }
    }

    // Delete old file from storage if it existed
    if (saleItem.fileKey && saleItem.fileKey !== fileKey) {
      deleteFromSupabaseStorage("book-files", saleItem.fileKey).catch((e) =>
        console.error("[book-file-complete] Failed to delete old file:", e)
      );
    }

    // The file is in a private bucket — we store the key; signed URLs are generated at download time
    const fileUrl = `${SUPABASE_URL}/storage/v1/object/book-files/${fileKey}`;

    // First file on an item that was sitting inactive (waiting on exactly this)
    // gets switched live automatically — no separate "now activate it" step.
    // Same eligibility rules as manually activating: free Reader Magnets go
    // live immediately, paid editions still need a paid plan + connected Stripe.
    let autoActivate = !saleItem.fileKey && !saleItem.isActive;
    if (autoActivate && !saleItem.isReaderMagnet) {
      const salesCheck = await canUseFeature(authorId, "salesEnabled");
      const author = salesCheck.allowed
        ? await prisma.author.findUnique({ where: { id: authorId }, select: { stripeConnectOnboarded: true } })
        : null;
      autoActivate = salesCheck.allowed && !!author?.stripeConnectOnboarded;
    }

    await prisma.bookDirectSaleItem.update({
      where: { id: itemId },
      data: { fileUrl, fileKey, fileName, ...(autoActivate && { isActive: true }) },
    });

    return NextResponse.json({ ok: true, fileUrl, fileKey, fileName });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    console.error("[upload/book-file-complete] Error:", msg);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
