import { prisma } from "@/lib/db";
import type { ContentCounts } from "@/lib/admin-content-types";

/** How many books, courses and music lists the author has (drafts included). */
export async function getAdminContentCounts(authorId: string): Promise<ContentCounts> {
  const [books, courses, music] = await Promise.all([
    prisma.book.count({ where: { authorId } }),
    // Music lists share the Course model — always filter on kind.
    prisma.course.count({ where: { authorId, kind: "COURSE" } }),
    prisma.course.count({ where: { authorId, kind: "MUSIC" } }),
  ]);
  return { books, courses, music };
}
