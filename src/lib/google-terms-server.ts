import { cookies } from "next/headers";
import { GOOGLE_TERMS_COOKIE } from "./google-terms";

/** True when the Google sign-in request carries the Terms cookie set on the
 *  register page (see google-terms.ts). */
export async function googleTermsAcceptedFromCookie(): Promise<boolean> {
  try {
    return (await cookies()).get(GOOGLE_TERMS_COOKIE)?.value === "1";
  } catch {
    return false; // not in a request context
  }
}
