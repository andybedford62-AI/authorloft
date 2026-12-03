import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminSessionProvider } from "@/components/admin/session-provider";
import { HeyCatchIdentity } from "@/components/admin/heycatch-identity";
import { ToastProvider } from "@/components/toast-provider";
import { ImpersonationBanner } from "@/components/admin/impersonation-banner";
import { RenewalReminderBanner } from "@/components/admin/renewal-reminder-banner";
import { TrialReminderBanner }   from "@/components/admin/trial-reminder-banner";
import { AnnouncementBanner }    from "@/components/admin/announcement-banner";
import { StandardStartBanner }   from "@/components/admin/standard-start-banner";
import { StandardStartOptInBanner } from "@/components/admin/standard-start-opt-in-banner";
import { offerDisplayName, activeOffer, canStartStandardPeriod, formatOfferDate, periodEndsAt } from "@/lib/standard-start";
import { getAnnouncementForAuthor } from "@/lib/announcements-server";
import { getAdminContentCounts } from "@/lib/admin-content-types-server";
import { CONTENT_TYPES, resolveAdminContentTypes, type ContentType } from "@/lib/admin-content-types";
import { isAuthorSetUp } from "@/lib/setup-status";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const sessionAuthorId = (session.user as any).id as string;
  const isSuperAdmin    = (session.user as any).isSuperAdmin || false;

  // Check for active impersonation (super admins only)
  const cookieStore = await cookies();
  const impersonateCookie = cookieStore.get("al_impersonate");
  const impersonatedId = isSuperAdmin && impersonateCookie?.value
    ? impersonateCookie.value
    : null;

  const effectiveAuthorId = impersonatedId ?? sessionAuthorId;

  // Fetch the effective author's data (impersonated or own)
  const [authorRecord, featureConfig, subscription, systemConfig] = await Promise.all([
    prisma.author.findUnique({
      where:  { id: effectiveAuthorId },
      select: {
        name:             true,
        displayName:      true,
        slug:             true,
        adminTheme:       true,
        termsAcceptedAt:  true,
        isFoundingMember: true,
        plan:             { select: { tier: true } },
        trialEndsAt:      true,
        trialStartsAt:    true,
        standardStartUsedAt: true,
        trialPlan:        { select: { name: true } },
        creatorType:      true,
        adminContentTypes: true,
        // The five setup essentials (src/lib/setup-status.ts)
        emailVerified:    true,
        bio:              true,
        shortBio:         true,
        profileImageUrl:  true,
        logoUrl:          true,
        contactEmail:     true,
      },
    }),
    prisma.planFeatureConfig.findUnique({ where: { id: "singleton" } }),
    prisma.authorSubscription.findUnique({
      where:  { authorId: effectiveAuthorId },
      select: { currentPeriodEnd: true },
    }),
    prisma.systemConfig.findUnique({
      where:  { id: "main" },
      select: { standardStartDays: true, standardStartOfferEndsAt: true, standardStartName: true, standardStartNameEndsAt: true },
    }),
  ]);

  if (!authorRecord) redirect("/login");

  // Gate: new users must accept T&C before accessing any admin page.
  // Impersonated sessions are exempt (super admin already accepted).
  if (!impersonatedId && !authorRecord.termsAcceptedAt) {
    redirect("/accept-terms");
  }

  const authorName   = authorRecord.displayName || authorRecord.name;
  const authorSlug   = authorRecord.slug;
  const planTier     = authorRecord.plan?.tier ?? "FREE";
  const trialEndsAt  = authorRecord.trialEndsAt ?? null;
  const trialPlanName = authorRecord.trialPlan?.name ?? null;
  const isOnTrial    = !!trialEndsAt && trialEndsAt > new Date();
  // Standard-start promotion (e.g. Christmas Special): the trial that started
  // the moment standardStartUsedAt was set is the promo, not a hand-granted trial.
  const isStandardStart = isOnTrial && !!authorRecord.trialStartsAt && !!authorRecord.standardStartUsedAt
    && authorRecord.trialStartsAt.getTime() === authorRecord.standardStartUsedAt.getTime();
  const now = new Date();
  const offerName = offerDisplayName(systemConfig, now);
  const openOffer = activeOffer(systemConfig, now);
  const canOptIn = !!openOffer && !impersonatedId && canStartStandardPeriod({
    planTier, trialEndsAt, standardStartUsedAt: authorRecord.standardStartUsedAt, hasSubscription: !!subscription,
  });
  // A trial switches Author.plan to the trial plan, so planTier is what they can use now.
  const announcement = await getAnnouncementForAuthor(effectiveAuthorId, planTier);
  const featureGates = (featureConfig?.gates as Record<string, string>) ?? {};
  // Menu shows only the content types this author creates. A super admin on
  // their own account sees all; while impersonating, they see the author's menu.
  const contentCounts = await getAdminContentCounts(effectiveAuthorId);
  const contentTypes: ContentType[] = isSuperAdmin && !impersonatedId
    ? [...CONTENT_TYPES]
    : resolveAdminContentTypes({
        creatorType: authorRecord.creatorType,
        chosen:      authorRecord.adminContentTypes,
        counts:      contentCounts,
      });
  // Getting Started leaves the menu once the five essentials are done (also on
  // a super admin's own account; while impersonating, the author's state).
  const setUp = isAuthorSetUp({
    emailVerified:   authorRecord.emailVerified,
    bio:             authorRecord.bio,
    shortBio:        authorRecord.shortBio,
    profileImageUrl: authorRecord.profileImageUrl,
    logoUrl:         authorRecord.logoUrl,
    contactEmail:    authorRecord.contactEmail,
    contentCount:    contentCounts.books + contentCounts.courses + contentCounts.music,
  });
  const adminTheme   = (authorRecord.adminTheme === "dark" ? "dark" : "light") as "dark" | "light";

  const bg = {
    dark:  { outer: "#111827", header: "#1f2937", headerBorder: "#374151" },
    light: { outer: "#faf8f5", header: "#faf8f5", headerBorder: "#ddd6c8" },
  }[adminTheme];

  return (
    <AdminSessionProvider>
      <ToastProvider />
      {/* Never identify as the impersonated author — that would attribute the super admin's activity to them */}
      {!impersonatedId && (
        <HeyCatchIdentity
          id={sessionAuthorId}
          email={session.user.email}
          name={authorName}
          plan={planTier}
        />
      )}
      <div
        data-admin-theme={adminTheme}
        className="flex min-h-screen flex-col"
        style={{ background: bg.outer }}
      >
        {/* Impersonation banner — shown when super admin is acting as another author */}
        {impersonatedId && <ImpersonationBanner authorName={authorName} />}

        {/* Renewal reminder — shown to the author (not during impersonation) */}
        {!impersonatedId && subscription?.currentPeriodEnd && (
          <RenewalReminderBanner currentPeriodEnd={subscription.currentPeriodEnd} />
        )}

        {/* What's new — Super Admin announcement for this plan, until dismissed */}
        {announcement && <AnnouncementBanner announcement={announcement} />}

        {/* Standard-start promotion — in the free period, or offered to a Free author */}
        {isStandardStart && trialEndsAt && (
          <StandardStartBanner offerName={offerName} endsAt={trialEndsAt} />
        )}
        {canOptIn && openOffer && (
          <StandardStartOptInBanner
            offerName={openOffer.name}
            days={openOffer.days}
            endsIfStartedToday={formatOfferDate(periodEndsAt(now, openOffer.days))}
            offerEndsAt={openOffer.offerEndsAt ? formatOfferDate(openOffer.offerEndsAt) : null}
          />
        )}

        {/* Trial reminder — shown when author is on an admin-granted trial */}
        {!impersonatedId && isOnTrial && !isStandardStart && trialEndsAt && trialPlanName && (
          <TrialReminderBanner trialEndsAt={trialEndsAt} planName={trialPlanName} />
        )}

        <AdminShell
          authorName={authorName}
          authorSlug={authorSlug}
          isSuperAdmin={isSuperAdmin}
          isFoundingMember={authorRecord.isFoundingMember}
          planTier={planTier}
          featureGates={featureGates}
          adminTheme={adminTheme}
          contentTypes={contentTypes}
          hideGettingStarted={setUp}
          bg={{ header: bg.header, headerBorder: bg.headerBorder }}
        >
          {children}
        </AdminShell>
      </div>
    </AdminSessionProvider>
  );
}
