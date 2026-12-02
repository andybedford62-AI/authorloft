-- Standard start: the holiday label (e.g. "Christmas Special") gets its own end date;
-- after it, authors see the plain "30-day Standard start" again. The offer itself keeps running.
ALTER TABLE "SystemConfig" ADD COLUMN IF NOT EXISTS "standardStartNameEndsAt" TIMESTAMP(3);
