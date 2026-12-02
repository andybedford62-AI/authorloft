import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSuperAdminId } from "@/lib/super-admin-auth";
import { announcementSchema } from "@/lib/announcements";

type Ctx = { params: Promise<{ id: string }> };
const withCount = { _count: { select: { dismissals: true } } } as const;

/** Full edit (form), or `{ isActive }` alone to switch it on/off from the list. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  if (!await requireSuperAdminId()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => null);

  let data;
  if (body && typeof body === "object" && Object.keys(body).length === 1 && typeof body.isActive === "boolean") {
    data = { isActive: body.isActive };
  } else {
    const parsed = announcementSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    data = parsed.data;
  }

  const updated = await prisma.announcement.update({ where: { id }, data, include: withCount }).catch(() => null);
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  if (!await requireSuperAdminId()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const deleted = await prisma.announcement.delete({ where: { id } }).catch(() => null);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
