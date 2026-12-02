-- What's new announcements (Super Admin -> author admin banner). Additive.

-- CreateTable
CREATE TABLE "Announcement" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "ctaLabel" TEXT,
    "ctaUrl" TEXT,
    "tiers" "PlanTier"[],
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnnouncementDismissal" (
    "id" TEXT NOT NULL,
    "announcementId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "dismissedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnnouncementDismissal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AnnouncementDismissal_authorId_idx" ON "AnnouncementDismissal"("authorId");

-- CreateIndex
CREATE UNIQUE INDEX "AnnouncementDismissal_announcementId_authorId_key" ON "AnnouncementDismissal"("announcementId", "authorId");

-- AddForeignKey
ALTER TABLE "AnnouncementDismissal" ADD CONSTRAINT "AnnouncementDismissal_announcementId_fkey" FOREIGN KEY ("announcementId") REFERENCES "Announcement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnnouncementDismissal" ADD CONSTRAINT "AnnouncementDismissal_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Author"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- anon is SELECT-only: Supabase default privileges grant it everything on new tables.
REVOKE ALL ON TABLE "Announcement" FROM anon;
REVOKE ALL ON TABLE "AnnouncementDismissal" FROM anon;
GRANT SELECT ON TABLE "Announcement" TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "Announcement" TO authenticated, postgres, service_role;
GRANT SELECT ON TABLE "AnnouncementDismissal" TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "AnnouncementDismissal" TO authenticated, postgres, service_role;
