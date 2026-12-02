import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { activeOffer, periodEndsAt } from "@/lib/standard-start";

// Public: what the register page needs before sign-up — beta mode, and the
// Standard-start offer (e.g. Christmas Special) so the page can state it and
// its end date plainly.
export async function GET() {
  const config = await prisma.systemConfig.upsert({
    where:  { id: "main" },
    create: { id: "main" },
    update: {},
    select: {
      betaMode: true, betaMessage: true,
      standardStartDays: true, standardStartOfferEndsAt: true, standardStartName: true, standardStartNameEndsAt: true,
    },
  });

  const now = new Date();
  const offer = activeOffer(config, now);

  return NextResponse.json({
    betaMode:    config.betaMode,
    betaMessage: config.betaMessage,
    standardStart: offer
      ? {
          name:        offer.name,
          days:        offer.days,
          offerEndsAt: offer.offerEndsAt?.toISOString() ?? null,
          // If they sign up now. Recomputed on submit server-side.
          periodEndsAt: periodEndsAt(now, offer.days).toISOString(),
        }
      : null,
  });
}
