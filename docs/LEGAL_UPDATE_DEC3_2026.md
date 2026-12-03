# Legal text update — Dec 3 2026

> **DONE — pasted by Andy Dec 3, 2026 and confirmed in the live DB. Kept for history only; nothing here is pending.**

Paste into **Super Admin → Legal** on prod (www.authorloft.com). Each change is an
insert or a one-line edit to the live text; nothing else changes. The same text is
already in the code default (`src/lib/legal-defaults.ts`), and the `/gdpr` and
`/us-privacy` pages are updated in code (they go live with the next release).

Paragraphs are separated by one blank line. Copy the text between the lines exactly.

## Privacy Policy (3 changes)

**1. Add the music paragraph.** Under "Cookies, Analytics, and Similar Technologies",
find the paragraph that starts "Cookieless analytics." Add this paragraph directly
after it:

---

Music play counts and reactions. When you play or open a track on a musician's page, we record the play so the musician can see how often their music is played. We store only a one-way hash of your IP address and browser combined with a value that changes every day, so repeat plays on the same day can be told apart but you cannot be recognized from one day to the next. No cookie is used for this. If you like or dislike a track, your browser keeps a random identifier and your choice in local storage so you can change or remove it later; we store only a one-way hash of that identifier. Plays made while signed in as the musician are not counted.

---

**2. Add the spam-protection paragraph.** In the same section, find the paragraph
that starts "Error monitoring." Add this paragraph directly after it:

---

Spam protection. The sign-up and contact forms on authorloft.com and its subdomains use Cloudflare Turnstile to check that a person, not an automated program, is sending the form. To make this check, Turnstile collects technical information from your browser and device, such as your IP address and browser characteristics, and sends it to Cloudflare. Contact forms on an author's own custom domain do not use Turnstile.

---

**3. Add Cloudflare to the providers list.** Under "How We Share Your Information",
replace the whole line that starts "- **Service providers**" with:

---

- **Service providers** that help us run the Service, under contracts that require them to protect it: Stripe (payments), Supabase (database hosting), Vercel (hosting and cookieless analytics), Resend (email delivery), PostHog (analytics, only with your consent), Sentry (error monitoring), Cloudflare (spam protection on sign-up and contact forms), and Google (AI features and the Google tag).

---

## Terms of Service (2 changes)

**1. Fix the heading.** Find the line that reads only

    Introductory Standard Period

and change it to (bold markers, so it shows as a heading like the others):

    **Introductory Standard Period**

**2. Add the storage paragraph.** Under "Cancellation, Downgrades and Plan Limits",
find the paragraph that starts "Each plan limits how much content you can have
published" (it ends "and we show a notice in your dashboard."). Add this paragraph
directly after it:

---

Each plan also includes a storage allowance for the files you upload, such as covers, images, book files, and audio. The allowance is shown on our Pricing and Plans page. If an upload would take you over your allowance, the upload is refused. Files already stored are never deleted because of the allowance: if you move to a plan with a smaller allowance, your files are kept, but new uploads are refused until you delete files you no longer need or upgrade.

---

Saving each page sets a new "Last updated" date and shows visitors the
"I understand" banner.
