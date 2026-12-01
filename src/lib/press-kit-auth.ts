import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";
import { isPressKitPreview } from "@/lib/press-kit-access";

/** Session, preview list, plan and book ownership — every press kit API route starts here. */
export async function authorizePressKit(params: Promise<{ bookId: string }>) {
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
    return { error: NextResponse.json({ error: "Book Promo requires a Standard plan or higher." }, { status: 403 }) };
  }

  const { bookId } = await params;
  const book = await prisma.book.findFirst({
    where:  { id: bookId, authorId, isPublished: true },
    select: { id: true },
  });
  if (!book) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };

  return { authorId, bookId: book.id };
}
