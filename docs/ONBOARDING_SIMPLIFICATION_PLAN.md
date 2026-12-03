# Simpler onboarding plan (Dec 2 2026)

Status: **1, 2, 3 and 6 in prod Dec 2 2026; 4, 5 and 7 in prod Dec 3 2026; 8 open (Andy sends the email).** Andy asked for an easier way for new authors to get up and running, because many get stuck or need help.

## What the data shows (live DB, Dec 2 2026, 24 non-admin accounts)

| Step | Authors |
|---|---|
| Signed up and verified email | 24 |
| Accepted the Terms | 21 |
| Added a book, course or music list | 13 (all 13 published) |
| Wrote a bio | 15 |
| Added a photo or logo | 18 |

- **The last 60 days are worse:** 4 of 13 new signups added anything (31%). Before that, 9 of 11 did.
- **Authors who succeed do it in one sitting:** median time from signup to first content is about 8 minutes. People either get through the setup wizard straight away or stall.
- **Where the 11 stalled authors stopped:**
  - 3 never accepted the Terms. All 3 signed up with Google, so they landed on the separate "One last step" Terms page and never reached the admin.
  - 8 reached the admin. 7 of them have no bio, and none has content.
  - 2 are music signups (September) with a bio and photo but no music list.
- There is no analytics on the wizard steps, so we can't see exactly which screen people close.

## Why people get stuck (from the code)

1. **A writing task stands between them and their book.** The setup wizard (`onboarding-guided-modal.tsx`) asks "What will you create?", then **"Tell your audience about yourself"**, which needs at least 30 characters of bio before "Next" works. The book comes after. The 7 authors who reached the admin with no bio and no book match this.
2. **The bio is lost if they stop at the book step.** On the book path, the bio is only saved when the book is created. Closing the wizard on the book screen throws the bio away.
3. **Google signups get a separate Terms page.** Email signups tick the Terms box on the register form; Google signups skip it and get `/accept-terms` before anything else. All 3 accounts that never accepted the Terms signed up with Google.
4. **Music leaves the wizard.** After the bio, music authors are sent to the full `/admin/music/new` form instead of a short wizard step.
5. **Three checklists say different things.** The wizard's fallback card, the dashboard's "Next steps" checklist and the 13-item Getting Started page each list different steps.
6. **Day-14 clean-up.** `cron/onboarding-cleanup` is meant to delete verified authors with no books after 14 days (it checks books only, not courses or music). 4 such accounts older than 14 days are still there, so the delete step is not running as described (reminders on days 3 and 7 are being sent). This needs a decision, not a quick fix: deleting stalled authors conflicts with the "90 Day Follow Up" email you send them.

## Plan (highest impact first)

### 1. Book first, "about you" later and optional *(small–medium)*

New wizard order: **What will you create? → Add your first book (or course, or music) → About you (optional) → Your site is live.**

- First content step: **title only is required**; cover and description optional, as now.
- "About you": no 30-character minimum; a **Skip for now** button. Photo, tagline and contact email stay optional.
- **Save each step as it is completed**, so closing the wizard never loses anything.
- The celebration screen comes straight after the first content, so the author sees their live site within a minute or two.

### 2. Terms on the Google button, no separate page *(small; legal check)*

**Built:** the register page's existing Terms box (same wording as before) now sits above both "Sign up with Google" and the email form. The Google button is disabled until it is ticked; ticking sets a 15-minute `al_terms_ok` cookie that the NextAuth signIn callback reads to record `termsAcceptedAt` (`src/lib/google-terms.ts`, `google-terms-server.ts`). The login page is unchanged: a brand-new account made from the login page's Google button still sees `/accept-terms` once.

- On the login and register pages, put a Terms checkbox above "Continue with Google"; the button is enabled once it is ticked (same wording as the email form).
- Record `termsAcceptedAt` when the Google account is created.
- Keep `/accept-terms` only for accounts that somehow have no acceptance on file (existing ones, and the 3 stuck accounts).
- Check the wording against the Sept 29 legal pass before building (explicit checkbox, not "by continuing you agree").

### 3. Music inside the wizard *(small)*

A short music step like the course step: list title (required) and one track link (optional). Creates the music list and goes to the celebration screen, instead of leaving for the full form.

### 4. One setup checklist *(small; combine with G)*

**Built Dec 3:** `src/lib/setup-status.ts` (`setupEssentials`, `isAuthorSetUp`) is the one rule. The dashboard's "Finish setting up" card (`onboarding-controller.tsx`) lists only the missing essentials and stays until all five are done (not dismissible; "Resume setup" only before the first content). Getting Started has an "Essentials" section at the top; its "Add your first …" link follows the menu's content types. Getting Started leaves the menu once set up (plan G). PostHog `onboardingComplete` now uses the same rule.

- One rule for "set up" (the five essentials in section G of `ADMIN_MENU_SIMPLIFICATION_PLAN.md`: email verified, bio, photo or logo, contact email, one content item).
- The dashboard shows one card with only the essentials still missing, each with a "Do it" link; optional items stay on the Getting Started page.
- Replaces the wizard's fallback card and the dashboard's separate required list. The "Next steps" card for book details, Stripe and files stays as is.

### 5. "Need a hand?" in the wizard *(small)*

**Built Dec 3:** "Need a hand? Ask us" on every setup-window screen opens `/admin/help?tab=contact&topic=setup` in a new tab; the support form starts as type Question, subject "Help getting set up". Only that fixed preset can be chosen by URL.

- A link on every wizard screen: **Need a hand? Ask us** → opens a support ticket form with "Help getting set up" filled in (Support Tickets already exist).
- Turns the help you already give by email into one click from where they are stuck.

### 6. See where people stop *(small)*

**Built:** `POST /api/admin/onboarding-event` sends `onboarding_step_viewed` / `_completed` / `_skipped` / `onboarding_closed` with `step` and `creator_type` to PostHog server-side. Steps: `type`, `book`, `course`, `music`, `about`, `celebration`.

- PostHog events for each wizard screen shown, completed, skipped and closed (PostHog is already live).
- After two to four weeks of signups, we can see which screen loses people instead of guessing.

### 7. Decide the day-14 clean-up *(decision, then small)*

**Decided Dec 3: stop deleting.** The delete pass had never worked: every night since September it failed on `ImpersonationLog_targetAuthorId_fkey` (4 stalled accounts had been opened by a super admin, and one blocked account stopped the whole `deleteMany`). Removed from `cron/onboarding-cleanup`; the day-3 and day-7 reminders stay; the day-7 email now says the account stays open (reply to close it). Super Admin ghost-account text updated.

Options:
- **Keep deleting** (fix the job, and count courses and music, not just books), or
- **Stop deleting** and rely on the day-3 and day-7 reminders and your follow-up email (recommended, given only 24 accounts and that you follow up personally).

### 8. Contact the 11 stalled authors *(no code)*

Once 1–3 are live, use Mass Email or individual emails to tell them setup is now shorter, with a link to log in. The 3 stuck on the Terms page will still see it once, then go straight into the new wizard.

## Not in this plan (ideas to check later)

- Fill a book from its ISBN or Amazon link (needs a book-data source checked for terms and accuracy first).
- A short video on the first screen.

## Suggested order

1 + 2 + 3 together (the wizard and the Google Terms box), with 6 (events) in the same change so we can measure the result. Then 4 + G, then 5. Decide 7 at any time.
