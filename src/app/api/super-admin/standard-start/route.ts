import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSuperAdminId } from "@/lib/super-admin-auth";

// Super Admin → Platform Settings → Standard Start. Normally always on (no end
// date). name + nameEndsAt = optional holiday label (e.g. Christmas Special)
// that reverts to the plain name after its date. days = null switches the
// whole offer off; authors already in their period keep it.
const SELECT = { standardStartDays: true, standardStartOfferEndsAt: true, standardStartName: true, standardStartNameEndsAt: true } as const;

async function stats() {
  const now = new Date();
  const [inPeriod, used] = await Promise.all([
    prisma.author.count({ where: { standardStartUsedAt: { not: null }, trialEndsAt: { gt: now } } }),
    prisma.author.count({ where: { standardStartUsedAt: { not: null } } }),
  ]);
  return { inPeriod, used };
}

export async function GET() {
  if (!await requireSuperAdminId()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const config = await prisma.systemConfig.upsert({ where: { id: "main" }, create: { id: "main" }, update: {}, select: SELECT });
  return NextResponse.json({ ...config, ...(await stats()) });
}

export async function PATCH(req: NextRequest) {
  if (!await requireSuperAdminId()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));

  let days: number | null = null;
  if (body.days !== null && body.days !== undefined && body.days !== "") {
    days = parseInt(String(body.days), 10);
    if (isNaN(days) || days < 1 || days > 90) {
      return NextResponse.json({ error: "Days must be 1–90 (or empty to switch the offer off)." }, { status: 400 });
    }
  }

  let offerEndsAt: Date | null = null;
  if (body.offerEndsAt) {
    offerEndsAt = new Date(String(body.offerEndsAt));
    if (isNaN(offerEndsAt.getTime())) return NextResponse.json({ error: "Invalid last day." }, { status: 400 });
  }

  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 60) : null;

  let nameEndsAt: Date | null = null;
  if (name && body.nameEndsAt) {
    nameEndsAt = new Date(String(body.nameEndsAt));
    if (isNaN(nameEndsAt.getTime())) return NextResponse.json({ error: "Invalid holiday name end date." }, { status: 400 });
  }

  const config = await prisma.systemConfig.upsert({
    where:  { id: "main" },
    create: { id: "main", standardStartDays: days, standardStartOfferEndsAt: offerEndsAt, standardStartName: name, standardStartNameEndsAt: nameEndsAt },
    update: { standardStartDays: days, standardStartOfferEndsAt: offerEndsAt, standardStartName: name, standardStartNameEndsAt: nameEndsAt },
    select: SELECT,
  });
  return NextResponse.json({ ...config, ...(await stats()) });
}
