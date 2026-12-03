"use client";

import type { PlanData } from "./pricing-section";
import { TIER_RANK } from "@/lib/feature-gates";

export type FeatureMatrixPlanData = PlanData & {
  bookstoreListingEnabled: boolean;
  preOrdersEnabled: boolean;
  audioEnabled: boolean;
  bundlesEnabled: boolean;
  coursesEnabled: boolean;
  maxCourses: number | null;
  musicEnabled: boolean;
  maxMusicLists: number | null;
  maxTracksPerList: number | null;
};

type FeatureRow = {
  category: string;
  description?: string;
  features: Array<{
    name: string;
    tiers: Record<string, string>;
  }>;
};

function planByTier(plans: FeatureMatrixPlanData[], tier: string) {
  return plans.find((p) => p.tier === tier);
}

function formatLimit(value: number | null | undefined, fallback: number): string {
  if (value === null || value === undefined) return "Unlimited";
  return `Up to ${value || fallback}`;
}

function formatStorage(mb: number | null | undefined): string {
  if (mb === null || mb === undefined) return "—";
  return mb >= 1000 ? `${Math.round(mb / 1000)} GB` : `${mb} MB`;
}

/** ✓ when `tier` meets a Feature Gates minimum (DISABLED = nobody). */
function meetsGate(tier: string, required: string): string {
  if (required === "DISABLED") return "—";
  return (TIER_RANK[tier] ?? 0) >= (TIER_RANK[required] ?? 0) ? "✓" : "—";
}

export function buildFeatureRows(plans: FeatureMatrixPlanData[], aiCap: number, bookPromoTier = "STANDARD"): FeatureRow[] {
  const free = planByTier(plans, "FREE");
  const standard = planByTier(plans, "STANDARD");
  const premium = planByTier(plans, "PREMIUM");

  // Group features by category
  const rows: FeatureRow[] = [
    {
      category: "Publishing & Content",
      description: "Stop juggling files, retailer dashboards, and format headaches. Publish once, sell everywhere — from one catalog you control.",
      features: [
        {
          name: "Books",
          tiers: {
            FREE: formatLimit(free?.maxBooks, 5),
            STANDARD: formatLimit(standard?.maxBooks, 20),
            PREMIUM: formatLimit(premium?.maxBooks, 0),
          },
        },
        {
          name: "Books CSV Import",
          tiers: { FREE: "✓ Goodreads or template", STANDARD: "✓ Goodreads or template", PREMIUM: "✓ Goodreads or template" },
        },
        {
          name: "Auto-Formatter (DOCX → ePub)",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "Pre-orders / \"Coming Soon\"",
          tiers: {
            FREE: "—",
            STANDARD: standard?.preOrdersEnabled ? "✓" : "—",
            PREMIUM: premium?.preOrdersEnabled ? "✓" : "—",
          },
        },
        {
          name: "Blog Posts",
          tiers: {
            FREE: formatLimit(free?.maxPosts, 10),
            STANDARD: formatLimit(standard?.maxPosts, 100),
            PREMIUM: formatLimit(premium?.maxPosts, 0),
          },
        },
        {
          name: "Book Reviews & Reader Ratings",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "ARC (Advance Reader Copy) Management",
          tiers: { FREE: "—", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "Custom Book Pricing & Discount Codes",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "Direct Digital Sales",
          tiers: {
            FREE: free?.salesEnabled ? "✓ eBook (Stripe)" : "—",
            STANDARD: standard?.salesEnabled ? "✓ (Stripe)" : "—",
            PREMIUM: premium?.salesEnabled ? "✓ (Stripe)" : "—",
          },
        },
        {
          name: "Sales Formats",
          tiers: {
            FREE: free?.salesEnabled ? "eBook" : "—",
            STANDARD: standard?.salesEnabled ? "eBook, Print" : "—",
            PREMIUM: premium?.salesEnabled ? "eBook, Audio, Flipbook, Print" : "—",
          },
        },
        {
          name: "Buyer thank-you note (your own message in the purchase confirmation email; replies go to you)",
          tiers: {
            FREE: free?.salesEnabled ? "✓" : "—",
            STANDARD: standard?.salesEnabled ? "✓" : "—",
            PREMIUM: premium?.salesEnabled ? "✓" : "—",
          },
        },
        {
          name: "AuthorLoft platform fee on direct sales (Stripe's own processing fee still applies)",
          tiers: {
            FREE: free?.salesEnabled ? "0%" : "—",
            STANDARD: standard?.salesEnabled ? "0%" : "—",
            PREMIUM: premium?.salesEnabled ? "0%" : "—",
          },
        },
        {
          name: "Format & Price Picker on book pages (price per format, stores per format)",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "Reader Magnets",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "Discount Codes",
          tiers: {
            FREE: free?.salesEnabled ? "✓" : "—",
            STANDARD: standard?.salesEnabled ? "✓" : "—",
            PREMIUM: premium?.salesEnabled ? "✓" : "—",
          },
        },
        {
          name: "Affiliate / Referral Program",
          tiers: {
            FREE: "—",
            STANDARD: standard?.salesEnabled ? "✓ Custom links + commission" : "—",
            PREMIUM: premium?.salesEnabled ? "✓ Custom links + commission" : "—",
          },
        },
        {
          name: "Shopping Cart",
          tiers: {
            FREE: "—",
            STANDARD: standard?.salesEnabled ? "✓ Multi-item" : "—",
            PREMIUM: premium?.salesEnabled ? "✓ Multi-item" : "—",
          },
        },
        {
          name: "Book Bundles",
          tiers: {
            FREE: "—",
            STANDARD: standard?.bundlesEnabled ? "✓" : "—",
            PREMIUM: premium?.bundlesEnabled ? "✓" : "—",
          },
        },
        {
          name: "Author Courses",
          tiers: {
            FREE: free?.coursesEnabled ? formatLimit(free?.maxCourses, 5) : "—",
            STANDARD: standard?.coursesEnabled ? formatLimit(standard?.maxCourses, 25) : "—",
            PREMIUM: premium?.coursesEnabled ? formatLimit(premium?.maxCourses, 0) : "—",
          },
        },
        {
          name: "Music Lists",
          tiers: {
            FREE: free?.musicEnabled ? formatLimit(free?.maxMusicLists, 5) : "—",
            STANDARD: standard?.musicEnabled ? formatLimit(standard?.maxMusicLists, 20) : "—",
            PREMIUM: premium?.musicEnabled ? formatLimit(premium?.maxMusicLists, 0) : "—",
          },
        },
        {
          name: "Music Import (YouTube playlist or bulk paste)",
          tiers: {
            FREE: free?.musicEnabled ? "✓" : "—",
            STANDARD: standard?.musicEnabled ? "✓" : "—",
            PREMIUM: premium?.musicEnabled ? "✓" : "—",
          },
        },
        {
          name: "Tracks per Music List",
          tiers: {
            FREE: free?.musicEnabled ? formatLimit(free?.maxTracksPerList, 15) : "—",
            STANDARD: standard?.musicEnabled ? formatLimit(standard?.maxTracksPerList, 50) : "—",
            PREMIUM: premium?.musicEnabled ? formatLimit(premium?.maxTracksPerList, 0) : "—",
          },
        },
        {
          // Not plan-gated beyond having Music at all.
          name: "Music Sharing (share buttons, song links, tracked links, QR)",
          tiers: {
            FREE: free?.musicEnabled ? "✓" : "—",
            STANDARD: standard?.musicEnabled ? "✓" : "—",
            PREMIUM: premium?.musicEnabled ? "✓" : "—",
          },
        },
        {
          // Not plan-gated beyond having Music at all.
          name: "Music Player (Play all, album tracklists, \"Listen on\" links, per-song genre)",
          tiers: {
            FREE: free?.musicEnabled ? "✓" : "—",
            STANDARD: standard?.musicEnabled ? "✓" : "—",
            PREMIUM: premium?.musicEnabled ? "✓" : "—",
          },
        },
        {
          // Not plan-gated beyond having Music at all.
          name: "Music Play Counts & Likes (plays and likes on your page, full stats in your dashboard)",
          tiers: {
            FREE: free?.musicEnabled ? "✓" : "—",
            STANDARD: standard?.musicEnabled ? "✓" : "—",
            PREMIUM: premium?.musicEnabled ? "✓" : "—",
          },
        },
        {
          // Follows Author Courses' gating: import is part of courses, plan
          // limits slice the import itself.
          name: "Courses Import (YouTube playlist or CSV)",
          tiers: {
            FREE: free?.coursesEnabled ? "✓" : "—",
            STANDARD: standard?.coursesEnabled ? "✓" : "—",
            PREMIUM: premium?.coursesEnabled ? "✓" : "—",
          },
        },
        {
          name: "Audio Format",
          tiers: {
            FREE: "—",
            STANDARD: standard?.audioEnabled ? "✓" : "—",
            PREMIUM: premium?.audioEnabled ? "✓" : "—",
          },
        },
        {
          name: "Flip Books",
          tiers: {
            FREE: "—",
            STANDARD: standard?.flipBooksLimit !== 0 ? "✓" : "—",
            PREMIUM: premium?.flipBooksLimit !== 0 ? "✓ Unlimited" : "—",
          },
        },
      ],
    },
    {
      category: "Site & Branding",
      description: "Your name on the domain, your colors on the page, no shared templates. Standard and Premium also drop the 'powered by AuthorLoft' footer badge — a site that looks entirely like yours.",
      features: [
        {
          name: "Site URL",
          tiers: {
            FREE: "AuthorLoft subdomain",
            STANDARD: "Subdomain + custom domain",
            PREMIUM: "Subdomain + custom domain",
          },
        },
        {
          name: "Storage",
          tiers: {
            FREE: formatStorage(free?.maxStorageMb),
            STANDARD: formatStorage(standard?.maxStorageMb),
            PREMIUM: formatStorage(premium?.maxStorageMb),
          },
        },
        {
          name: "Site Theme",
          tiers: {
            FREE: "3 colour themes",
            STANDARD: "23 themes (+ book & music genre palettes)",
            PREMIUM: "23 themes + custom colours",
          },
        },
        {
          name: "Logo, Hero Banner & Social Links",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "Hero Focus (Books / Courses / Music)",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "About, Bio & Contact Pages",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "Support Link (Patreon, Ko-fi, etc.)",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "Legal / Disclaimer Page",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "\"Powered by AuthorLoft\" Footer Badge",
          tiers: { FREE: "Shown", STANDARD: "Removed", PREMIUM: "Removed" },
        },
      ],
    },
    {
      category: "AI & Automation",
      description: "Writer's block doesn't stop at the manuscript. Let AI handle blurbs, blog ideas, SEO audits, and social posts so you stay in the story.",
      features: [
        {
          name: "AI Assistant",
          tiers: {
            FREE: "—",
            STANDARD: "—",
            PREMIUM: `✓ (${aiCap}/month)`,
          },
        },
        {
          name: "  • Book Descriptions, Blog Ideas & Marketing Copy",
          tiers: {
            FREE: "—",
            STANDARD: "—",
            PREMIUM: "✓",
          },
        },
        {
          name: "  • Reader Feedback Analysis",
          tiers: {
            FREE: "—",
            STANDARD: "—",
            PREMIUM: "✓",
          },
        },
        {
          name: "SEO Audit Tool",
          tiers: {
            FREE: "—",
            STANDARD: "—",
            PREMIUM: "✓",
          },
        },
        {
          name: "  • Meta Tags, Keyword Density & Internal Links",
          tiers: {
            FREE: "—",
            STANDARD: "—",
            PREMIUM: "✓",
          },
        },
        {
          name: "Social Promote (AI post generator)",
          tiers: {
            FREE: "—",
            STANDARD: "✓ Facebook, Instagram, X, Reddit, Threads, Bluesky",
            PREMIUM: "✓ All platforms + LinkedIn, TikTok",
          },
        },
        {
          name: "  • 25 promo types (sale, launch, quote, BTS, music release, course launch, etc.)",
          tiers: {
            FREE: "—",
            STANDARD: "✓",
            PREMIUM: "✓",
          },
        },
        {
          name: "  • Custom voice / brand tone control",
          tiers: {
            FREE: "—",
            STANDARD: "✓",
            PREMIUM: "✓",
          },
        },
      ],
    },
    {
      category: "Marketing & Communications",
      description: "Every reader who buys through a retailer is a reader you'll never email again. Own the relationship from day one.",
      features: [
        {
          name: "Share Tools for books & courses (share buttons, tracked links, caption, QR code)",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "Newsletter Signup Form",
          tiers: { FREE: "✓ Full campaigns", STANDARD: "✓ Full campaigns", PREMIUM: "✓ Full campaigns" },
        },
        {
          name: "Newsletter Campaigns (starter & saved templates, autosaved drafts, test send, greet each subscriber by first name, scheduled sends, Courses / Music / Blog interest tags, one-click announce for new courses, releases & posts, new-track notices for music)",
          tiers: {
            FREE: free?.newsletter ? "✓" : "—",
            STANDARD: standard?.newsletter ? "✓" : "—",
            PREMIUM: premium?.newsletter ? "✓" : "—",
          },
        },
        {
          name: "AuthorLoft Bookstore Listing",
          tiers: {
            FREE: free?.bookstoreListingEnabled ? "✓" : "—",
            STANDARD: standard?.bookstoreListingEnabled ? "✓" : "—",
            PREMIUM: premium?.bookstoreListingEnabled ? "✓ Featured placement" : "—",
          },
        },
        {
          name: "Achievement Badges",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
        {
          name: "Sales Dashboard",
          tiers: {
            FREE: "—",
            STANDARD: standard?.salesEnabled ? "✓" : "—",
            PREMIUM: premium?.salesEnabled ? "✓" : "—",
          },
        },
        {
          name: "Buyer follow-up from Sales (thank a buyer and ask for a rating, one tap, your own wording)",
          tiers: {
            FREE: "—",
            STANDARD: standard?.salesEnabled ? "✓" : "—",
            PREMIUM: premium?.salesEnabled ? "✓" : "—",
          },
        },
        {
          name: "Reader Analytics (page views, trends, referrers)",
          tiers: {
            FREE: free?.analyticsEnabled ? "✓" : "—",
            STANDARD: standard?.analyticsEnabled ? "✓" : "—",
            PREMIUM: premium?.analyticsEnabled ? "✓" : "—",
          },
        },
        {
          name: "Media Kit Page",
          tiers: {
            FREE: free?.mediaKitEnabled ? "✓" : "—",
            STANDARD: standard?.mediaKitEnabled ? "✓ + downloadable PDF" : "—",
            PREMIUM: premium?.mediaKitEnabled ? "✓ + downloadable PDF" : "—",
          },
        },
        {
          name: "Book Promo (one-page promo image + PDF per book)",
          tiers: {
            FREE: meetsGate("FREE", bookPromoTier),
            STANDARD: meetsGate("STANDARD", bookPromoTier),
            PREMIUM: meetsGate("PREMIUM", bookPromoTier),
          },
        },
        {
          name: "Testimonials Display",
          tiers: { FREE: "✓", STANDARD: "✓", PREMIUM: "✓" },
        },
      ],
    },
  ];

  return rows;
}

interface FeatureMatrixProps {
  plans: FeatureMatrixPlanData[];
  defaultAiUsageCap?: number;
  bookPromoTier?: string; // Super Admin Feature Gates minimum for Book Promo
}

export function FeatureMatrix({ plans, defaultAiUsageCap = 20, bookPromoTier = "STANDARD" }: FeatureMatrixProps) {
  const featureRows = buildFeatureRows(plans, defaultAiUsageCap, bookPromoTier);
  const tiers = ["FREE", "STANDARD", "PREMIUM"];

  return (
    <div className="space-y-8">
      {/* Each group is a native <details>: only the first starts open, so the page is
          four headings to scan instead of four stacked tables (heycatch audit D2.3).
          The table markup stays in the HTML either way. */}
      {featureRows.map((section, idx) => (
        <details key={section.category} open={idx === 0} className="group">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden flex items-start justify-between gap-4 mb-4 min-h-11">
            <span>
              <h2 className="text-xl font-bold text-vault-ink mb-1">{section.category}</h2>
              {section.description && (
                <span className="block text-sm text-vault-mute max-w-2xl font-vault-display" style={{ lineHeight: 1.6 }}>
                  {section.description}
                </span>
              )}
            </span>
            <span aria-hidden className="mt-1 shrink-0 text-vault-gold transition-transform group-open:rotate-180">▼</span>
          </summary>
          <div className="bg-vault-surf rounded-lg border border-vault-ink/20 shadow-[0_1px_4px_rgba(0,0,0,0.3)] overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="border-b-2 border-vault-ink/20 bg-vault-surf-2">
                  <th className="text-left px-6 py-4 font-medium text-vault-mute w-2/5">Feature</th>
                  {tiers.map((tier) => (
                    <th
                      key={tier}
                      className={`text-center px-6 py-4 font-semibold ${
                        tier === "FREE"
                          ? "text-vault-mute"
                          : tier === "STANDARD"
                            ? "text-vault-gold"
                            : "text-vault-gold-light"
                      }`}
                    >
                      {tier}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-vault-ink/15">
                {section.features.map((feature) => (
                  <tr key={feature.name} className="hover:bg-vault-ink/6 transition-colors">
                    <td className="px-6 py-3.5 text-vault-ink font-medium">{feature.name}</td>
                    {tiers.map((tier) => (
                      <td
                        key={`${feature.name}-${tier}`}
                        className={`px-6 py-3.5 text-center text-vault-mute ${
                          tier === "STANDARD" ? "bg-vault-gold/[0.07]" : ""
                        }`}
                      >
                        {feature.tiers[tier]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </details>
      ))}

      {/* Upcoming features — NOT built yet, verified against the codebase Aug 7 2026.
          Keep this in sync: per CLAUDE.md's "Finishing a task" checklist, when a
          feature listed here ships, remove it from this array (and add a real row
          to buildFeatureRows() above if it belongs in the comparison table). Don't
          let a shipped feature linger here — it directly contradicts the table
          above it, which pulls live from the Plan model. */}
      <div>
        <h2 className="text-xl font-bold text-vault-ink mb-4">On the Roadmap</h2>
        <div className="bg-vault-surf-2 rounded-lg border border-vault-gold/20 p-6">
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { name: "Author Mobile App", desc: "Native iOS / Android app for managing your AuthorLoft from anywhere" },
              { name: "Author Social Scheduling", desc: "Connect your own accounts and auto-publish posts on a schedule (Social Promote today generates ready-to-paste post copy, but doesn't connect accounts or publish for you)" },
              { name: "Email List Builder", desc: "Drag-and-drop signup forms and automated email sequences" },
              { name: "Review Monitoring", desc: "Aggregate reviews from Amazon and Goodreads" },
              { name: "Native PDF Flipbook", desc: "A smoother, mobile-friendly flipbook reader, built into the page instead of an external embed link" },
              { name: "Two-Factor Authentication", desc: "Extra account security for every plan" },
              { name: "Dynamic OG Images", desc: "Auto-generated per-page social cards for every individual book and post, not just fixed marketing pages" },
            ].map((item) => (
              <div key={item.name}>
                <p className="font-semibold text-vault-ink">{item.name}</p>
                <p className="text-sm text-vault-mute">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
