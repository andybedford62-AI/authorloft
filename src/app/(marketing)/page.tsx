import type { Metadata } from "next";
import { getStandardStartOffer } from "@/lib/standard-start-server";
import { formatOfferDate } from "@/lib/standard-start";
import { StandardStartPromoCard } from "@/components/marketing/standard-start-promo";
import { getOgImage } from "@/lib/seo-config";
import Link from "next/link";
import Image from "next/image";
import { BookOpen, GraduationCap, Music } from "lucide-react";
import { prisma } from "@/lib/db";
import { MidnightPricingSection } from "@/components/marketing/midnight-pricing-section";
import { NewsSubscribeForm } from "@/components/marketing/news-subscribe-form";
import { RebelHero } from "@/components/marketing/rebrand-hero";
import { getFoundingOfferCopy } from "@/lib/founding-offer";
import { getDemoSiteUrl } from "@/lib/demo-site";
import { sanitize } from "@/lib/sanitize";
import { VAULT } from "@/components/marketing/vault-theme";
import { THIRD_PARTY_PROOF } from "@/lib/third-party-proof";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const ogImage = await getOgImage("home");
  // Kept under ~155 chars so Google doesn't truncate it.
  const DESC = "Keep 100% of every direct book sale and own your reader email list. Author website, newsletter, pre-orders and analytics. Free to start.";
  return {
    title: "Sell Books Direct from Your Own Author Website",
    description: DESC,
    alternates: { canonical: "/" },
    openGraph: {
      type:        "website",
      siteName:    "AuthorLoft",
      url:         PLATFORM_URL,
      title:       "Sell Books Direct from Your Own Author Website | AuthorLoft",
      description: DESC,
      images: [{ url: ogImage, width: 1200, height: 630, alt: "AuthorLoft: your books, your courses, your music, your business" }],
    },
    twitter: {
      card:        "summary_large_image",
      title:       "Sell Books Direct from Your Own Author Website | AuthorLoft",
      description: DESC,
      images:      [ogImage],
    },
  };
}

// Testimonial quotes are stored as rich-text HTML (<p>...</p>). Flatten the paragraphs so the
// curly quote marks sit on the same line as the text instead of on lines of their own.
function quoteHtml(html: string): string {
  const inner = sanitize(html)
    .replace(/<\/p>\s*<p[^>]*>/gi, "<br/><br/>")
    .replace(/^\s*<p[^>]*>/i, "")
    .replace(/<\/p>\s*$/i, "");
  return `\u201C${inner}\u201D`;
}

// ── Data fetching (same as main homepage) ────────────────────────────────────

async function getActivePlans() {
  return prisma.plan.findMany({
    where: { isActive: true },
    select: {
      id: true, name: true, tier: true, description: true, featuresJson: true,
      monthlyPriceCents: true, annualPriceCents: true,
      featuredLabel: true, badgeColor: true,
      maxBooks: true, maxPosts: true, maxStorageMb: true,
      customDomain: true, salesEnabled: true, newsletter: true,
      analyticsEnabled: true, flipBooksLimit: true, mediaKitEnabled: true, isDefault: true,
    },
    orderBy: { sortOrder: "asc" },
  }).catch(() => []);
}

async function getTestimonials() {
  return prisma.testimonial.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: "asc" },
    take: 6,
    select: { id: true, authorName: true, authorRole: true, quote: true, rating: true, image: true },
  }).catch(() => []);
}

async function getShowcaseAuthors() {
  return prisma.author.findMany({
    where: { showInShowcase: true, isActive: true, books: { some: { isPublished: true } } },
    select: {
      id: true, slug: true, displayName: true, name: true, tagline: true,
      profileImageUrl: true, customDomain: true, showcaseStyle: true,
      books: {
        where: { isPublished: true, coverImageUrl: { not: null } },
        orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { coverImageUrl: true, title: true },
      },
    },
    orderBy: { createdAt: "asc" },
    take: 8,
  }).catch(() => []);
}

// Real count of live creator sites for the proof block above pricing (audit D3.1).
// Only counts authors who opted into the showcase and have a published book.
async function getLaunchedAuthorCount() {
  return prisma.author.count({
    where: { showInShowcase: true, isActive: true, books: { some: { isPublished: true } } },
  }).catch(() => 0);
}

async function getFaqs() {
  const [items, total] = await Promise.all([
    prisma.homepageFaq.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      take: 10,
      select: { id: true, question: true, answer: true },
    }).catch(() => []),
    prisma.homepageFaq.count({ where: { isActive: true } }).catch(() => 0),
  ]);
  return { items, total };
}

// ── Structured data ──────────────────────────────────────────────────────────

const PLATFORM_URL = `https://www.${process.env.NEXT_PUBLIC_PLATFORM_DOMAIN ?? "authorloft.com"}`;

const webPageLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "AuthorLoft: Your Books. Your Courses. Your Music.",
  url: PLATFORM_URL,
  description:
    "Own your creative business with AuthorLoft. Direct sales for books, courses, and music, audience analytics, newsletter capture, and every tool to grow, all on one platform, free to start.",
  isPartOf: { "@type": "WebSite", name: "AuthorLoft", url: PLATFORM_URL },
  speakable: {
    "@type": "SpeakableSpecification",
    cssSelector: ["h1", "h2", ".hero-description"],
  },
  about: {
    "@type": "SoftwareApplication",
    name: "AuthorLoft",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      description: "Free to start, no credit card required",
    },
    featureList: [
      "Creator Website Builder",
      "Direct Book Sales (ebooks, print, audiobooks)",
      "Online Course Creation & Sales",
      "Music Lists & Link-Only Playlists",
      "Newsletter & Email Marketing",
      "Audience Analytics",
      "ARC Management",
      "Creator Media Kit",
      "AI Writing & Marketing Tools",
      "Indie Author Bookstore",
      "Book Pre-Orders",
      "Affiliate Program",
      "Custom Domain Support",
      "Flip Book Previews",
      "SEO Auditor",
    ].join(", "),
  },
};

const howToLd = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "How to launch and grow your independent creator business with AuthorLoft",
  description: "Three pillars to owning your creator business: launch your storefront, sell direct, and own your audience list.",
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "Your Storefront",
      text: "Launch a beautiful website for your books, courses, or music, live in 15 minutes. Your domain, your design, your brand.",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "Your Sales",
      text: "Sell eBooks, audiobooks, print, and online courses direct to your audience via Stripe, or share music links, free. There's no platform fee, so every dollar from every sale goes straight to you.",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "Your List",
      text: "Capture audience emails with newsletter campaigns and reader magnets. Own the list. Nobody can take it away, restrict it, or charge you to reach it.",
    },
  ],
};

// ── Page ─────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const [plans, testimonials, showcaseAuthors, launchedAuthorCount, faqData, heroSettings, foundingOffer, demoSiteUrl, standardStart] = await Promise.all([
    getActivePlans(), getTestimonials(), getShowcaseAuthors(), getLaunchedAuthorCount(), getFaqs(),
    prisma.platformSettings.findUnique({
      where: { id: "singleton" },
      select: { heroHeadlineLine1: true, heroHeadlineLine2: true, heroSubheadline: true },
    }).catch(() => null),
    getFoundingOfferCopy().catch(() => null),
    getDemoSiteUrl(),
    getStandardStartOffer().catch(() => null),
  ]);

  const faqs = faqData.items;
  // Short schema payload (audit D5.4): the first few questions are enough for rich results.
  const faqSchemaItems = faqs.slice(0, 5);
  const faqJsonLd = faqSchemaItems.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqSchemaItems.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer.replace(/<[^>]+>/g, "").trim() },
    })),
  } : null;

  return (
    <div style={{ minHeight: '100vh', background: VAULT.bg, color: VAULT.ink, fontFamily: VAULT.fontBody, fontSize: '1rem', lineHeight: 1.6, WebkitFontSmoothing: 'antialiased' }}>

      {/* ── Structured Data (JSON-LD) ────────────────────────────────── */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToLd) }} />
      {faqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />}

      {/* ── Hero (with nav) ───────────────────────────────────────────── */}
      <RebelHero
        headlineLine1={heroSettings?.heroHeadlineLine1}
        headlineLine2={heroSettings?.heroHeadlineLine2}
        subheadline={heroSettings?.heroSubheadline}
        demoUrl={demoSiteUrl}
      />

      {/* ── Standard-start offer (e.g. Christmas Special). Page revalidates every 60 s. ── */}
      {standardStart && (
        <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 20px 8px' }}>
          <StandardStartPromoCard
            name={standardStart.name}
            days={standardStart.days}
            offerEndsLabel={standardStart.offerEndsAt ? formatOfferDate(standardStart.offerEndsAt) : null}
          />
        </div>
      )}

      {/* ── Divider ───────────────────────────────────────────────────── */}
      <hr style={{ border: 'none', borderTop: `1px solid ${VAULT.line}` }} />

      {/* ── Built for every kind of creator ─────────────────────────────── */}
      <BuiltForSection />

      {/* ── What actually changes (consolidated problem/solution) ─────── */}
      <WhatChangesSection />

      {/* ── Product preview (real screenshots, not mockups) ───────────── */}
      <ProductPreviewSection />

      {/* ── Other authors, in their own words (D3.2). testimonials[0] is the
          founder note below; this only renders once real non-founder
          testimonials exist in the DB (Super Admin → Testimonials). ──── */}
      <CustomerProofSection testimonials={testimonials.slice(1)} />

      {/* ── Third-party proof + shipped-work link (D3.5) ─────────────── */}
      <ProofStrip />

      {/* ── Founder note (dynamic from DB — swap back to
          AuthorShowcaseSection + MidnightTestimonialsSection once
          there are 2+ real, independent customer testimonials) ────── */}
      <FounderNoteSection
        testimonial={testimonials[0]}
        author={showcaseAuthors[0]}
        platformDomain={process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || 'authorloft.com'}
      />

      {/* ── "Very new platform" objection (D1.4) ─────────────────────── */}
      <NewPlatformSection />

      {/* ── Newsletter mid-page ───────────────────────────────────────── */}
      <NewsletterMidSection />

      {/* ── Who it's not for (D2.B scope honesty) ────────────────────── */}
      <NotForSection />

      {/* ── Member count with faces (D3.1). Hidden until the number is one we can defend. ── */}
      <LaunchedAuthorsProof count={launchedAuthorCount} authors={showcaseAuthors} platformDomain={process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || 'authorloft.com'} />

      {/* ── Pricing (dynamic from DB) ─────────────────────────────────── */}
      <section style={{ background: VAULT.surf, borderTop: `1px solid ${VAULT.line}`, borderBottom: `1px solid ${VAULT.line}`, padding: '64px 28px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <p style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: VAULT.gold, marginBottom: 14 }}>Pricing</p>
          <h2 style={{ fontFamily: VAULT.fontDisplay, fontSize: 'clamp(1.85rem, 3vw, 2.8rem)', fontWeight: 600, lineHeight: 1.12, fontStyle: 'italic', color: VAULT.ink, marginBottom: 12, letterSpacing: '-0.01em' }}>
            Start for free, and scale up when you&apos;re ready.
          </h2>
          <p style={{ color: VAULT.mute, fontSize: '1.0625rem', marginBottom: 32 }}>No credit card required. Upgrade when you&apos;re ready for direct sales or a custom domain.</p>
          {foundingOffer && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 20, textAlign: 'left',
              maxWidth: 620, margin: '0 0 40px', padding: '20px 24px',
              borderRadius: 16, border: `1.5px solid ${VAULT.gold}`, background: VAULT.surf2,
              boxShadow: `0 8px 28px ${VAULT.bg}99`,
            }}>
              <div style={{
                flexShrink: 0, width: 72, height: 72, borderRadius: '50%',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                background: `linear-gradient(135deg, ${VAULT.goldLight}, ${VAULT.gold})`, color: VAULT.bg,
              }}>
                <span style={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1 }}>{foundingOffer.percentOff}%</span>
                <span style={{ fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase' }}>off</span>
              </div>
              <div>
                <p style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: VAULT.gold, margin: '0 0 4px' }}>🎉 Founding Member Offer</p>
                <p style={{ fontSize: '1rem', fontWeight: 700, color: VAULT.ink, margin: 0 }}>{foundingOffer.headline}</p>
                <p style={{ fontSize: '0.8rem', color: VAULT.mute, margin: '4px 0 0' }}>{foundingOffer.subtext}</p>
              </div>
            </div>
          )}
          <MidnightPricingSection plans={plans} />
          <p style={{ fontSize: '0.8125rem', color: VAULT.mute, marginTop: 24 }}>
            Stripe fees apply to direct sales &nbsp;&middot;&nbsp; 30-day money-back guarantee on your first paid payment &nbsp;&middot;&nbsp; cancel anytime &nbsp;&middot;&nbsp;
            <Link href="/pricing" style={{ color: VAULT.mute, textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>Full plan comparison →</Link>
          </p>
        </div>
      </section>

      {/* ── Footer CTA ────────────────────────────────────────────────── */}
      <FooterCTA />

    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Inline section components (specific to this redesign)
// ═══════════════════════════════════════════════════════════════════════════════

function BuiltForSection() {
  const SERIF = VAULT.fontDisplay;
  const cards: { icon: typeof Music; label: string; copy: string; href?: string }[] = [
    { icon: BookOpen,      label: "Authors",         copy: "Sell eBooks, audiobooks, and print, direct to readers." },
    { icon: GraduationCap, label: "Course Creators",  copy: "Sold the book? Offer the course next, on the same site, to the readers already on your list." },
    { icon: Music,         label: "Musicians",        copy: "Share playlists and albums that link straight to your music — no cut taken.", href: "/for-musicians" },
  ];
  return (
    <section style={{ background: VAULT.surf, padding: '48px 28px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <h2 style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: VAULT.gold, textAlign: 'center', margin: '0 0 32px' }}>
          Built for every kind of creator
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 32 }}>
          {cards.map(({ icon: Icon, label, copy, href }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{
                width: 52, height: 52, margin: '0 auto 16px', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: `${VAULT.gold}1a`, border: `1px solid ${VAULT.gold}44`,
              }}>
                <Icon size={22} color={VAULT.gold} />
              </div>
              <h3 style={{ fontFamily: SERIF, fontSize: '1.15rem', fontWeight: 600, fontStyle: 'italic', color: VAULT.ink, margin: '0 0 8px' }}>
                {label}
              </h3>
              <p style={{ fontSize: '0.9rem', color: VAULT.mute, lineHeight: 1.6, margin: 0, maxWidth: 280, marginLeft: 'auto', marginRight: 'auto' }}>
                {copy}
              </p>
              {href && (
                <Link href={href} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, marginTop: 4, fontSize: '0.85rem', fontWeight: 600, color: VAULT.gold, textDecoration: 'none' }}>
                  Learn more →
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhatChangesSection() {
  const SERIF = VAULT.fontDisplay;
  const rows = [
    {
      label: 'Who gets paid',
      old: 'Retailers keep 30 to 70% of every sale. You get a payout and a mystery: no idea who bought, or why.',
      newVal: 'You keep 100% of what you earn.',
      newSuffix: " The only other cost is Stripe's standard card fee, the same one every online business pays.",
    },
    {
      label: 'Who owns your readers',
      old: "Their platform, their rules. Followers can vanish overnight if an algorithm changes, an account gets banned, or the app just dies.",
      newVal: 'Your email list belongs to you, not a platform.',
      newSuffix: ' Export it anytime and take it anywhere; no one can rent it back to you.',
    },
    {
      label: 'How many tabs you need open',
      old: "A website here, an email tool there, checkout somewhere else: five logins that don't talk to each other.",
      newVal: 'One dashboard',
      newSuffix: ' runs your site, your store, your list, and your numbers, all for one price.',
    },
  ];
  return (
    <section style={{ background: VAULT.bg, borderTop: `1px solid ${VAULT.line}`, borderBottom: `1px solid ${VAULT.line}`, padding: '64px 0' }}>
      <style>{`
        .rdh-cmp-table { display: grid; grid-template-columns: 1fr 1fr; gap: 0; border: 2px solid ${VAULT.line}; border-radius: 16px; overflow: hidden; box-shadow: 0 8px 32px rgba(0,0,0,0.35); }
        @media (max-width: 820px) {
          .rdh-cmp-table { grid-template-columns: 1fr; }
          .rdh-cmp-old-head, .rdh-cmp-old-cell { display: none; }
        }
      `}</style>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 28px' }}>
        <div style={{ marginBottom: 32, maxWidth: 640 }}>
          <p style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: VAULT.gold, margin: '0 0 14px' }}>What actually changes</p>
          <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4vw, 3.4rem)', fontWeight: 600, lineHeight: 1.12, fontStyle: 'italic', color: VAULT.ink, letterSpacing: '-0.01em', margin: '0 0 16px' }}>
            Here&apos;s exactly what you get back.
          </h2>
          <p style={{ fontSize: '1.0625rem', color: VAULT.mute, maxWidth: 560, margin: 0, lineHeight: 1.72 }}>
            Every sale through someone else&apos;s platform is someone you&apos;ll never hear from again. You don&apos;t get their name, their email, or a way to reach them next time. Here&apos;s what&apos;s actually different from the moment you switch.
          </p>
        </div>
        <div className="rdh-cmp-table">
          {/* Column headers */}
          <div className="rdh-cmp-old-head" style={{ padding: '18px 32px', fontSize: '0.8125rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', background: VAULT.bg, textAlign: 'left', color: VAULT.mute, borderBottom: `2px solid ${VAULT.line}` }}>Right now</div>
          <div style={{ padding: '18px 32px', fontSize: '0.8125rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', background: VAULT.surf, textAlign: 'left', color: VAULT.gold, borderBottom: `2px solid ${VAULT.line}`, borderLeft: `2px solid ${VAULT.line}` }}>With AuthorLoft</div>

          {rows.map((row, i) => (
            <div key={row.label} style={{ display: 'contents' }}>
              {/* Old way cell */}
              <div className="rdh-cmp-old-cell" style={{ background: VAULT.bg, padding: '32px 36px', borderBottom: i < rows.length - 1 ? `1px solid ${VAULT.line}` : 'none' }}>
                <div style={{ fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: VAULT.mute, marginBottom: 10, fontWeight: 700 }}>{row.label}</div>
                <div style={{ fontFamily: SERIF, fontSize: '1.2rem', lineHeight: 1.45, color: VAULT.mute, textDecoration: 'line-through', textDecorationColor: 'rgba(255,80,80,0.5)', fontStyle: 'italic' }}>{row.old}</div>
              </div>
              {/* New way cell */}
              <div style={{ background: VAULT.surf2, padding: '32px 36px', borderLeft: `2px solid ${VAULT.line}`, borderBottom: i < rows.length - 1 ? `1px solid ${VAULT.line}` : 'none' }}>
                <div style={{ fontSize: '0.75rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: VAULT.mute, marginBottom: 10, fontWeight: 700 }}>{row.label}</div>
                <div style={{ fontFamily: SERIF, fontSize: '1.25rem', lineHeight: 1.45, color: VAULT.ink }}>
                  <strong style={{ color: VAULT.gold, fontWeight: 700 }}>{row.newVal}</strong>{row.newSuffix}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProductPreviewSection() {
  const SERIF = VAULT.fontDisplay;

  function BrowserFrame({
    src, alt, aspectRatio, chrome = true,
  }: { src: string; alt: string; aspectRatio: string; chrome?: boolean }) {
    return (
      <div style={{ borderRadius: 14, overflow: 'hidden', border: `1px solid ${VAULT.line}`, boxShadow: '0 20px 50px -20px rgba(0,0,0,0.55)', background: VAULT.bgDeep }}>
        {chrome && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', background: VAULT.bg, borderBottom: `1px solid ${VAULT.line}` }}>
            <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#e0605a' }} />
            <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#e0b45a' }} />
            <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#5ac97a' }} />
          </div>
        )}
        <div style={{ position: 'relative', width: '100%', aspectRatio, background: '#fff' }}>
          <Image src={src} alt={alt} fill sizes="(max-width: 820px) 100vw, 50vw" style={{ objectFit: 'cover', objectPosition: 'top' }} />
        </div>
      </div>
    );
  }

  const previews = [
    {
      src: "/product-preview-books.webp",
      alt: "A live AuthorLoft author site",
      caption: <>This is an author&apos;s actual site, <strong style={{ color: VAULT.ink }}>live right now</strong> — not a template preview.</>,
    },
    {
      src: "/product-preview-courses.webp",
      alt: "A live AuthorLoft site focused on courses",
      caption: <>Same platform, <strong style={{ color: VAULT.ink }}>focused on courses</strong> — modules, lessons, and enrollment, no separate tool needed.</>,
    },
    {
      src: "/product-preview-music.webp",
      alt: "A live AuthorLoft site focused on music",
      caption: <>And for musicians — <strong style={{ color: VAULT.ink }}>playlists that link straight to your tracks</strong>, shown right on your own site.</>,
    },
  ];

  return (
    <section style={{ background: VAULT.bgDeep, borderTop: `1px solid ${VAULT.line}`, borderBottom: `1px solid ${VAULT.line}`, padding: '64px 0' }}>
      <style>{`
        .rdh-preview-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; align-items: start; }
        @media (max-width: 900px) {
          .rdh-preview-grid { grid-template-columns: 1fr; max-width: 420px; margin: 0 auto; }
        }
      `}</style>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 28px' }}>
        <div style={{ marginBottom: 32, maxWidth: 640 }}>
          <p style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: VAULT.gold, margin: '0 0 14px' }}>See it for yourself</p>
          <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(2.1rem, 4vw, 3.4rem)', fontWeight: 600, lineHeight: 1.12, fontStyle: 'italic', color: VAULT.ink, letterSpacing: '-0.01em', margin: '0 0 16px' }}>
            See the actual product.
          </h2>
          <p style={{ fontSize: '1.0625rem', color: VAULT.mute, maxWidth: 540, margin: 0, lineHeight: 1.72 }}>
            The same platform, three ways to use it — real screenshots from a live AuthorLoft site. Nothing here is a mockup or a stock photo.
          </p>
        </div>
        <div className="rdh-preview-grid">
          {previews.map((p) => (
            <div key={p.src}>
              <BrowserFrame src={p.src} alt={p.alt} aspectRatio="3 / 4" chrome={false} />
              <p style={{ marginTop: 14, fontSize: '0.9rem', color: VAULT.mute, lineHeight: 1.6 }}>
                {p.caption}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FounderNoteSection({
  testimonial,
  author,
  platformDomain,
}: {
  testimonial?: { authorName: string; authorRole: string | null; quote: string };
  author?: { slug: string; customDomain: string | null };
  platformDomain: string;
}) {
  if (!testimonial) return null;
  const siteUrl = author
    ? (author.customDomain ? `https://${author.customDomain}` : `https://${author.slug}.${platformDomain}`)
    : null;
  return (
    <section style={{ background: VAULT.surf, padding: '72px 28px' }}>
      <div style={{ maxWidth: 700, margin: '0 auto' }}>
        <p style={{ fontFamily: 'var(--font-geist-mono, monospace)', fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', color: VAULT.gold, marginBottom: 24 }}>
          From the founder
        </p>
        <div
          style={{ fontFamily: VAULT.fontDisplay, fontStyle: 'italic', fontSize: 'clamp(21px, 2.4vw, 28px)', lineHeight: 1.5, color: VAULT.ink, margin: '0 0 32px' }}
          dangerouslySetInnerHTML={{ __html: quoteHtml(testimonial.quote) }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Image
            src="/AndyBedford-casual2.jpg"
            alt={`${testimonial.authorName}, founder of AuthorLoft`}
            width={52}
            height={52}
            sizes="52px"
            style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', objectPosition: '50% 25%', flexShrink: 0 }}
          />
          <div>
            <p style={{ fontWeight: 600, fontSize: 15, margin: 0, color: VAULT.ink }}>{testimonial.authorName}</p>
            {testimonial.authorRole && <p style={{ fontSize: 13, margin: 0, color: VAULT.mute }}>{testimonial.authorRole}</p>}
          </div>
        </div>
        {siteUrl && (
          <a href={siteUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, marginTop: 16, fontFamily: 'var(--font-geist-mono, monospace)', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: VAULT.gold, textDecoration: 'none' }}>
            See my site →
          </a>
        )}
        <Link href="/news" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, marginTop: 16, marginLeft: siteUrl ? 24 : 0, fontFamily: 'var(--font-geist-mono, monospace)', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: VAULT.gold, textDecoration: 'none' }}>
          See what I&apos;ve shipped lately →
        </Link>
        <a href="https://www.linkedin.com/in/anthonybedford/" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, marginTop: 16, marginLeft: 24, fontFamily: 'var(--font-geist-mono, monospace)', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: VAULT.gold, textDecoration: 'none' }}>
          Find me on LinkedIn →
        </a>
      </div>
    </section>
  );
}

function ProofStrip() {
  return (
    <section style={{ background: VAULT.bg, borderBottom: `1px solid ${VAULT.line}`, padding: '28px 28px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '12px 28px', fontSize: '0.9rem' }}>
        {THIRD_PARTY_PROOF.length > 0 && (
          <>
            <span style={{ fontFamily: 'var(--font-geist-mono, monospace)', fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase', color: VAULT.mute }}>Find us on</span>
            {THIRD_PARTY_PROOF.map((p) => (
              <a key={p.href} href={p.href} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: VAULT.ink, textDecoration: 'underline', textUnderlineOffset: 3 }}>
                {p.label}{p.note ? ` · ${p.note}` : ''}{p.asOf ? ` · as of ${p.asOf}` : ''}
              </a>
            ))}
            <span aria-hidden style={{ color: VAULT.line }}>|</span>
          </>
        )}
        <Link href="/news" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: VAULT.gold, fontWeight: 600, textDecoration: 'none' }}>
          See what we&apos;ve shipped lately →
        </Link>
      </div>
    </section>
  );
}

function CustomerProofSection({
  testimonials,
}: {
  testimonials: { id: string; authorName: string; authorRole: string | null; quote: string; rating: number | null; image: string | null }[];
}) {
  if (testimonials.length === 0) return null;
  return (
    <section style={{ background: VAULT.bg, borderTop: `1px solid ${VAULT.line}`, padding: '36px 28px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: VAULT.gold, margin: '0 0 16px' }}>From authors using AuthorLoft</p>
        {/* auto-fill (not auto-fit): a single testimonial stays card-sized instead of stretching across the page */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {testimonials.map((t) => (
            <figure key={t.id} style={{ margin: 0, padding: '16px 20px', borderRadius: 12, border: `1px solid ${VAULT.line}`, background: VAULT.surf }}>
              <blockquote
                style={{ margin: '0 0 12px', fontSize: '0.95rem', lineHeight: 1.55, color: VAULT.ink }}
                dangerouslySetInnerHTML={{ __html: quoteHtml(t.quote) }}
              />
              <figcaption style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {t.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.image} alt={`${t.authorName}`} width={36} height={36} loading="lazy" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                )}
                <span style={{ fontSize: 13, color: VAULT.mute }}>
                  <span style={{ fontWeight: 600, color: VAULT.ink }}>{t.authorName}</span>
                  {t.authorRole ? ` · ${t.authorRole}` : ''}
                </span>
                {t.rating ? (
                  <span aria-label={`${t.rating} out of 5 stars`} style={{ marginLeft: 'auto', color: VAULT.gold, letterSpacing: 1, fontSize: '0.85rem' }}>
                    {'★'.repeat(t.rating)}{'☆'.repeat(5 - t.rating)}
                  </span>
                ) : null}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

const MIN_LAUNCHED_AUTHORS_TO_SHOW = 5;

function LaunchedAuthorsProof({
  count,
  authors,
  platformDomain,
}: {
  count: number;
  authors: { id: string; slug: string; displayName: string | null; name: string; profileImageUrl: string | null; customDomain: string | null }[];
  platformDomain: string;
}) {
  if (count < MIN_LAUNCHED_AUTHORS_TO_SHOW) return null;
  const faces = authors.filter((a) => a.profileImageUrl).slice(0, 8);
  return (
    <section style={{ background: VAULT.bg, borderTop: `1px solid ${VAULT.line}`, padding: '36px 28px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '16px 28px' }}>
        <p style={{ margin: 0, fontFamily: VAULT.fontDisplay, fontStyle: 'italic', fontSize: '1.4rem', color: VAULT.ink }}>
          {count} creators have launched a site on AuthorLoft.
        </p>
        {faces.length > 0 && (
          <div style={{ display: 'flex' }}>
            {faces.map((a, i) => {
              const href = a.customDomain ? `https://${a.customDomain}` : `https://${a.slug}.${platformDomain}`;
              const label = a.displayName || a.name;
              return (
                <a key={a.id} href={href} target="_blank" rel="noopener noreferrer" title={label} aria-label={`${label}'s site`} style={{ marginLeft: i === 0 ? 0 : -10 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.profileImageUrl as string} alt={label} width={44} height={44} loading="lazy" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${VAULT.bg}` }} />
                </a>
              );
            })}
          </div>
        )}
        <Link href="/bookstore" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: VAULT.gold, fontWeight: 600, textDecoration: 'none' }}>
          See their sites →
        </Link>
      </div>
    </section>
  );
}

function NewPlatformSection() {
  const points = [
    { head: 'Build it all before you pay.', body: 'The Free plan needs no credit card, so you can set up your site and see it working first.' },
    { head: '30-day money-back guarantee.', body: 'On your first paid payment, if Standard or Premium is not for you.' },
    { head: 'Your readers stay yours.', body: 'Your email list is exportable anytime, and nobody can rent it back to you.' },
    { head: 'Sales go straight to you.', body: 'You connect your own Stripe account, so payments reach you directly and we take no cut.' },
    { head: 'Cancel and keep your work.', body: 'If you cancel, your account moves to the Free plan and your content is kept.' },
  ];
  return (
    <section style={{ background: VAULT.surf, borderTop: `1px solid ${VAULT.line}`, padding: '64px 28px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: VAULT.gold, margin: '0 0 14px' }}>Is it safe to start here?</p>
        <h2 style={{ fontFamily: VAULT.fontDisplay, fontSize: 'clamp(1.85rem, 3vw, 2.8rem)', fontWeight: 600, lineHeight: 1.12, fontStyle: 'italic', color: VAULT.ink, margin: '0 0 12px', letterSpacing: '-0.01em' }}>
          AuthorLoft is a new platform. Here&apos;s what protects you.
        </h2>
        <p style={{ color: VAULT.mute, fontSize: '1.0625rem', maxWidth: 600, margin: '0 0 32px', lineHeight: 1.7 }}>
          You should not have to take our word for it, so these are the terms you can check for yourself.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20 }}>
          {points.map((p) => (
            <div key={p.head} style={{ padding: '18px 20px', borderRadius: 12, border: `1px solid ${VAULT.line}`, background: VAULT.bg }}>
              <p style={{ fontWeight: 600, color: VAULT.ink, margin: '0 0 6px', fontSize: '0.975rem' }}>{p.head}</p>
              <p style={{ color: VAULT.mute, margin: 0, fontSize: '0.9rem', lineHeight: 1.6 }}>{p.body}</p>
            </div>
          ))}
        </div>
        <p style={{ marginTop: 24, fontSize: '0.9rem' }}>
          <Link href="/news" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: VAULT.gold, fontWeight: 600, textDecoration: 'none' }}>See what we&apos;ve shipped lately →</Link>
        </p>
      </div>
    </section>
  );
}

function NotForSection() {
  const items = [
    'You want a marketplace that sends you readers. AuthorLoft gives you the storefront and the list; you bring the audience.',
    'You want your audio files hosted and streamed here. Music on AuthorLoft is links to where it already lives.',
    'You only need a newsletter tool and nothing else.',
  ];
  return (
    <section style={{ background: VAULT.bg, borderTop: `1px solid ${VAULT.line}`, padding: '56px 28px' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: VAULT.gold, margin: '0 0 14px' }}>Honest fit check</p>
        <h2 style={{ fontFamily: VAULT.fontDisplay, fontSize: 'clamp(1.6rem, 2.6vw, 2.2rem)', fontWeight: 600, lineHeight: 1.15, fontStyle: 'italic', color: VAULT.ink, margin: '0 0 20px', letterSpacing: '-0.01em' }}>
          Probably not the right fit if&hellip;
        </h2>
        <ul style={{ margin: 0, paddingLeft: 20, color: VAULT.mute, fontSize: '1rem', lineHeight: 1.7 }}>
          {items.map((t) => (<li key={t} style={{ marginBottom: 8 }}>{t}</li>))}
        </ul>
      </div>
    </section>
  );
}

function NewsletterMidSection() {
  return (
    <section style={{ background: '#f5f0e8', borderTop: '1px solid #d8ceb8', borderBottom: '1px solid #d8ceb8', padding: '64px 0' }}>
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 28px' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: VAULT.goldMuted, marginBottom: 14 }}>The Indie Author Playbook</p>
        <h2 style={{ fontFamily: VAULT.fontDisplay, fontSize: 'clamp(1.85rem, 3vw, 2.8rem)', fontWeight: 600, lineHeight: 1.12, fontStyle: 'italic', color: '#1a1008', marginBottom: 14, letterSpacing: '-0.01em' }}>
          Grow your readership without losing the readers you already have.
        </h2>
        <p style={{ color: '#5a4a38', fontSize: '1.0625rem', marginBottom: 36, maxWidth: 480, lineHeight: 1.68 }}>
          One practical tactic a week on direct sales, email, and reader growth for independent authors. Unsubscribe anytime.
        </p>
        <div style={{ maxWidth: 460 }}>
          <NewsSubscribeForm source="home" variant="box" />
        </div>
      </div>
    </section>
  );
}

function FooterCTA() {
  return (
    <section style={{ padding: '80px 0', position: 'relative', overflow: 'hidden', background: VAULT.bg }}>
      {/* Glow */}
      <div style={{ position: 'absolute', top: -80, left: '6%', width: 640, height: 380, background: 'radial-gradient(ellipse at center, rgba(214,169,74,0.1) 0%, transparent 68%)', pointerEvents: 'none' }} />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 28px', position: 'relative' }}>
        <h2 style={{ fontFamily: VAULT.fontDisplay, fontSize: 'clamp(2.2rem, 5.5vw, 4.5rem)', fontWeight: 600, lineHeight: 1.08, fontStyle: 'italic', color: VAULT.ink, marginBottom: 18, letterSpacing: '-0.01em' }}>
          Your audience<br />is waiting.
        </h2>
        <p style={{ fontSize: '1.125rem', color: VAULT.mute, marginBottom: 32, maxWidth: 460, lineHeight: 1.7 }}>
          Every sale through a middleman is a reader you&apos;ll never reach again. Start free today and keep what you build.
        </p>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 24 }}>
          <Link href="/register" className="rdh-btn-primary" style={{ display: 'inline-block', textDecoration: 'none', borderRadius: VAULT.radius, fontWeight: 600, fontSize: '0.9375rem', lineHeight: 1, background: VAULT.gold, color: VAULT.bg, padding: '15px 32px' }}>
            Start your business, free →
          </Link>
          <Link href="/bookstore" className="rdh-btn-ghost" style={{ display: 'inline-block', textDecoration: 'none', borderRadius: VAULT.radius, fontWeight: 600, fontSize: '0.9375rem', lineHeight: 1, color: VAULT.ink, border: `1px solid ${VAULT.line}`, padding: '14px 28px', background: 'transparent' }}>
            Browse the bookstore
          </Link>
        </div>
        <p style={{ fontSize: '0.8125rem', color: VAULT.mute }}>No credit card. No lock-in. No middleman.</p>
      </div>
    </section>
  );
}
