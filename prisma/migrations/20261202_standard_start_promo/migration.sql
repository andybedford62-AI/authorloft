-- "Standard start" promotion (Christmas Special, Dec 2026): settings + once-per-account marker.
ALTER TABLE "SystemConfig" ADD COLUMN IF NOT EXISTS "standardStartDays" INTEGER;
ALTER TABLE "SystemConfig" ADD COLUMN IF NOT EXISTS "standardStartOfferEndsAt" TIMESTAMP(3);
ALTER TABLE "SystemConfig" ADD COLUMN IF NOT EXISTS "standardStartName" TEXT;
ALTER TABLE "Author" ADD COLUMN IF NOT EXISTS "standardStartUsedAt" TIMESTAMP(3);
