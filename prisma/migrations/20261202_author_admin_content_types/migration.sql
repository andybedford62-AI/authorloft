-- Admin menu: content types the author ticked in Settings → What do you create?
-- Empty = use Author.creatorType. Existing table, so no new GRANTs.
ALTER TABLE "Author" ADD COLUMN IF NOT EXISTS "adminContentTypes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
