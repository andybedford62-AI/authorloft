import { NextRequest, NextResponse } from "next/server";
import { runTrialExpiry } from "@/lib/trial-expiry";

/**
 * GET /api/cron/expire-trials
 * Called daily by Vercel Cron (see vercel.json). Logic: src/lib/trial-expiry.ts
 *  1. 7-day warning email (with the author's personal "what changes" list).
 *  2. Expired trials move to Free (paying authors go back to their paid plan).
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runTrialExpiry();
  console.log(`[cron/expire-trials] warned=${result.warned} expired=${result.expired} clearedPaying=${result.clearedPaying}`);
  return NextResponse.json({ ok: true, ...result });
}
