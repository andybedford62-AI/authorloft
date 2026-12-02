import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Newspaper, Download } from "lucide-react";
import { prisma } from "@/lib/db";
import { getAdminAuthorId } from "@/lib/admin-auth";
import { paletteKey } from "@/lib/press-kit-palettes";
import { checkFeatureAccess } from "@/lib/feature-gates-server";
import { BOOK_PROMO_GATE, bookPromoLockedMessage, isPressKitPreview } from "@/lib/press-kit-access";
import { bookPageIsbn, buildPressKit, exportBlockers, parseHighlights } from "@/lib/press-kit-data";
import { loadPressKit } from "@/lib/press-kit-load";
import { PressKitFlyerPanel } from "@/components/admin/press-kit-flyer-panel";
import { PressKitForm } from "@/components/admin/press-kit-form";

export const metadata = { title: "Book Promo" };

export default async function AdminPressKitPage({
  searchParams,
}: {
  searchParams: Promise<{ book?: string }>;
}) {
  const authorId = await getAdminAuthorId();

  const author = await prisma.author.findUnique({
    where:  { id: authorId },
    select: { slug: true, plan: { select: { tier: true, mediaKitEnabled: true } } },
  });
  if (!author) redirect("/login");
  if (!isPressKitPreview(author.slug)) notFound();
  const access = await checkFeatureAccess(BOOK_PROMO_GATE, author.plan?.tier);

  const heading = (
    <div className="flex items-center gap-3">
      <Newspaper className="h-6 w-6 text-gray-500" />
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Book Promo</h1>
        <p className="text-sm text-gray-500 mt-0.5">A one-page promo for a single book, ready to share on social media.</p>
      </div>
    </div>
  );

  if (!access.allowed) {
    return (
      <div className="space-y-6">
        {heading}
        <p className="text-sm text-gray-600">{bookPromoLockedMessage(access.required)}</p>
      </div>
    );
  }

  const books = await prisma.book.findMany({
    where:   { authorId, isPublished: true },
    select:  { id: true, title: true },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
  });

  const { book: requested } = await searchParams;
  const selectedId = books.find((b) => b.id === requested)?.id ?? books[0]?.id;

  const kit = selectedId ? await loadPressKit(authorId, selectedId) : null;
  const book = kit?.book;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        {heading}
        {/* Media Kit has its own gate, so only link to its PDF when the plan includes it. */}
        {author.plan?.mediaKitEnabled && (
          <a
            href="/api/admin/media-kit/pdf"
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
          >
            Open Media Kit PDF <Download className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {!kit || !book || !selectedId ? (
        <p className="text-sm text-gray-600">
          Publish a book first. <Link href="/admin/books" className="text-blue-600 underline">Go to Books</Link>
        </p>
      ) : (
        <>
          <nav aria-label="Choose a book" className="flex flex-wrap gap-2">
            {books.map((b) => (
              <Link
                key={b.id}
                href={`/admin/press-kit?book=${b.id}`}
                aria-current={b.id === selectedId ? "page" : undefined}
                className={`px-3 py-1.5 text-sm rounded-lg border ${
                  b.id === selectedId
                    ? "bg-blue-600 border-blue-600 text-white"
                    : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {b.title}
              </Link>
            ))}
          </nav>

          <PressKitFlyerPanel
            key={`flyer-${selectedId}`}
            bookId={selectedId}
            blockers={exportBlockers(kit.fields)}
            backgroundUrl={book.pressKit?.backgroundImageUrl ?? null}
            version={book.pressKit?.updatedAt.getTime() ?? 0}
          />

          <PressKitForm
            key={selectedId}
            bookId={selectedId}
            palette={paletteKey(book.pressKit?.palette)}
            saved={{
              heading:       book.pressKit?.heading       ?? "",
              tagline:       book.pressKit?.tagline       ?? "",
              synopsis:      book.pressKit?.synopsis      ?? "",
              highlights:    parseHighlights(book.pressKit?.highlights),
              bio:           book.pressKit?.bio           ?? "",
              isbnPaperback: book.pressKit?.isbnPaperback ?? "",
              isbnHardcover: book.pressKit?.isbnHardcover ?? "",
              isbnEbook:     book.pressKit?.isbnEbook     ?? "",
              qrUrl:         book.pressKit?.qrUrl         ?? "",
              qrLabel:       book.pressKit?.qrLabel       ?? "",
            }}
            defaults={buildPressKit(book, kit.author, null).fields}
            bookIsbn={bookPageIsbn(book)}
            issues={kit.issues}
          />
        </>
      )}
    </div>
  );
}
