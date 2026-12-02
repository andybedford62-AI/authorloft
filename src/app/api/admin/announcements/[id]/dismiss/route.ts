import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminAuthorIdForApi, isImpersonating } from "@/lib/admin-auth";

/** Author closes the "What's new" banner. Not recorded while a super admin is impersonating. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authorId = await getAdminAuthorIdForApi();
  if (!authorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (await isImpersonating()) return NextResponse.json({ ok: true, recorded: false });

  const { id } = await params;
  const exists = await prisma.announcement.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.announcementDismissal.upsert({
    where:  { announcementId_authorId: { announcementId: id, authorId } },
    create: { announcementId: id, authorId },
    update: {},
  });
  return NextResponse.json({ ok: true, recorded: true });
}
