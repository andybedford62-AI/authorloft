import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";
import { isPressKitPreview } from "@/lib/press-kit-access";
import { pressKitSchema } from "@/lib/schemas/press-kit";

/** Session, preview list, plan and ownership. Returns an error response or the ids. */
async function authorize(params: Promise<{ bookId: string }>) {
  const authorId = await getAdminAuthorIdForApi();
  if (!authorId) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const author = await prisma.author.findUnique({
    where:  { id: authorId },
    select: { slug: true, plan: { select: { mediaKitEnabled: true } } },
  });
  if (!isPressKitPreview(author?.slug)) {
    return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  if (!author?.plan?.mediaKitEnabled) {
    return { error: NextResponse.json({ error: "Press Kit requires a Standard plan or higher." }, { status: 403 }) };
  }

  const { bookId } = await params;
  const book = await prisma.book.findFirst({
    where:  { id: bookId, authorId, isPublished: true },
    select: { id: true },
  });
  if (!book) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };

  return { bookId: book.id };
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ bookId: string }> }) {
  const auth = await authorize(params);
  if (auth.error) return auth.error;

  const saved = await prisma.bookPressKit.findUnique({ where: { bookId: auth.bookId } });
  return NextResponse.json({ saved });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ bookId: string }> }) {
  const auth = await authorize(params);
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
