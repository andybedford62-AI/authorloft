import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSuperAdminId } from "@/lib/super-admin-auth";
import { announcementSchema } from "@/lib/announcements";

const withCount = { _count: { select: { dismissals: true } } } as const;

export async function GET() {
  if (!await requireSuperAdminId()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await prisma.announcement.findMany({ orderBy: { startsAt: "desc" }, include: withCount });
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  if (!await requireSuperAdminId()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = announcementSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const created = await prisma.announcement.create({ data: parsed.data, include: withCount });
  return NextResponse.json(created, { status: 201 });
}
