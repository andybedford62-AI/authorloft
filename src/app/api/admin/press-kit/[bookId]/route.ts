import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { authorizePressKit } from "@/lib/press-kit-auth";
import { pressKitSchema } from "@/lib/schemas/press-kit";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ bookId: string }> }) {
  const auth = await authorizePressKit(params);
  if (auth.error) return auth.error;

  const saved = await prisma.bookPressKit.findUnique({ where: { bookId: auth.bookId } });
  return NextResponse.json({ saved });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ bookId: string }> }) {
  const auth = await authorizePressKit(params);
  if (auth.error) return auth.error;

  const parsed = pressKitSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: `${issue.path.join(".") || "Form"}: ${issue.message}` }, { status: 400 });
  }

  const { highlights, ...rest } = parsed.data;
  const data = { ...rest, highlights: highlights.length ? highlights : Prisma.DbNull };

  const saved = await prisma.bookPressKit.upsert({
    where:  { bookId: auth.bookId },
    create: { bookId: auth.bookId, ...data },
    update: data,
  });
  return NextResponse.json({ saved });
}
