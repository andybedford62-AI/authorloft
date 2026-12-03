import { NextResponse } from "next/server";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";
import { getStorageUsage } from "@/lib/storage-quota";

// GET /api/admin/storage-usage — { usedBytes, limitBytes } for the Settings usage bar.
export async function GET() {
  const authorId = await getAdminAuthorIdForApi();
  if (!authorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await getStorageUsage(authorId));
  } catch (e) {
    console.error("[storage-usage]", e);
    return NextResponse.json({ error: "Could not read storage usage" }, { status: 500 });
  }
}
