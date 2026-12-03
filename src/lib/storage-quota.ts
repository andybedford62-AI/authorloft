// Plan storage limits (Plan.maxStorageMb: Free 100 MB, Standard 5 GB (5000),
// Premium 50 GB; null = unlimited). Every author file lives under
// "<authorId>/..." in Supabase Storage, so usage is the sum of those objects
// across all buckets. Over the limit = new uploads are refused; nothing
// already stored is ever deleted. Super admins are exempt.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { formatStorageSize } from "@/lib/storage-quota-format";

export { formatStorageSize };

// Decimal units (1 MB = 1,000,000 bytes), matching how pricing and /features show plan storage (5000 MB = "5 GB").
const BYTES_PER_MB = 1_000_000;

export const STORAGE_UPGRADE_HREF = "/admin/settings?tab=billing";

/** Pure rule, for tests: does adding `incomingBytes` fit? */
export function fitsStorageLimit(opts: {
  usedBytes:     number;
  incomingBytes: number;
  maxStorageMb:  number | null | undefined;
  isSuperAdmin:  boolean;
}): boolean {
  if (opts.isSuperAdmin) return true;
  if (opts.maxStorageMb === null || opts.maxStorageMb === undefined) return true;
  return opts.usedBytes + Math.max(0, opts.incomingBytes) <= opts.maxStorageMb * BYTES_PER_MB;
}

/** Bytes stored under this author's folder, all buckets. */
export async function getStorageUsedBytes(authorId: string): Promise<number> {
  // authorId is a cuid (letters/digits only); escape LIKE wildcards anyway.
  const prefix = authorId.replace(/[\\%_]/g, (c) => `\\${c}`) + "/%";
  const rows = await prisma.$queryRaw<{ used: bigint | null }[]>`
    SELECT COALESCE(SUM((metadata->>'size')::bigint), 0) AS used
    FROM storage.objects
    WHERE name LIKE ${prefix}`;
  return Number(rows[0]?.used ?? 0);
}

export interface StorageUsage {
  usedBytes:    number;
  /** null = unlimited (or super admin). */
  limitBytes:   number | null;
}

export async function getStorageUsage(authorId: string): Promise<StorageUsage> {
  const [author, usedBytes] = await Promise.all([
    prisma.author.findUnique({
      where:  { id: authorId },
      select: { isSuperAdmin: true, plan: { select: { maxStorageMb: true } } },
    }),
    getStorageUsedBytes(authorId),
  ]);
  const mb = author?.isSuperAdmin ? null : author?.plan?.maxStorageMb ?? null;
  return { usedBytes, limitBytes: mb === null ? null : mb * BYTES_PER_MB };
}

/**
 * Null when the upload fits; otherwise a 413 response to return as-is.
 * Fails open if usage can't be read, so a storage hiccup never blocks an
 * author's upload (logged for follow-up).
 */
export async function checkStorageQuota(authorId: string, incomingBytes: number): Promise<NextResponse | null> {
  try {
    const { usedBytes, limitBytes } = await getStorageUsage(authorId);
    if (limitBytes === null || usedBytes + Math.max(0, incomingBytes) <= limitBytes) return null;
    // (same rule as fitsStorageLimit; limitBytes is already null for super admins)
    return NextResponse.json(
      {
        error: `This upload would go over your plan's storage (${formatStorageSize(usedBytes)} of ${formatStorageSize(limitBytes)} used). Delete files you no longer need, or upgrade for more space.`,
        code:  "STORAGE_LIMIT",
        usedBytes,
        limitBytes,
        upgradeHref: STORAGE_UPGRADE_HREF,
      },
      { status: 413 },
    );
  } catch (e) {
    console.error("[storage-quota] usage check failed, allowing upload:", e);
    return null;
  }
}

/** Reads a declared file size from a JSON body (signed-URL uploads); 0 if absent or invalid. */
export function declaredSize(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
