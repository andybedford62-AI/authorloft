import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Newspaper, Download } from "lucide-react";
import { prisma } from "@/lib/db";
import { getAdminAuthorId } from "@/lib/admin-auth";
import { isPressKitPreview } from "@/lib/press-kit-access";
import { buildPressKit, parseHighlights } from "@/lib/press-kit-data";
import { PressKitForm } from "@/components/admin/press-kit-form";

export const metadata = { title: "Press Kit (New)" };

export default async function AdminPressKitPage({
  searchParams,
}: {
  searchParams: Promise<{ book?: string }>;
}) {
  const authorId = await getAdminAuthorId();

  const author = await prisma.author.findUnique({
    where:  { id: authorId },
    select: {
      name: true, displayName: true, slug: true, customDomain: true, customDomainStatus: true,
      profileImageUrl: true, pressBio: true, shortBio: true, bio: true,
      pressContact: true, contactEmail: true,
      facebookUrl: true, instagramUrl: true, youtubeUrl: true, twitterUrl: true, tiktokUrl: true,
      plan: { select: { mediaKitEnabled: true } },
    },
  });
  if (!author) redirect("/login");
  if (!isPressKitPreview(author.slug)) notFound();

  const heading = (
    <div className="flex items-center gap-3">
      <Newspaper className="h-6 w-6 text-gray-500" />
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Press Kit (New)</h1>
        <p className="text-sm text-gray-500 mt-0.5">A one-page flyer for a single book. Your Media Kit is unchanged.</p>
      </div>
    </div>
  );

  if (!author.plan?.mediaKitEnabled) {
    return (
      <div className="space-y-6">
        {heading}
        <p className="text-sm text-gray-600">The Press Kit requires a Standard plan or higher.</p>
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

  const book = selectedId
    ? await prisma.book.findFirst({
        where:  { id: selectedId, authorId },
        select: {
          title: true, slug: true, subtitle: true, shortDescription: true, description: true,
          coverImageUrl: true, releaseDate: true, publishedAt: true, pageCount: true,
          formatPrices: true, isbn: true,
          genres:        { select: { genre: { select: { name: true } } } },
          retailerLinks: { select: { label: true, isActive: true }, orderBy: { sortOrder: "asc" } },
          pressKit: true,
        },
      })
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        {heading}
        <a
          href="/api/admin/media-kit/pdf"
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
        >
          Open original PDF <Download className="h-3.5 w-3.5" />
        </a>
      </div>

      {!book || !selectedId ? (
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

          <PressKitForm
            key={selectedId}
            bookId={selectedId}
            saved={{
              tagline:       book.pressKit?.tagline       ?? "",
              synopsis:      book.pressKit?.synopsis      ?? "",
              highlights:    parseHighlights(book.pressKit?.highlights),
              bio:           book.pressKit?.bio           ?? "",
              isbnPaperback: book.pressKit?.isbnPaperback ?? "",
              isbnHardcover: book.pressKit?.isbnHardcover ?? "",
              isbnEbook:     book.pressKit?.isbnEbook     ?? "",
              qrUrl:         book.pressKit?.qrUrl         ?? "",
              qrLabel:       book.pressKit?.qrLabel       ?? "",
              scene:         book.pressKit?.scene         ?? "",
              mood:          book.pressKit?.mood          ?? "",
            }}
            defaults={buildPressKit(book, author, null).fields}
            bookIsbn={book.isbn}
            issues={buildPressKit(book, author, book.pressKit).issues}
          />
        </>
      )}
    </div>
  );
}
