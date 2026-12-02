import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/db";
import { getStandardStartOffer } from "@/lib/standard-start-server";
import { formatOfferDate } from "@/lib/standard-start";
import { PricingSection } from "@/components/marketing/pricing-section";
import { MarketingPageHeader } from "@/components/marketing/marketing-page-header";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import type { Metadata } from "next";
import { getOgImage } from "@/lib/seo-config";
import { getFoundingOfferCopy } from "@/lib/founding-offer";
import { basicsSnapshot } from "@/lib/savings-calculator-data";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const ogImage = await getOgImage("pricing");
  return {
    title: "Pricing: Free for Authors & Creators",
    description:
      "Start free forever. Upgrade to Standard ($9.99/mo) for direct sales and custom domains, or Premium ($39.99/mo) for full analytics. No credit card required.",
    alternates: { canonical: "/pricing" },
    openGraph: {
      type:        "website",
      title:       "AuthorLoft Pricing — Free Platform for Authors, Musicians & Course Creators",
      description: "Start free forever. Upgrade to Standard ($9.99/mo) for direct sales and custom domains, or Premium ($39.99/mo) for full analytics. No credit card required.",
      images:      [{ url: ogImage, width: 1200, height: 630, alt: "AuthorLoft pricing plans" }],
    },
    twitter: {
      card:        "summary_large_image",
      title:       "AuthorLoft Pricing — Free Platform for Authors, Musicians & Course Creators",
      description: "Start free forever. Upgrade to Standard ($9.99/mo) for direct sales and custom domains, or Premium ($39.99/mo) for full analytics. No credit card required.",
      images:      [ogImage],
    },
  };
}

async function getActivePlans() {
  return prisma.plan.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      tier: true,
      description: true,
      featuresJson: true,
      monthlyPriceCents: true,
      annualPriceCents: true,
      featuredLabel: true,
      badgeColor: true,
      maxBooks: true,
      maxPosts: true,
      maxStorageMb: true,
      coursesEnabled: true,
      maxCourses: true,
      musicEnabled: true,
      maxMusicLists: true,
      maxTracksPerList: true,
      customDomain: true,
      salesEnabled: true,
      newsletter: true,
      analyticsEnabled: true,
      flipBooksLimit: true,
      mediaKitEnabled: true,
      isDefault: true,
    },
    orderBy: { sortOrder: "asc" },
  });
}

function planByTier<T extends { tier: string }>(plans: T[], tier: string) {
  return plans.find((p) => p.tier === tier);
}

function formatLimit(value: number | null | undefined, fallback: number): string {
  if (value === null || value === undefined) return "Unlimited";
  return `Up to ${value || fallback}`;
}

type CellType = "yes" | "no" | "limited" | "text";

function cellCls(type: CellType) {
  if (type === "yes") return "text-green-500 font-semibold";
  if (type === "no") return "text-red-400 font-semibold";
  if (type === "limited") return "text-amber-400 font-medium";
  return "text-vault-mute";
}

type CompCell = { val: string; type: CellType };

const COMPETITOR_ROWS: Array<{
  label: string;
  authorloft: CompCell;
  tertulia: CompCell;
  quilltips: CompCell;
  storyorigin: CompCell;
  bookfunnel: CompCell;
}> = [
  { label: "Author Platform & Site",   authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✓", type: "yes" },       quilltips: { val: "✓", type: "yes" },        storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✗", type: "no" }       },
  { label: "Unlimited Books & Series", authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✓", type: "yes" },       quilltips: { val: "✓", type: "yes" },        storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "Limited", type: "limited" } },
  { label: "News Posts",              authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✓", type: "yes" },       quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✗", type: "no" }       },
  { label: "Events",                  authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✓", type: "yes" },       quilltips: { val: "✓", type: "yes" },        storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✗", type: "no" }       },
  { label: "Reviews & Ratings",       authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✓", type: "yes" },       quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✗", type: "no" }       },
  { label: "Mailing List Builder",    authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✓", type: "yes" },       quilltips: { val: "Limited", type: "limited" }, storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✓", type: "yes" }      },
  { label: "Custom Pages",            authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✓", type: "yes" },       quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✗", type: "no" }       },
  { label: "Analytics",               authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✓", type: "yes" },       quilltips: { val: "✓", type: "yes" },        storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✓", type: "yes" }      },
  { label: "Custom Domain",           authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✓", type: "yes" },       quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✗", type: "no" }       },
  { label: "eBook Sales",             authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✗", type: "no" },        quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✓", type: "yes" }      },
  { label: "Audiobook Sales",         authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✗", type: "no" },        quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✗", type: "no" },   bookfunnel: { val: "Limited", type: "limited" } },
  { label: "Print Book Sales",        authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✗", type: "no" },        quilltips: { val: "Limited", type: "limited" }, storyorigin: { val: "✗", type: "no" },   bookfunnel: { val: "Limited", type: "limited" } },
  { label: "Email Campaigns",         authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✗", type: "no" },        quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✗", type: "no" }       },
  { label: "Reader Magnets",          authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✗", type: "no" },        quilltips: { val: "Limited", type: "limited" }, storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✓", type: "yes" }      },
  { label: "3rd-Party Integrations",  authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✗", type: "no" },        quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✓", type: "yes" },  bookfunnel: { val: "✓", type: "yes" }      },
  { label: "Book Bundles",            authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✗", type: "no" },        quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✗", type: "no" },   bookfunnel: { val: "✗", type: "no" }       },
  { label: "Author Courses",          authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✗", type: "no" },        quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✗", type: "no" },   bookfunnel: { val: "✗", type: "no" }       },
  { label: "Music Lists",             authorloft: { val: "✓", type: "yes" },      tertulia: { val: "✗", type: "no" },        quilltips: { val: "✗", type: "no" },         storyorigin: { val: "✗", type: "no" },   bookfunnel: { val: "✗", type: "no" }       },
];

// Feature comparison table rows. "Books" / "News posts" / "Author Courses" /
// "Music Lists" are computed live from each plan's quantity limits (see
// buildComparisonRows) — everything else here is curated marketing copy, not
// a raw feature-flag mirror.
function buildComparisonRows(plans: Awaited<ReturnType<typeof getActivePlans>>) {
  const free = planByTier(plans, "FREE");
  const standard = planByTier(plans, "STANDARD");
  const premium = planByTier(plans, "PREMIUM");

  return [
    { label: "Books",              free: formatLimit(free?.maxBooks, 5), standard: formatLimit(standard?.maxBooks, 20), premium: formatLimit(premium?.maxBooks, 0) },
    { label: "News posts",         free: formatLimit(free?.maxPosts, 5), standard: formatLimit(standard?.maxPosts, 0),  premium: formatLimit(premium?.maxPosts, 0) },
    { label: "AuthorLoft subdomain",free: "✓",         standard: "✓",          premium: "✓"          },
    { label: "Custom domain",      free: "—",         standard: "✓",          premium: "✓"          },
    { label: "Newsletter capture", free: "✓",         standard: "✓",          premium: "✓"          },
    { label: "Newsletter campaigns",free: "✓",        standard: "✓",          premium: "✓"          },
    { label: "Direct digital sales",free: "✓ eBook",   standard: "✓",          premium: "✓"          },
    { label: "Shopping Cart",      free: "—",         standard: "✓",          premium: "✓"          },
    { label: "Discount Codes",     free: "✓",         standard: "✓",          premium: "✓"          },
    { label: "Book Bundles",       free: "—",         standard: "✓",          premium: "✓"          },
    { label: "Author Courses",     free: free?.coursesEnabled ? formatLimit(free?.maxCourses, 5) : "—", standard: standard?.coursesEnabled ? formatLimit(standard?.maxCourses, 25) : "—", premium: premium?.coursesEnabled ? formatLimit(premium?.maxCourses, 0) : "—" },
    { label: "Music Lists",        free: free?.musicEnabled ? formatLimit(free?.maxMusicLists, 5) : "—", standard: standard?.musicEnabled ? formatLimit(standard?.maxMusicLists, 20) : "—", premium: premium?.musicEnabled ? formatLimit(premium?.maxMusicLists, 0) : "—" },
    { label: "Flip book previews", free: "—",         standard: "✓",          premium: "✓"          },
    { label: "Sales analytics",    free: "—",         standard: "—",          premium: "✓"          },
    { label: "Support Link (Patreon, Ko-fi)", free: "✓", standard: "✓",       premium: "✓"          },
    { label: "Achievement Badges", free: "✓",         standard: "✓",          premium: "✓"          },
    { label: "Contact form",       free: "✓",         standard: "✓",          premium: "✓"          },
    { label: "Support Community",  free: "Community", standard: "Priority",   premium: "Priority"   },
  ];
}

const BASE = `https://www.${process.env.NEXT_PUBLIC_PLATFORM_DOMAIN ?? "authorloft.com"}`;

const breadcrumbLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${BASE}/` },
    { "@type": "ListItem", position: 2, name: "Pricing", item: `${BASE}/pricing` },
  ],
};

export default async function PricingPage() {
  const [plans, foundingOffer, standardStart] = await Promise.all([
    getActivePlans().catch(() => []),
    getFoundingOfferCopy().catch(() => null),
    getStandardStartOffer().catch(() => null),
  ]);
  const comparisonRows = buildComparisonRows(plans);

  return (
    <div className="min-h-screen bg-vault-bg">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      {/* Nav */}
      <MarketingNav activePage="pricing" />

      {/* Hero */}
      <MarketingPageHeader
        eyebrow="Plans & pricing"
        title={<>Simple, <span className="italic text-vault-gold">transparent</span> pricing</>}
        subtitle="Start free with no credit card. Upgrade when you're ready to grow — whether you write books, teach courses, or make music."
        backgroundImage="/pricing-header.png"
        backgroundImageAlt="A laptop on a wooden desk showing the AuthorLoft plans and prices, beside a calculator and a quill in an inkwell"
      />

      {/* Cost Savings Calculator callout — first thing under the hero */}
      <section className="px-4 pt-10 max-w-5xl mx-auto">
        <Link
          href="/pricing/calculator"
          className="group flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 rounded-2xl border border-vault-gold/60 bg-vault-surf-2 px-6 py-5 shadow-xl shadow-vault-bg/25 hover:border-vault-gold transition-colors"
        >
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-vault-gold mb-1">New · Cost Savings Calculator</p>
            <p className="text-base sm:text-lg font-bold text-vault-ink leading-snug">
              What would it cost to build and run your own website?
            </p>
            <p className="text-sm text-vault-mute mt-1">
              Compare doing it yourself with AuthorLoft, in dollars and hours. It takes about a minute.
            </p>
          </div>
          <span className="shrink-0 inline-block bg-vault-gold text-vault-bg font-semibold px-6 py-3 rounded-vault group-hover:bg-vault-gold-light transition-colors">
            Try the calculator →
          </span>
        </Link>
      </section>

      {/* Jump links: the page has four long sections, so let a visitor who wants one answer go straight to it (heycatch audit D2.3). */}
      <nav aria-label="On this page" className="px-4 pt-6 max-w-5xl mx-auto flex flex-wrap gap-2 text-sm">
        {([["#plans", "Plans"], ["#plan-details", "Compare plans"], ["#comparison", "vs. the competition"]] as const).map(([href, label]) => (
          <a key={href} href={href} className="inline-flex items-center min-h-11 px-4 rounded-full border border-vault-gold/40 text-vault-gold hover:bg-vault-gold/10 transition-colors">
            {label}
          </a>
        ))}
      </nav>

      {/* Pricing cards — live from DB */}
      <section id="plans" className="px-4 pt-6 pb-20 max-w-5xl mx-auto scroll-mt-24">
        {/* Standard-start promotion (e.g. Christmas Special). The page revalidates
            hourly, so this appears/disappears within an hour of the offer window. */}
        {standardStart && (
          <div className="max-w-2xl mx-auto mb-6 rounded-2xl border border-vault-gold/60 bg-vault-surf-2 px-6 py-5 shadow-xl shadow-vault-bg/25">
            <p className="text-[11px] font-bold uppercase tracking-widest text-vault-gold mb-1">🎁 {standardStart.name}</p>
            <p className="text-base sm:text-lg font-bold text-vault-ink leading-snug">
              New accounts start with {standardStart.days} days of Standard, free.
            </p>
            <p className="text-sm text-vault-mute mt-1">
              After {standardStart.days} days your account moves to the Free plan automatically. No card, nothing to cancel, nothing deleted.
              Keep Standard any time for $9.99/month.
              {standardStart.offerEndsAt && <> For accounts created by {formatOfferDate(standardStart.offerEndsAt)}.</>}
            </p>
          </div>
        )}
        {foundingOffer && (
          <div className="max-w-2xl mx-auto mb-10 flex items-center gap-5 rounded-2xl border border-vault-gold/60 bg-vault-surf-2 px-6 py-5 shadow-xl shadow-vault-bg/25">
            <div className="flex-shrink-0 flex flex-col items-center justify-center w-[72px] h-[72px] rounded-full bg-gradient-to-br from-vault-gold-light to-vault-gold text-vault-bg shadow-md">
              <span className="text-2xl font-extrabold leading-none">{foundingOffer.percentOff}%</span>
              <span className="text-[10px] font-bold uppercase tracking-wide">off</span>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-vault-gold mb-1">🎉 Founding Member Offer</p>
              <p className="text-base sm:text-lg font-bold text-vault-ink leading-snug">{foundingOffer.headline}</p>
              <p className="text-sm text-vault-mute mt-1">{foundingOffer.subtext}</p>
            </div>
          </div>
        )}
        {plans.length > 0 ? (
          <>
            <PricingSection plans={plans} fullPage />
            {(() => {
              const { monthlyCost, setupHours } = basicsSnapshot();
              return (
                <p className="mt-8 text-center text-sm text-vault-mute max-w-2xl mx-auto leading-relaxed">
                  Building the same basics yourself takes about <b className="text-vault-ink">{setupHours} hours</b> to set up and around{" "}
                  <b className="text-vault-ink">${monthlyCost} a month</b>. The Free plan includes them.{" "}
                  <Link href="/pricing/calculator" className="inline-flex items-center min-h-11 text-vault-gold font-semibold hover:text-vault-gold-light transition-colors">
                    See the numbers for your project →
                  </Link>
                </p>
              );
            })()}
          </>
        ) : (
          // Fallback if DB has no plans yet
          <div className="text-center py-20 text-vault-mute">
            <p>Pricing plans are being set up. Check back soon.</p>
          </div>
        )}
      </section>

      {/* See All Features CTA */}
      <section className="py-12 px-4 text-center">
        <div className="max-w-2xl mx-auto">
          <p className="text-vault-mute mb-4">Want to see the complete feature breakdown?</p>
          <Link
            href="/features"
            target="_blank"
            className="inline-block bg-transparent text-vault-gold font-semibold px-6 py-3 rounded-vault hover:bg-vault-gold/10 border border-vault-gold/50 transition-colors"
          >
            See All Features →
          </Link>
        </div>
      </section>

      {/* Feature comparison table */}
      <section id="plan-details" className="py-20 bg-vault-surf px-4 scroll-mt-24">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-widest text-vault-gold text-center mb-2">
            Plan details
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-vault-ink text-center mb-3">
            Quick feature comparison
          </h2>
          <p className="text-vault-mute text-sm text-center max-w-xl mx-auto mb-10">
            See what&apos;s included at every level — from free to premium.
          </p>
          <div className="bg-vault-surf rounded-2xl border border-vault-ink/20 overflow-x-auto shadow-lg">
            <table className="w-full text-sm min-w-[520px]">
              <thead>
                <tr className="border-b-2 border-vault-ink/20 bg-vault-surf-2">
                  <th className="text-left px-3 sm:px-6 py-4 font-medium text-vault-mute w-1/2">Feature</th>
                  <th className="text-center px-3 sm:px-6 py-4 font-semibold text-vault-ink">Free</th>
                  <th className="text-center px-3 sm:px-6 py-4 font-semibold text-vault-gold">Standard</th>
                  <th className="text-center px-3 sm:px-6 py-4 font-semibold text-vault-gold-light">Premium</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-vault-ink/15">
                {comparisonRows.map(({ label, free, standard, premium }) => (
                  <tr key={label} className="hover:bg-vault-ink/6 transition-colors">
                    <td className="px-3 sm:px-6 py-3.5 text-vault-ink font-medium">{label}</td>
                    <td className="px-3 sm:px-6 py-3.5 text-center text-vault-mute">{free}</td>
                    <td className="px-3 sm:px-6 py-3.5 text-center text-vault-ink bg-vault-gold/[0.07]">{standard}</td>
                    <td className="px-3 sm:px-6 py-3.5 text-center text-vault-ink">{premium}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-vault-ink/12 bg-vault-surf-2">
                  <td className="px-3 sm:px-6 py-4" />
                  <td className="px-3 sm:px-6 py-4 text-center">
                    <Link href="/register" className="inline-flex items-center min-h-11 text-sm font-semibold text-vault-gold hover:underline">
                      Get started →
                    </Link>
                  </td>
                  <td className="px-3 sm:px-6 py-4 text-center bg-vault-surf-2">
                    <Link href="/register?plan=standard" className="inline-flex items-center min-h-11 text-sm font-semibold text-vault-gold hover:underline">
                      Start free → Standard
                    </Link>
                  </td>
                  <td className="px-3 sm:px-6 py-4 text-center">
                    <Link href="/register?plan=premium" className="text-sm font-semibold text-vault-gold-light hover:underline">
                      Start free → Premium
                    </Link>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="text-center text-xs text-vault-mute mt-4 max-w-xl mx-auto">
            Print editions (Standard and Premium) are author-fulfilled: readers pay, plus your flat shipping fee if you set one, and give a shipping address at checkout. You print and ship the copy, then mark it shipped.
          </p>
          <p className="text-center text-sm text-vault-mute mt-6">
            All plans begin with a free account. Verify your email, then upgrade to Standard or Premium anytime from your dashboard — takes under 2 minutes.
          </p>
        </div>
      </section>

      {/* Competitor comparison table */}
      <section id="comparison" className="py-20 bg-vault-bg px-4 scroll-mt-24">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-vault-gold mb-2">How we compare</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-vault-ink mb-3">
              AuthorLoft vs. the competition
            </h2>
            <p className="text-vault-mute text-sm max-w-xl mx-auto">
              An apples-to-apples look at AuthorLoft <strong>Standard</strong> next to each competitor&apos;s entry paid tier.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-vault-ink/20 bg-vault-surf shadow-lg">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="border-b-2 border-vault-ink/20 bg-vault-surf-2">
                  <th className="text-left px-6 py-4 font-medium text-vault-mute w-[30%]">Feature</th>
                  <th className="text-center px-4 py-4 font-bold text-vault-gold bg-vault-surf-2 border-x border-vault-ink/12">
                    AuthorLoft
                    <span className="block text-xs font-semibold text-vault-gold-light mt-0.5">STANDARD · $9.99/mo</span>
                  </th>
                  <th className="text-center px-4 py-4 font-semibold text-vault-ink">
                    <Link href="/compare/tertulia" className="inline-flex items-center min-h-11 hover:text-vault-gold hover:underline transition-colors">Tertulia</Link>
                    <span className="block text-xs font-normal text-vault-mute mt-0.5">$7.99/mo</span>
                  </th>
                  <th className="text-center px-4 py-4 font-semibold text-vault-ink">
                    <Link href="/compare/quilltips" className="inline-flex items-center min-h-11 hover:text-vault-gold hover:underline transition-colors">Quilltips</Link>
                    <span className="block text-xs font-normal text-vault-mute mt-0.5">$4.99/mo</span>
                  </th>
                  <th className="text-center px-4 py-4 font-semibold text-vault-ink">
                    <Link href="/compare/storyorigin" className="inline-flex items-center min-h-11 hover:text-vault-gold hover:underline transition-colors">StoryOrigin</Link>
                    <span className="block text-xs font-normal text-vault-mute mt-0.5">~$20/mo</span>
                  </th>
                  <th className="text-center px-4 py-4 font-semibold text-vault-ink">
                    <Link href="/compare/bookfunnel" className="inline-flex items-center min-h-11 hover:text-vault-gold hover:underline transition-colors">BookFunnel</Link>
                    <span className="block text-xs font-normal text-vault-mute mt-0.5">~$49/mo</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-vault-ink/15">
                {COMPETITOR_ROWS.map(({ label, authorloft, tertulia, quilltips, storyorigin, bookfunnel }) => (
                  <tr key={label} className="hover:bg-vault-ink/6 transition-colors">
                    <td className="px-6 py-3.5 text-vault-ink font-medium">{label}</td>
                    <td className={`px-4 py-3.5 text-center bg-vault-surf-2 border-x border-vault-ink/12 ${cellCls(authorloft.type)}`}>{authorloft.val}</td>
                    <td className={`px-4 py-3.5 text-center ${cellCls(tertulia.type)}`}>{tertulia.val}</td>
                    <td className={`px-4 py-3.5 text-center ${cellCls(quilltips.type)}`}>{quilltips.val}</td>
                    <td className={`px-4 py-3.5 text-center ${cellCls(storyorigin.type)}`}>{storyorigin.val}</td>
                    <td className={`px-4 py-3.5 text-center ${cellCls(bookfunnel.type)}`}>{bookfunnel.val}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-vault-ink/12 bg-vault-surf-2">
                  <td className="px-6 py-4 text-xs text-vault-mute italic">Entry paid plan compared</td>
                  <td className="px-4 py-4 text-center bg-vault-surf-2 border-x border-vault-ink/12">
                    <Link href="/register" className="inline-block bg-vault-gold text-vault-bg text-xs font-semibold px-4 py-2 rounded-vault hover:bg-vault-gold-light transition-colors">
                      Get Started →
                    </Link>
                  </td>
                  <td colSpan={4} className="px-4 py-4 text-center text-xs text-vault-mute">
                    Compared at each competitor&apos;s entry paid tier
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="text-center text-xs text-vault-mute mt-4">
            Competitor features based on publicly listed plans as of June 2026. Features subject to change.
          </p>
          <p className="text-center text-sm mt-3 text-vault-mute">
            Full comparisons:{" "}
            <Link href="/compare/bookfunnel" className="inline-flex items-center min-h-11 text-vault-gold hover:text-vault-ink font-medium transition-colors">vs BookFunnel</Link>
            {" · "}
            <Link href="/compare/storyorigin" className="inline-flex items-center min-h-11 text-vault-gold hover:text-vault-ink font-medium transition-colors">vs StoryOrigin</Link>
            {" · "}
            <Link href="/compare/tertulia" className="inline-flex items-center min-h-11 text-vault-gold hover:text-vault-ink font-medium transition-colors">vs Tertulia</Link>
            {" · "}
            <Link href="/compare/quilltips" className="inline-flex items-center min-h-11 text-vault-gold hover:text-vault-ink font-medium transition-colors">vs Quilltips</Link>
            {" · "}
            <Link href="/compare/bookauth" className="inline-flex items-center min-h-11 text-vault-gold hover:text-vault-ink font-medium transition-colors">vs BookAuth</Link>
          </p>
          <p className="text-center text-sm mt-4">
            <Link href="/compare" className="inline-flex items-center min-h-11 text-vault-gold hover:text-vault-ink font-semibold transition-colors">
              Teach courses or make music? See how AuthorLoft compares for those too →
            </Link>
          </p>
        </div>
      </section>

      {/* Have questions CTA */}
      <section className="bg-vault-surf py-16 px-4">
        <div className="max-w-2xl mx-auto text-center space-y-4">
          <h2 className="text-2xl font-bold text-vault-ink">Not sure which plan is right for you?</h2>
          <p className="text-vault-mute">
            We&apos;re happy to help you find the perfect fit for your author platform.
          </p>
          <div className="mt-6">
            <Link
              href="/contact"
              className="inline-block bg-vault-gold text-vault-bg font-semibold px-6 py-3 rounded-vault hover:bg-vault-gold-light transition-colors"
            >
              Contact Us →
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      {/* Footer is rendered once by the marketing layout (MarketingFooter) */}
    </div>
  );
}
