import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";
import { getAdminContentCounts } from "@/lib/admin-content-types-server";
import { CONTENT_TYPES, contentTypesSchema, resolveAdminContentTypes } from "@/lib/admin-content-types";

// Settings → What do you create? The admin menu shows these types plus any
// type the author already has content for.

async function state(authorId: string) {
  const [author, counts] = await Promise.all([
    prisma.author.findUnique({
      where:  { id: authorId },
      select: { creatorType: true, adminContentTypes: true },
    }),
    getAdminContentCounts(authorId),
  ]);
  if (!author) return null;
  const types = resolveAdminContentTypes({ creatorType: author.creatorType, chosen: author.adminContentTypes, counts });
  return { types, counts };
}

export async function GET() {
  const authorId = await getAdminAuthorIdForApi();
  if (!authorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const s = await state(authorId);
  if (!s) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(s);
}

export async function PATCH(req: NextRequest) {
  const authorId = await getAdminAuthorIdForApi();
  if (!authorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = contentTypesSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid content types." }, { status: 400 });
  }

  // A type with content can't be unticked: add it back.
  const counts = await getAdminContentCounts(authorId);
  const chosen = CONTENT_TYPES.filter((t) => parsed.data.types.includes(t) || counts[t] > 0);

  await prisma.author.update({ where: { id: authorId }, data: { adminContentTypes: chosen } });
  return NextResponse.json({ types: chosen, counts });
}
