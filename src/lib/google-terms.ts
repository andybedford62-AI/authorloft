// Terms acceptance for Google sign-up.
//
// Email sign-ups tick the Terms box on the register form. Google sign-ups used
// to skip it and land on a separate /accept-terms page first — every account
// that never accepted the Terms (3 of 24, Dec 2026) signed up with Google.
//
// Now the register page asks for the tick before "Sign up with Google" and
// leaves a short-lived cookie; the NextAuth signIn callback reads it and
// records termsAcceptedAt on the account. /accept-terms stays as the fallback
// for anyone without the cookie (e.g. Google from the login page).

export const GOOGLE_TERMS_COOKIE = "al_terms_ok";
const MAX_AGE_SECONDS = 15 * 60;

/** Browser only: called when the author ticks the box and clicks the Google button. */
export function rememberGoogleTermsAccepted() {
  document.cookie = `${GOOGLE_TERMS_COOKIE}=1; Max-Age=${MAX_AGE_SECONDS}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
}
