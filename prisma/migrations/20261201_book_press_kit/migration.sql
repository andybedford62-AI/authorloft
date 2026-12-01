-- Per-book press kit flyer entries + author TikTok link. Additive.
ALTER TABLE "Author" ADD COLUMN "tiktokUrl" TEXT;

CREATE TABLE "BookPressKit" (
  "id"                 TEXT NOT NULL,
  "bookId"             TEXT NOT NULL,
  "tagline"            TEXT,
  "synopsis"           TEXT,
  "highlights"         JSONB,
  "bio"                TEXT,
  "isbnPaperback"      TEXT,
  "isbnHardcover"      TEXT,
  "isbnEbook"          TEXT,
  "qrUrl"              TEXT,
  "qrLabel"            TEXT,
  "scene"              TEXT,
  "mood"               TEXT,
  "backgroundImageUrl" TEXT,
  "createdAt"          TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"          TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BookPressKit_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BookPressKit_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "BookPressKit_bookId_key" ON "BookPressKit"("bookId");

GRANT SELECT ON TABLE "BookPressKit" TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "BookPressKit" TO authenticated, postgres, service_role;

-- Keep anon read-only and RLS on, like every other public table.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE "BookPressKit" FROM anon;
ALTER TABLE "BookPressKit" ENABLE ROW LEVEL SECURITY;
