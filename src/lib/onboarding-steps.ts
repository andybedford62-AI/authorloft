// Order and analytics names for the first-run setup window
// (components/admin/onboarding-guided-modal.tsx).
//
// Content comes first and "About you" is optional — before Dec 2026 a
// 30-character bio was required before the first book, and most stalled
// authors stopped right there (docs/ONBOARDING_SIMPLIFICATION_PLAN.md).

export type CreatorType = "book" | "course" | "music";
export type OnboardingPhase = "type" | "book" | "course" | "music" | "about" | "celebration";

export function contentPhase(type: CreatorType | null): "book" | "course" | "music" {
  return type === "course" ? "course" : type === "music" ? "music" : "book";
}

/** Every phase in order for a creator type. */
export function onboardingPhaseOrder(type: CreatorType | null): OnboardingPhase[] {
  return ["type", contentPhase(type), "about", "celebration"];
}

/** The numbered steps ("Step 1 of 2"): everything between the type picker and the celebration. */
export function onboardingProgressSteps(type: CreatorType | null): OnboardingPhase[] {
  return onboardingPhaseOrder(type).filter((p) => p !== "type" && p !== "celebration");
}

// ── PostHog events (sent server-side by /api/admin/onboarding-event) ─────────

export const ONBOARDING_EVENTS = [
  "onboarding_step_viewed",
  "onboarding_step_completed",
  "onboarding_step_skipped",
  "onboarding_closed",
] as const;
export type OnboardingEvent = (typeof ONBOARDING_EVENTS)[number];

const PHASES: readonly OnboardingPhase[] = ["type", "book", "course", "music", "about", "celebration"];

export function isOnboardingEvent(v: unknown): v is OnboardingEvent {
  return typeof v === "string" && (ONBOARDING_EVENTS as readonly string[]).includes(v);
}
export function isOnboardingPhase(v: unknown): v is OnboardingPhase {
  return typeof v === "string" && (PHASES as readonly string[]).includes(v);
}
