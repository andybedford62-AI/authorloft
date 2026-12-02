import { NextRequest, NextResponse } from "next/server";
import { shippingFromSession } from "@/lib/shipping-address";
import { stripe } from "@/lib/stripe";
import { capturePostHog } from "@/lib/posthog";
import { analytics } from "@heycatch/sdk";
import { prisma } from "@/lib/db";
import { generateDownloadExpiry } from "@/lib/stripe";
import { getBuyerThankYou, sendOrderConfirmationEmail, sendSaleNotificationEmail, sendRenewalReminderEmail, sendSubscriptionWelcomeEmail, sendPaymentFailedEmail, sendBelowMinimumPricingAlert, sendCourseAccessEmail, sendCourseSaleNotificationEmail } from "@/lib/mailer";
import { isThemeAllowed, BASE_THEME_IDS } from "@/lib/themes";
import { getAuthorQualifiesForMusicPalette } from "@/lib/author-queries";
import { reconcileAuthor } from "@/lib/plan-downgrade";
import { TRIAL_CLEARED } from "@/lib/trial";

analytics.init({ projectKey: "hck_pk_o2i_fmXp33LBPS7Uxg7-bNUyqe3035U5" });

/**
 * Starts/clears the plan-downgrade grace period and restores plan-hidden content
 * right after a plan change, so cancellations and upgrades take effect now rather
 * than at the next daily cron. Best-effort: never fail the webhook over it (the
 * daily cron reconciles anyway).
 */
async function reconcilePlanChange(authorIds: string[]) {
  await Promise.all(
    authorIds.map((id) =>
      reconcileAuthor(id).catch((e) => console.error(`[stripe webhook] plan reconcile failed for ${id}:`, e)),
    ),
  );
}

/**
 * Reverts the author's theme if their new plan no longer allows the current one.
 * - Genre palette on Standard → revert to baseTheme (last used base theme)
 * - Any non-Modern-Minimal on Free → force Modern Minimal
 */
async function revertThemeOnDowngrade(authorId: string, newPlanTier: string) {
  const author = await prisma.author.findUnique({
    where:  { id: authorId },
    select: { siteTheme: true, baseTheme: true },
  });
  if (!author) return;

  const hasMusicContent = await getAuthorQualifiesForMusicPalette(authorId, author.siteTheme, newPlanTier);
  if (isThemeAllowed(author.siteTheme, newPlanTier, { hasMusicContent })) return; // already valid

  // Determine the revert target
  // Note: STANDARD now allows all themes incl. genre palettes, so only FREE triggers a revert.
  let revertTo: string;
  if (newPlanTier === "FREE") {
    revertTo = "modern-minimal";
  } else {
    // STANDARD allows all themes — fall back to saved baseTheme just in case
    const candidateBase = author.baseTheme ?? "classic-literary";
    revertTo = BASE_THEME_IDS.includes(candidateBase as any) ? candidateBase : "classic-literary";
  }

  await prisma.author.update({
    where: { id: authorId },
    data:  { siteTheme: revertTo },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  // Two Stripe endpoints point here, each with its own signing secret: the platform
  // account (plans, destination charges) and "events on connected accounts" (direct
  // charges on authors' own Stripe accounts).
  const secrets = [process.env.STRIPE_WEBHOOK_SECRET, process.env.STRIPE_CONNECT_WEBHOOK_SECRET]
    .filter((s): s is string => !!s);
  let event: ReturnType<typeof stripe.webhooks.constructEvent> | undefined;
  for (const secret of secrets) {
    try {
      event = stripe.webhooks.constructEvent(body, sig, secret);
      break;
    } catch {
      // try the next secret
    }
  }
  if (!event) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  // Deduplicate — Stripe retries on any non-2xx, so guard against double-processing
  try {
    await prisma.stripeEvent.create({ data: { id: event.id } });
  } catch {
    // Unique constraint violation = already processed
    return NextResponse.json({ received: true });
  }

  // Events from an author's own Stripe account (event.account is set) are only
  // trusted to complete a sale of that author's. The author controls that account,
  // so they could otherwise forge e.g. a plan_subscription session for themselves.
  if (event.account) {
    const connectSession = event.data.object as any;
    const purchaseTypes = ["book_purchase", "bundle_purchase", "course_purchase"];
    const ownOrder =
      event.type === "checkout.session.completed" && purchaseTypes.includes(connectSession.metadata?.type)
        ? await prisma.order.findFirst({
            where: { stripeSessionId: connectSession.id, author: { stripeConnectAccountId: event.account } },
            select: { id: true },
          })
        : null;
    if (!ownOrder) return NextResponse.json({ received: true });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as any;
      const { type, saleItemId } = session.metadata ?? {};

      if (type === "book_purchase") {
        // Find the pending order by Stripe session ID
        const order = await prisma.order.findFirst({
          where: { stripeSessionId: session.id },
          include: { items: true },
        });

        if (order) {
          const customerEmail = session.customer_email ?? session.customer_details?.email ?? "";
          const customerName  = session.customer_details?.name ?? undefined;
          const hasBelowMinimumPricing = session.metadata?.hasBelowMinimumPricing === "true";
          const shipping = shippingFromSession(session);

          // Mark order complete and record customer email + payment intent
          await prisma.order.update({
            where: { id: order.id },
            data: {
              status: "COMPLETED",
              customerEmail,
              customerName,
              stripePaymentIntentId: session.payment_intent,
              ...(shipping && { shippingAddress: shipping }),
              shippingCents: session.total_details?.amount_shipping ?? 0,
            },
          });

          // Attributed to the selling author — buyers have no account of their own
          await analytics.trackEvent(
            "book_sale_completed",
            { total_cents: order.totalCents },
            { userId: order.authorId },
          );

          // Increment discount code usage count if one was applied
          if (order.discountCodeId) {
            await prisma.discountCode.update({
              where: { id: order.discountCodeId },
              data: { usesCount: { increment: 1 } },
            }).catch((err) => console.error("[webhook] discountCode increment error:", err));
          }

          // Affiliate referral attribution — credit the referrer for this sale
          const { affiliateBookId, affiliateRefCode } = session.metadata ?? {};
          if (affiliateBookId && affiliateRefCode) {
            const referredItems = order.items.filter((it) => it.bookId === affiliateBookId);
            const itemsTotalCents = referredItems.reduce((sum, it) => sum + it.priceCents, 0);
            if (itemsTotalCents > 0) {
              const book = await prisma.book.findUnique({
                where: { id: affiliateBookId },
                select: { affiliateEnabled: true, affiliateCommissionPercent: true },
              });
              if (book?.affiliateEnabled) {
                const earningsCents = Math.round(itemsTotalCents * (book.affiliateCommissionPercent / 100));
                await prisma.affiliateReferral.upsert({
                  where: { bookId_refCode: { bookId: affiliateBookId, refCode: affiliateRefCode } },
                  create: { bookId: affiliateBookId, refCode: affiliateRefCode, saleCount: 1, earningsCents },
                  update: { saleCount: { increment: 1 }, earningsCents: { increment: earningsCents } },
                }).catch((err) => console.error("[webhook] affiliateReferral upsert error:", err));
              }
            }
          }

          // Set download expiry and ensure fileKey is populated on each item.
          // Pre-fetch all missing sale items in one query to avoid N+1.
          const expiry = generateDownloadExpiry(168);
          const missingSaleItemIds = [
            ...new Set(
              order.items
                .filter((item) => !item.fileKey && (saleItemId || item.saleItemId))
                .map((item) => item.saleItemId ?? saleItemId)
                .filter(Boolean) as string[]
            ),
          ];
          const saleItemFileKeys = new Map<string, string | null>();
          if (missingSaleItemIds.length > 0) {
            const fetched = await prisma.bookDirectSaleItem.findMany({
              where:  { id: { in: missingSaleItemIds } },
              select: { id: true, fileKey: true },
            });
            for (const si of fetched) saleItemFileKeys.set(si.id, si.fileKey);
          }

          await Promise.all(
            order.items.map((item) => {
              let fileKey = item.fileKey;
              if (!fileKey && (saleItemId || item.saleItemId)) {
                const sid = item.saleItemId ?? saleItemId;
                fileKey = saleItemFileKeys.get(sid!) ?? null;
              }
              return prisma.orderItem.update({
                where: { id: item.id },
                data: {
                  downloadExpiry: expiry,
                  ...(fileKey && !item.fileKey ? { fileKey } : {}),
                },
              });
            })
          );

          // Send purchase confirmation email with download link(s)
          if (customerEmail) {
            // Load the full order items with book + author + saleItem details for the email
            const fullItems = await prisma.orderItem.findMany({
              where: { orderId: order.id },
              select: {
                downloadToken: true,
                priceCents: true,
                saleItem: { select: { label: true, format: true } },
                book: {
                  select: {
                    title: true,
                    author: {
                      select: {
                        id: true,
                        displayName: true,
                        name: true,
                        slug: true,
                        email: true,
                      },
                    },
                  },
                },
              },
            });

            const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";

            // 1. Single order confirmation email for buyer (all items together)
            const orderItemsForEmail = fullItems.map((fi) => ({
              bookTitle: fi.book?.title ?? "Your purchase",
              itemLabel: fi.saleItem?.label ?? "eBook",
              downloadUrl: `https://${fi.book?.author.slug ?? "unknown"}.${platformDomain}/api/orders/download/${fi.downloadToken}`,
              authorName: fi.book?.author.displayName || fi.book?.author.name || "Author",
              authorSlug: fi.book?.author.slug ?? "",
              priceCents: fi.priceCents,
              isPrint: fi.saleItem?.format === "PRINT",
            }));

            const totalCents = fullItems.reduce((sum, item) => sum + item.priceCents, 0);
            const discountCents = order.discountCodeId ? (order.items[0]?.priceCents ?? 0) * fullItems.length - totalCents : 0; // Approximate discount

            const thankYou = await getBuyerThankYou(order.authorId);
            sendOrderConfirmationEmail({
              to: customerEmail,
              customerName,
              items: orderItemsForEmail,
              totalCents,
              discountCents: Math.max(0, discountCents),
              downloadExpiry: expiry,
              orderId: order.id,
              ...thankYou,
            }).catch((e) => console.error("[webhook] Failed to send buyer email:", e));

            // 2. Per-author sale notifications (each author gets notified of their sale immediately)
            for (const fi of fullItems) {
              if (!fi.book) continue;
              const authorEmail = fi.book.author.email;
              const authorName = fi.book.author.displayName || fi.book.author.name;

              // Save the buyer as a subscriber for the author's newsletter/correspondence,
              // same as a free reader-magnet download already does.
              prisma.subscriber.upsert({
                where: { authorId_email: { authorId: fi.book.author.id, email: customerEmail } },
                update: { name: customerName },
                create: { authorId: fi.book.author.id, email: customerEmail, name: customerName, isConfirmed: true },
              }).catch((e) => console.error("[webhook] Failed to upsert subscriber:", e));

              sendSaleNotificationEmail({
                to:            authorEmail,
                authorName,
                customerEmail,
                customerName,
                bookTitle:     fi.book.title,
                itemLabel:     fi.saleItem?.label ?? "eBook",
                priceCents:    fi.priceCents,
                orderId:       order.id,
                ...(fi.saleItem?.format === "PRINT" && shipping && { shippingAddress: shipping }),
              }).catch((e) => console.error("[webhook] Failed to send author notification:", e));

              // 3. If below-minimum pricing was applied, send alert to author
              if (hasBelowMinimumPricing && fi.priceCents >= 50) {
                // Only alert if the final charged price is actually >= $0.50 (valid sale)
                // This indicates the original price was < $0.50 and was bumped up
                sendBelowMinimumPricingAlert({
                  to:                 authorEmail,
                  authorName,
                  bookTitle:          fi.book.title,
                  itemLabel:          fi.saleItem?.label ?? "eBook",
                  originalPriceCents: order.items.length > 0 ? order.items[0].priceCents : fi.priceCents,
                  chargedCents:       fi.priceCents,
                  orderId:            order.id,
                }).catch((e) => console.error("[webhook] Failed to send pricing alert:", e));
              }
            }
          }
        }
      }

      if (type === "bundle_purchase") {
        const order = await prisma.order.findFirst({
          where: { stripeSessionId: session.id },
          include: { items: true },
        });

        if (order) {
          const customerEmail = session.customer_email ?? session.customer_details?.email ?? "";
          const customerName  = session.customer_details?.name ?? undefined;
          const shipping = shippingFromSession(session);

          await prisma.order.update({
            where: { id: order.id },
            data: { status: "COMPLETED", customerEmail, customerName, stripePaymentIntentId: session.payment_intent, ...(shipping && { shippingAddress: shipping }), shippingCents: session.total_details?.amount_shipping ?? 0 },
          });

          // Attributed to the selling author — buyers have no account of their own
          await analytics.trackEvent(
            "bundle_sale_completed",
            { total_cents: order.totalCents },
            { userId: order.authorId },
          );

          // Increment discount code usage count if one was applied
          if (order.discountCodeId) {
            await prisma.discountCode.update({
              where: { id: order.discountCodeId },
              data: { usesCount: { increment: 1 } },
            }).catch((err) => console.error("[webhook] discountCode increment error:", err));
          }

          const expiry = generateDownloadExpiry(168);
          const missingSaleItemIds = [
            ...new Set(
              order.items
                .filter((item) => !item.fileKey && item.saleItemId)
                .map((item) => item.saleItemId!)
                .filter(Boolean)
            ),
          ];
          const saleItemFileKeys = new Map<string, string | null>();
          if (missingSaleItemIds.length > 0) {
            const fetched = await prisma.bookDirectSaleItem.findMany({
              where: { id: { in: missingSaleItemIds } },
              select: { id: true, fileKey: true },
            });
            for (const si of fetched) saleItemFileKeys.set(si.id, si.fileKey);
          }

          await Promise.all(
            order.items.map((item) => {
              let fileKey = item.fileKey;
              if (!fileKey && item.saleItemId) {
                fileKey = saleItemFileKeys.get(item.saleItemId) ?? null;
              }
              return prisma.orderItem.update({
                where: { id: item.id },
                data: { downloadExpiry: expiry, ...(fileKey && !item.fileKey ? { fileKey } : {}) },
              });
            })
          );

          if (customerEmail) {
            const fullItems = await prisma.orderItem.findMany({
              where: { orderId: order.id },
              select: {
                downloadToken: true, priceCents: true,
                saleItem: { select: { label: true, format: true } },
                book: { select: { title: true, author: { select: { id: true, displayName: true, name: true, slug: true, email: true } } } },
              },
            });

            const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
            const orderItemsForEmail = fullItems.map((fi) => ({
              bookTitle: fi.book?.title ?? "Your purchase",
              itemLabel: fi.saleItem?.label ?? "eBook",
              downloadUrl: `https://${fi.book?.author.slug ?? "unknown"}.${platformDomain}/api/orders/download/${fi.downloadToken}`,
              authorName: fi.book?.author.displayName || fi.book?.author.name || "Author",
              authorSlug: fi.book?.author.slug ?? "",
              priceCents: fi.priceCents,
              isPrint: fi.saleItem?.format === "PRINT",
            }));

            const totalCents = fullItems.reduce((sum, item) => sum + item.priceCents, 0);
            const thankYou = await getBuyerThankYou(order.authorId);
            sendOrderConfirmationEmail({
              to: customerEmail, customerName, items: orderItemsForEmail, totalCents,
              discountCents: order.discountCents, downloadExpiry: expiry, orderId: order.id,
              ...thankYou,
            }).catch((e) => console.error("[webhook] Failed to send bundle buyer email:", e));

            for (const fi of fullItems) {
              if (!fi.book) continue;

              // Save the buyer as a subscriber for the author's newsletter/correspondence,
              // same as book_purchase and course_purchase already do.
              prisma.subscriber.upsert({
                where: { authorId_email: { authorId: fi.book.author.id, email: customerEmail } },
                update: { name: customerName },
                create: { authorId: fi.book.author.id, email: customerEmail, name: customerName, isConfirmed: true },
              }).catch((e) => console.error("[webhook] Failed to upsert subscriber:", e));

              sendSaleNotificationEmail({
                to: fi.book.author.email,
                authorName: fi.book.author.displayName || fi.book.author.name,
                customerEmail, customerName,
                bookTitle: fi.book.title,
                itemLabel: fi.saleItem?.label ?? "Bundle item",
                priceCents: fi.priceCents,
                orderId: order.id,
                ...(fi.saleItem?.format === "PRINT" && shipping && { shippingAddress: shipping }),
              }).catch((e) => console.error("[webhook] Failed to send bundle author notification:", e));
            }
          }
        }
      }

      if (type === "course_purchase") {
        const order = await prisma.order.findFirst({
          where: { stripeSessionId: session.id },
          include: { items: true },
        });

        if (order) {
          const customerEmail = session.customer_email ?? session.customer_details?.email ?? "";
          const customerName  = session.customer_details?.name ?? undefined;
          const courseId       = session.metadata?.courseId;

          await prisma.order.update({
            where: { id: order.id },
            data: { status: "COMPLETED", customerEmail, customerName, stripePaymentIntentId: session.payment_intent },
          });

          // Attributed to the selling author — buyers have no account of their own
          await analytics.trackEvent(
            "course_sale_completed",
            { total_cents: order.totalCents },
            { userId: order.authorId },
          );

          // Increment discount code usage count if one was applied
          if (order.discountCodeId) {
            await prisma.discountCode.update({
              where: { id: order.discountCodeId },
              data: { usesCount: { increment: 1 } },
            }).catch((err) => console.error("[webhook] discountCode increment error:", err));
          }

          if (courseId && customerEmail) {
            const enrollment = await prisma.courseEnrollment.upsert({
              where: { courseId_customerEmail: { courseId, customerEmail } },
              create: { courseId, customerEmail, customerName, orderId: order.id },
              update: { customerName, orderId: order.id },
              select: { accessToken: true },
            });

            const course = await prisma.course.findUnique({
              where: { id: courseId },
              select: { title: true, slug: true, priceCents: true, author: { select: { id: true, slug: true, displayName: true, name: true, email: true } } },
            });

            if (course) {
              const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
              const accessUrl = `https://${course.author.slug}.${platformDomain}/courses/${course.slug}/learn?token=${enrollment.accessToken}`;
              const authorName = course.author.displayName || course.author.name || "Author";

              const thankYou = await getBuyerThankYou(course.author.id);
              sendCourseAccessEmail({
                to: customerEmail,
                customerName,
                courseTitle: course.title,
                authorName,
                accessUrl,
                isPaid: true,
                priceCents: order.totalCents,
                ...thankYou,
              }).catch((e) => console.error("[webhook] Failed to send course access email:", e));

              // Save the buyer as a subscriber, same as a paid book purchase now does.
              prisma.subscriber.upsert({
                where: { authorId_email: { authorId: course.author.id, email: customerEmail } },
                update: { name: customerName },
                create: { authorId: course.author.id, email: customerEmail, name: customerName, isConfirmed: true },
              }).catch((e) => console.error("[webhook] Failed to upsert subscriber:", e));

              // Notify the author someone purchased their course, same as a book sale does.
              sendCourseSaleNotificationEmail({
                to: course.author.email,
                authorName,
                customerEmail,
                customerName,
                courseTitle: course.title,
                priceCents: order.totalCents,
                orderId: order.id,
              }).catch((e) => console.error("[webhook] Failed to send course author notification:", e));
            }
          }
        }
      }

      if (type === "plan_subscription") {
        const { authorId } = session.metadata ?? {};
        if (authorId && session.subscription) {
          // Fetch subscription to get customer ID (may not be in session.customer if auto-created)
          let customerId = session.customer;
          if (!customerId) {
            const stripeSub = await stripe.subscriptions.retrieve(session.subscription);
            customerId = typeof stripeSub.customer === "string" ? stripeSub.customer : stripeSub.customer?.id;
          }

          // Read before the trial is cleared: did they use the Standard-start promo?
          const promoState = await prisma.author.findUnique({
            where:  { id: authorId },
            select: { standardStartUsedAt: true, trialEndsAt: true },
          });

          // Persist the subscription ID and customer ID on the author, and end
          // any trial: they're paying now, so cron/expire-trials must not move
          // them to Free on the old trial end date.
          await prisma.author.update({
            where: { id: authorId },
            data: {
              stripeSubscriptionId: session.subscription,
              ...(customerId ? { stripeCustomerId: customerId } : {}),
              ...TRIAL_CLEARED,
            },
          });
          if (promoState?.standardStartUsedAt) {
            capturePostHog(authorId, "standard_start_converted", {
              during_period: !!promoState.trialEndsAt && promoState.trialEndsAt > new Date(),
            });
          }

          // Fetch full subscription from Stripe to get billing period + plan
          try {
            const stripeSub = await stripe.subscriptions.retrieve(session.subscription);
            const priceId   = stripeSub.items.data[0]?.price?.id;
            const plan      = priceId
              ? await prisma.plan.findFirst({
                  where:  { OR: [{ stripePriceId: priceId }, { stripePriceIdMonthly: priceId }, { stripePriceIdAnnual: priceId }] },
                  select: { id: true },
                })
              : null;

            const sub = stripeSub as any;
            const periodStart = sub.current_period_start
              ? new Date(sub.current_period_start * 1000) : null;
            const periodEnd   = sub.current_period_end
              ? new Date(sub.current_period_end * 1000) : null;
            const interval    = stripeSub.items.data[0]?.price?.recurring?.interval === "year"
              ? "annual" : "monthly";

            if (plan) {
              await prisma.authorSubscription.upsert({
                where:  { authorId },
                create: {
                  authorId,
                  planId:             plan.id,
                  status:             "active",
                  billingInterval:    interval,
                  currentPeriodStart: periodStart,
                  currentPeriodEnd:   periodEnd,
                },
                update: {
                  planId:               plan.id,
                  status:               "active",
                  billingInterval:      interval,
                  currentPeriodStart:   periodStart,
                  currentPeriodEnd:     periodEnd,
                  renewalReminderSentAt: null,
                },
              });

              // Also update Author.planId to the new plan
              await prisma.author.update({
                where: { id: authorId },
                data:  { planId: plan.id },
              });
              // Resubscribed: end any grace period and restore content the old downgrade hid.
              await reconcilePlanChange([authorId]);

              // Send welcome email — fetch author + plan in parallel
              const [authorRecord, planRecord] = await Promise.all([
                prisma.author.findUnique({
                  where:  { id: authorId },
                  select: { email: true, name: true, displayName: true },
                }),
                prisma.plan.findUnique({
                  where:  { id: plan.id },
                  select: { name: true, monthlyPriceCents: true, annualPriceCents: true },
                }),
              ]);

              // Analytics: track plan upgrade (fires after planRecord is available)
              capturePostHog(authorId, "upgraded_to_paid", {
                plan:     planRecord?.name ?? "paid",
                interval,
              });
              await analytics.trackEvent(
                "subscription_started",
                { plan: planRecord?.name ?? "paid", interval },
                { userId: authorId },
              );

              if (authorRecord && planRecord) {
                const amountCents = interval === "annual"
                  ? planRecord.annualPriceCents
                  : planRecord.monthlyPriceCents;
                sendSubscriptionWelcomeEmail({
                  to:             authorRecord.email,
                  authorName:     authorRecord.displayName || authorRecord.name,
                  planName:       planRecord.name,
                  billingInterval: interval,
                  amountCents,
                }).catch((e) => console.error("[webhook] Failed to send welcome email:", e));
              }
            }
          } catch (e) {
            console.error("[webhook] Failed to upsert AuthorSubscription:", e);
          }
        }
      }
      break;
    }

    case "customer.subscription.deleted": {
      // Subscription cancelled — downgrade author to Free plan
      const subscription = event.data.object as any;
      const affected = await prisma.author.findMany({
        where:  { stripeSubscriptionId: subscription.id },
        select: { id: true },
      });
      await prisma.author.updateMany({
        where: { stripeSubscriptionId: subscription.id },
        data:  { planId: null, heroLayout: "portrait" }, // revert to free defaults
      });
      // Remove AuthorSubscription rows in one batch, then revert themes in parallel
      await prisma.authorSubscription.deleteMany({
        where: { authorId: { in: affected.map((a) => a.id) } },
      });
      await Promise.all(affected.map((a) => revertThemeOnDowngrade(a.id, "FREE")));
      await reconcilePlanChange(affected.map((a) => a.id));
      for (const a of affected) {
        await analytics.trackEvent("subscription_canceled", {}, { userId: a.id });
      }
      break;
    }

    case "customer.subscription.updated": {
      // Plan change — check if the new plan is a downgrade and revert theme if needed
      const subscription = event.data.object as any;
      const newPriceId   = subscription.items?.data?.[0]?.price?.id as string | undefined;

      // Persist billing period and reset reminder flag so the next cycle sends a fresh email
      const periodEnd = subscription.current_period_end
        ? new Date(subscription.current_period_end * 1000)
        : undefined;
      if (periodEnd) {
        await prisma.authorSubscription.updateMany({
          where: {
            author: { stripeSubscriptionId: subscription.id },
          },
          data: {
            currentPeriodEnd:      periodEnd,
            currentPeriodStart:    subscription.current_period_start
              ? new Date(subscription.current_period_start * 1000)
              : undefined,
            renewalReminderSentAt: null,
          },
        });
      }

      if (newPriceId) {
        const newPlan = await prisma.plan.findFirst({
          where:  { OR: [{ stripePriceId: newPriceId }, { stripePriceIdMonthly: newPriceId }, { stripePriceIdAnnual: newPriceId }] },
          select: { id: true, tier: true },
        });
        if (newPlan) {
          const affected = await prisma.author.findMany({
            where:  { stripeSubscriptionId: subscription.id },
            select: { id: true },
          });
          await prisma.author.updateMany({
            where: { stripeSubscriptionId: subscription.id },
            data:  { planId: newPlan.id, ...TRIAL_CLEARED }, // a paid plan replaces any trial
          });
          // Keep AuthorSubscription.planId in sync with the new plan (batch + parallel)
          await prisma.authorSubscription.updateMany({
            where: { authorId: { in: affected.map((a) => a.id) } },
            data:  { planId: newPlan.id },
          });
          await Promise.all(affected.map((a) => revertThemeOnDowngrade(a.id, newPlan.tier)));
          await reconcilePlanChange(affected.map((a) => a.id));
        }
      }
      break;
    }

    case "invoice.upcoming": {
      // Stripe fires this ~30 days before renewal — send one reminder email per cycle
      const invoice      = event.data.object as any;
      const subId        = invoice.subscription as string | undefined;
      if (!subId) break;

      const author = await prisma.author.findFirst({
        where:  { stripeSubscriptionId: subId },
        select: { id: true, email: true, name: true, displayName: true },
      });
      if (!author) break;

      const sub = await prisma.authorSubscription.findUnique({
        where:  { authorId: author.id },
        select: { renewalReminderSentAt: true, currentPeriodEnd: true },
      });
      if (!sub || sub.renewalReminderSentAt) break; // already sent this cycle

      const renewalDate = sub.currentPeriodEnd
        ?? (invoice.period_end ? new Date(invoice.period_end * 1000) : null);
      const amountCents = invoice.amount_due as number ?? 0;

      sendRenewalReminderEmail({
        to:          author.email,
        authorName:  author.displayName || author.name,
        renewalDate: renewalDate ?? new Date(),
        amountCents,
      }).catch((e) => console.error("[webhook] Failed to send renewal reminder:", e));

      await prisma.authorSubscription.update({
        where: { authorId: author.id },
        data:  { renewalReminderSentAt: new Date() },
      });
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as any;
      const subId   = invoice.subscription as string | undefined;
      if (!subId) break;

      const author = await prisma.author.findFirst({
        where:  { stripeSubscriptionId: subId },
        select: { email: true, name: true, displayName: true },
      });
      if (!author) break;

      const amountCents = invoice.amount_due as number ?? 0;
      const nextRetry   = invoice.next_payment_attempt
        ? new Date(invoice.next_payment_attempt * 1000)
        : null;

      sendPaymentFailedEmail({
        to:          author.email,
        authorName:  author.displayName || author.name,
        amountCents,
        nextRetryDate: nextRetry,
      }).catch((e) => console.error("[webhook] Failed to send payment failed email:", e));
      break;
    }
  }

  return NextResponse.json({ received: true });
}
