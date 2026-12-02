import { NextRequest, NextResponse } from "next/server";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";
import { capturePostHog } from "@/lib/posthog";
import { isOnboardingEvent, isOnboardingPhase } from "@/lib/onboarding-steps";

// Records which setup-window screen an author saw, finished, skipped or closed,
// so we can see where new authors stop. Only the fixed event and step names in
// lib/onboarding-steps.ts are accepted — nothing the author typed is sent.
export async function POST(req: NextRequest) {
  const authorId = await getAdminAuthorIdForApi();
  if (!authorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!isOnboardingEvent(body?.event) || !isOnboardingPhase(body?.step)) {
    return NextResponse.json({ error: "Unknown event or step" }, { status: 400 });
  }
  const creatorType = ["book", "course", "music"].includes(body?.creatorType) ? body.creatorType : null;

  capturePostHog(authorId, body.event, { step: body.step, creator_type: creatorType });
  return NextResponse.json({ ok: true });
}
