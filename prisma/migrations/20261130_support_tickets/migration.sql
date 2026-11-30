-- Author -> AuthorLoft support tickets (issues / enhancement requests). Additive.
CREATE TYPE "SupportTicketType" AS ENUM ('ISSUE', 'ENHANCEMENT', 'QUESTION');
CREATE TYPE "SupportTicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'WONT_DO');

CREATE TABLE "SupportTicket" (
  "id"         TEXT NOT NULL,
  "authorId"   TEXT NOT NULL,
  "type"       "SupportTicketType" NOT NULL DEFAULT 'ISSUE',
  "status"     "SupportTicketStatus" NOT NULL DEFAULT 'OPEN',
  "subject"    TEXT NOT NULL,
  "message"    TEXT NOT NULL,
  "reply"      TEXT,
  "repliedAt"  TIMESTAMP(3),
  "adminNotes" TEXT,
  "resolvedAt" TIMESTAMP(3),
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"  TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SupportTicket_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Author"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "SupportTicket_status_createdAt_idx" ON "SupportTicket"("status", "createdAt");
CREATE INDEX "SupportTicket_authorId_createdAt_idx" ON "SupportTicket"("authorId", "createdAt");

GRANT SELECT ON TABLE "SupportTicket" TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "SupportTicket" TO authenticated, postgres, service_role;

-- Supabase default privileges give anon full DML; keep anon read-only (Oct 20 convention) and RLS on like every other public table.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE "SupportTicket" FROM anon;
ALTER TABLE "SupportTicket" ENABLE ROW LEVEL SECURITY;
