# 30-day Standard start for new authors — plan (Dec 2 2026)

Status: **built Dec 2 2026 as the Christmas Special (live on staging once pushed; prod on promotion). Step 0 fixed. Step 1 end-to-end test set up — see "E2E test script" at the end.**

First run: **Christmas Special** — 30 days of Standard for accounts created or opted in from prod launch to **Jan 6 2027** (11:59 pm Central). Config lives in `SystemConfig.standardStartDays / standardStartOfferEndsAt / standardStartName`, editable in Super Admin → Platform Settings → Standard Start. Existing Free authors can opt in once (banner in admin). Terms text to paste: `docs/TERMS_STANDARD_START_SECTION.md`.

Every new author gets the **Standard plan free for their first 30 days**, then moves to the **Free plan** automatically. No card is asked for, nothing is charged, and nothing they made is deleted. They can choose to pay for Standard at any time to keep it.

This is sometimes called a "reverse trial". In the product and in all wording we call it the **30-day Standard start**, never a "free trial". Nobody has to cancel anything, so it should not feel like a trial that turns into a bill.

## Goal

- New authors build their first site with the better themes and tools, so their first impression of AuthorLoft is the best one.
- At day 30 they lose things they have actually used. That is a stronger reason to pay than a locked feature they never tried.
- Be completely open about it. The author knows the end date from the first screen, sees it all month, and is told exactly what will change before it happens.

## Why now (live data, Dec 2 2026)

| | Free | Standard |
|---|---|---|
| Authors | 20 | 5 |
| Have any content | 9 | 5 |
| Have 2 or more books | 0 | 3 |

- 4 of the 5 Standard authors are on trials you granted by hand, and none of the 5 has a Stripe subscription. No author has paid for a plan yet.
- No Free author has more than 1 book, so lowering the Free book limit would change nothing today. The lever is the first experience, not the limits.

## What does NOT change ("not giving away the farm")

- It is **Standard, not Premium.** Flip books, AI Assistant, SEO Audit, ARCs, Pages, custom colours and the Premium page layouts (Cinematic, Spotlight) stay locked.
- It is **30 days, once per account.** No extensions unless you grant one by hand (the existing Super Admin trial tool).
- The **Free plan stays exactly as it is** after day 30.
- **Existing authors are not affected** unless you decide otherwise (see Decisions).

## What already exists (reused, not rebuilt)

The trials you grant by hand from Super Admin → Authors already do most of this:

- `Author.trialPlanId / trialStartsAt / trialEndsAt` — a trial switches `planId` to the trial plan.
- `cron/expire-trials` (daily): sends the 7-day warning email, then moves expired trials to Free, resets a theme that Free doesn't include to Modern Minimal, and sends a "trial ended" email.
- `TrialReminderBanner` at the top of every admin page.
- `plan-downgrade.ts` + `cron/plan-grace`: content over the Free limits is **unpublished after a further 30 days, never deleted**, and restored if they upgrade. A custom domain pauses and redirects to the free address.

## Step 0 — fix first: paying during a trial gets you downgraded (existing bug) — FIXED Dec 2 2026

**Found while planning.** When an author on a trial subscribes through Stripe, the webhook sets their plan but leaves the trial fields in place. On the trial's end date, `cron/expire-trials` then moves them to **Free even though they are paying.**

- This affects the 4 authors on trials today. The first trial ends **Dec 24 2026**.
- Fix: clear the trial fields when a subscription starts (`checkout.session.completed` and `customer.subscription.updated`). Also make the cron skip any author with an active `AuthorSubscription`, as a second safety net.
- Add a test that fails without the fix.
- Small, and worth shipping on its own before Dec 24, whatever is decided about the rest.

## Step 1 — prove the downgrade path end to end *(already pending since Sept 29)*

Every new author will go through the move to Free, so it has to work before launch. The grace-period test planned on Sept 29 has not been run yet:

- On a throwaway author: start a trial, add more than 5 books and a Standard theme, set `trialEndsAt` in the past, then run `expire-trials` and `plan-grace` (dry run first).
- Confirm: plan → Free, theme reset, emails sent, extra books unpublished only after the grace period, everything restored on upgrade.
- Staging and prod share one database, so touch only the test author.

## Step 2 — start the 30 days at signup

- New helper `startSignupStandardPeriod(authorId)`, called from both sign-up paths: email (`/api/auth/register`) and Google (`signIn` callback in `lib/auth.ts`). It sets `planId` and `trialPlanId` to Standard, `trialStartsAt` = now, and `trialEndsAt` = now + 30 days.
- New Super Admin settings in Platform Settings: **"New authors start on Standard for [30] days"** — on/off, plus the number of days. Off means sign-up works exactly as today. This lets you pause it at any time without a deploy.
  - Schema: `SystemConfig.signupStandardDays Int?` (null = off). Additive and nullable, so it is applied to Supabase before the code, as usual.
- **Once per account:** an author who has ever had a sign-up period is never given another. Someone could sign up again with a new email; with this many accounts that is acceptable, and we can watch for it.
- The **email welcome message** and the **sign-up notification to you** both say the account started on the 30-day Standard period and give the end date.
- PostHog: `standard_start_began`, `standard_start_ended`, and `standard_start_converted` (paid before or within 14 days after the end).

## Step 3 — be open about it everywhere

The author should never be surprised. Draft wording below; it is for you to adjust.

**Sign-up page** (register), in a box directly above the Terms tick box and both sign-up buttons:

> **Your first 30 days are on Standard — free.**
> You get Standard features (all 23 themes, direct sales of every format, custom domain and more) until **[date]**. Then your account moves to the Free plan automatically. No card needed, nothing to cancel, and nothing you make is deleted. You can keep Standard at any time for $9.99/month.

**Terms tick box** (same box, wording extended):

> I have read and agree to the Terms of Service and Privacy Policy, including that my account starts on the Standard plan for 30 days and then moves to the Free plan. By creating an account I confirm I am at least 18 years of age.

**Setup window**, first screen, one line under the heading:

> You're on Standard until **[date]**, free. Then the Free plan — nothing is deleted.

**Admin banner** (the existing trial banner, reworded and made calmer; no red "Upgrade Now" pressure):

> **Standard plan — free until [date] ([n] days left).** After that you move to the Free plan. [See what changes] [Keep Standard]

**"What changes on [date]"** — a new panel on Settings → Billing, linked from the banner. It is personal and built from their real account, using the same checks as the downgrade code:

> On **[date]** your account moves to the Free plan. For your site, that means:
> - Your theme **Thriller Noir** changes to **Modern Minimal**.
> - **3 of your 8 books** will be unpublished on **[date + 30]** (not deleted) unless you upgrade or unpublish some yourself. Free includes 5.
> - Print and audiobook sales stop; eBook sales continue.
> - Your custom domain **www.example.com** pauses and visitors go to **you.authorloft.com**.
>
> Nothing else changes. Everything you made stays in your account.
> [Keep Standard — $9.99/month] [Stay on Free]

The same list goes into the 7-day warning email and the "ended" email, so the email says exactly what will happen to **their** site, not a generic notice.

**Emails:**

- Day 0: the welcome email mentions the 30 days and the end date.
- Day 23: the existing 7-day warning, rewritten to include the personal "what changes" list.
- Day 30: the existing "ended" email, rewritten: "You're now on the Free plan. Here's what changed… Your content is safe. Upgrade any time to switch it all back."

**Marketing pages:**

- Pricing page and `/features`: "Every new account starts with 30 days of Standard, free. Then the Free plan, free forever. No credit card." This replaces "Start free forever… No credit card required." Check the savings calculator's "Start free" button text.
- FAQ and Help Centre: one entry, "What happens after my first 30 days?"

## Step 4 — Terms of Service and FAQ

The live Terms don't mention trials at all today (checked: the Terms saved Oct 21 2026 contain no "trial"). You paste the live Terms yourself in Super Admin → Legal, and the code default in `src/lib/legal-defaults.ts` should match.

**Proposed new section** (after "Subscriptions and Billing", before "Cancellation, Downgrades and Plan Limits"):

> **Introductory Standard Period**
>
> New accounts may start on the Standard plan at no charge for an introductory period, currently 30 days. The length of the period and its end date are shown when you sign up and in your account. We do not ask for payment details during the introductory period and will not charge you when it ends.
>
> When the introductory period ends, your account moves to the Free plan automatically unless you have subscribed to a paid plan. The move to the Free plan works the same way as a cancellation, as described in "Cancellation, Downgrades and Plan Limits": your content is not deleted, features not included in the Free plan are paused, and content beyond the Free plan's limits is unpublished after a 30-day notice period and restored if you upgrade.
>
> The introductory period is offered once per account. We may change or end the introductory offer for new accounts at any time; this does not shorten a period that has already started.

**Also:**

- The "30-Day Money-Back Guarantee" says it applies to the **first paid subscription payment**. That still works, because the Standard start is not a payment. Worth one line confirming that the 30 days of the guarantee start from the first payment, not from sign-up.
- Privacy Policy: no change needed. No new data is collected.
- Saving the new Terms shows every author the "I understand" banner. That is the right way to tell existing authors.
- **Legal check:** a lawyer's review of the new section is worth it. The wording above follows the style of your Sept 29 pass, but it is not legal advice.

## Step 5 — after launch

- Watch the PostHog numbers for 2–3 months: how many authors keep using AuthorLoft after day 30, and how many pay.
- A month later, decide on palette preview for Free authors (see backlog). With the Standard start, every new author has already used the palettes for 30 days, so it may not be needed.

## Decisions for you

1. **30 days** — confirmed by you.
2. **Existing Free authors (20):** leave them as they are (recommended), or offer each one a one-time 30-day Standard period by email, with the same openness?
3. **The 4 hand-granted trials:** leave them on their current end dates (recommended).
4. **Terms wording:** your edits, and whether to have a lawyer review it.

## Suggested order

1. Step 0 (bug fix) — ship now, before Dec 24.
2. Step 1 (end-to-end downgrade test).
3. Steps 2, 3 and 4 together in one release: the Standard start, all the wording, and the Terms. They must go live at the same time, so nobody is put on Standard without being told.

## Decision: the normal sign-up process (Andy, Dec 2 2026)

**The 30-day Standard start is now how every account starts: 30 days of Standard, then Free unless they pay.** It is always on (`standardStartOfferEndsAt` null). Holiday promotions are a name layered on top with their own end date (`standardStartName` + `standardStartNameEndsAt`): "Christmas Special" until Jan 6 2027, after which the plain "30-day Standard start" name and navy/gold styling return by themselves (`offerDisplayName` in `lib/standard-start.ts`). For the next holiday, set a name and date in Super Admin → Platform Settings → 30-day Standard start. Only the Christmas red/gold look exists; other seasonal colours would be a small code change. Terms reworded for a permanent process (`docs/TERMS_STANDARD_START_SECTION.md`; Andy re-pastes on prod). Reminder: scheduled task `christmas-special-january-review`, Jan 4 2027.

## What was built (Dec 2 2026)

- `src/lib/standard-start.ts` (offer rules, once-only eligibility, Central-time dates) and `standard-start-server.ts` (`startStandardPeriod`, guarded `updateMany` so it can't start twice).
- Starts on email sign-up (`api/auth/register`), on Google sign-up when the Terms box was ticked (`lib/auth.ts`), and by opt-in (`api/admin/standard-start`, not while impersonating).
- Openness: register page box + Terms tick-box wording; pricing page notice; admin banner on every page with the end date, "See what changes" and "Keep Standard"; opt-in banner for eligible Free authors with a confirm that states the end date; setup window line; `/admin/plan-change` personal list (`lib/move-to-free.ts`); 7-day warning and "now on Free" emails carry the same personal list.
- Expiry: `lib/trial-expiry.ts` (shared by the cron and Super Admin's **Run plan checks now** button on the author edit page). Promo trials are told apart from hand-granted trials by `trialStartsAt == standardStartUsedAt`.
- PostHog: `standard_start_began` (source signup/opt_in), `standard_start_ended`, `standard_start_converted`.
- Tests: `standard-start.test.ts` (19; the once-only guard, the Free-only rule and the impersonation block each fail when removed).

## E2E test script (staging, after push) — PASSED Dec 2 2026

Result: warning sent (1) → moved to Free, theme Cinematic → Modern Minimal, "now on Free" + grace "started" emails → after the grace date 3 books unpublished (`hiddenByPlanAt`), 8 still exist → plan set to Standard → 3 restored. Note: a plan change made in Super Admin restores at the next plan-grace cron (or with **Run plan checks now**); a Stripe upgrade restores immediately.

Test author: **E2E Standard Start Test** (`e2e-std-start-author`, slug `e2e-standard-start-test`, email `delivered+al-e2e@resend.dev`). 8 published books, Cinematic theme, in a Christmas Special period ending ~Dec 22. Staging and prod share the DB: only this author is touched. Claude changes the dates by SQL between steps; Andy clicks **Run plan checks now** on Super Admin → Authors → this author.

1. Impersonate → banner shows "Christmas Special: Standard is free until …"; **See what changes** lists the theme change, 3 books unpublished on a date (not deleted), and the locked Standard tools.
2. Claude sets `trialEndsAt` to now + 7.5 days → click → result `warned 1`; the email shows in Resend logs.
3. Claude sets `trialEndsAt` in the past → click → `expired 1`: plan Free, theme Modern Minimal, "now on Free" email, 30-day grace notice on the dashboard.
4. Claude backdates `planGraceEndsAt` → click → 3 books unpublished (`hiddenByPlanAt`), none deleted.
5. Assign Standard in Super Admin → the 3 books come back.
6. Check `staging.authorloft.com/register` and `/pricing` show the Christmas Special box.
7. Claude deletes the test author and its books (after Andy confirms).

