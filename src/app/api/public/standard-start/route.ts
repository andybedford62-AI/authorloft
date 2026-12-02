import { NextResponse } from "next/server";
import { getStandardStartOffer } from "@/lib/standard-start-server";
import { formatOfferDate } from "@/lib/standard-start";

// Public: the live Standard-start offer (e.g. Christmas Special) for the promo
// bar on marketing pages. Read in the browser so static pages never bake in an
// offer that has ended. Edge-cached for 5 minutes.
export async function GET() {
  const offer = await getStandardStartOffer().catch(() => null);
  return NextResponse.json(
    offer
      ? { name: offer.name, days: offer.days, offerEndsLabel: offer.offerEndsAt ? formatOfferDate(offer.offerEndsAt) : null }
      : null,
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
  );
}
