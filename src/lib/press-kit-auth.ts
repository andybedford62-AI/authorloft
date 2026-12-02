import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";
import { checkFeatureAccess } from "@/lib/feature-gates-server";
import { BOOK_PROMO_GATE, bookPromoLockedMessage, isPressKitPreview } from "@/lib/press-kit-access";

/** Session, preview list, plan gate and book ownership — every press kit API route starts here. */
export async function authorizePressKit(params: Promise<{ bookId: string }>) {
  const authorId = await getAdminAuthorIdForApi();
  if (!authorId) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const author = await prisma.author.findUnique({
    where:  { id: authorId },
    select: { slug: true, plan: { select: { tier: true } } },
  });
  if (!isPressKitPreview(author?.slug)) {
    return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  const access = await checkFeatureAccess(BOOK_PROMO_GATE, author?.plan?.tier);
  if (!access.allowed) {
    return { error: NextResponse.json({ error: bookPromoLockedMessage(access.required) }, { status: 403 }) };
  }

  const { bookId } = await params;
  const book = await prisma.book.findFirst({
    where:  { id: bookId, authorId, isPublished: true },
    select: { id: true },
  });
  if (!book) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };

  return { authorId, bookId: book.id };
}
