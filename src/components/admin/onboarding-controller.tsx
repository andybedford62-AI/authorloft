"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BookOpen, User, ArrowRight, PlayCircle, Mail, Image as ImageIcon, MailCheck } from "lucide-react";
import { OnboardingGuidedModal } from "./onboarding-guided-modal";
import type { SetupEssential, SetupEssentialKey } from "@/lib/setup-status";

const ICONS: Record<SetupEssentialKey, React.ElementType> = {
  email:   MailCheck,
  content: BookOpen,
  bio:     User,
  photo:   ImageIcon,
  contact: Mail,
};

/**
 * Dashboard setup: the first-run setup window (until the first content exists)
 * and one "Finish setting up" card listing only the essentials still missing
 * (src/lib/setup-status.ts). The card goes away by itself once all five are done.
 */
export function OnboardingController({
  authorSlug,
  missing,
  modalAvailable,
  standardUntil = null,
}: {
  authorSlug: string;
  /** Essentials not done yet, in order. */
  missing: SetupEssential[];
  /** The setup window can still open: no book, course or music list yet. */
  modalAvailable: boolean;
  /** Formatted end of the Standard-start period, when the author is in it. */
  standardUntil?: string | null;
}) {
  const [modalOpen, setModalOpen] = useState(false);

  // Scoped per-account (by slug), not global — otherwise dismissing onboarding on
  // one account silently suppresses it for every other account signed into later
  // in the same browser (e.g. testing multiple signups in one Chrome profile).
  const dismissedKey = `al_onboarding_dismissed_${authorSlug}`;

  // Read localStorage only after mount (SSR-safe)
  useEffect(() => {
    if (!modalAvailable) return;
    const dismissed = localStorage.getItem(dismissedKey);
    if (!dismissed) setModalOpen(true);
  }, [dismissedKey, modalAvailable]);

  function handleDismiss() {
    localStorage.setItem(dismissedKey, "1");
    setModalOpen(false);
  }

  return (
    <>
      {modalAvailable && (
        <OnboardingGuidedModal
          show={modalOpen}
          authorSlug={authorSlug}
          standardUntil={standardUntil}
          onDismiss={handleDismiss}
        />
      )}

      {!modalOpen && missing.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h2 className="font-semibold text-blue-900 mb-0.5">Finish setting up your site</h2>
              <p className="text-sm text-blue-700 mb-4">
                {missing.length === 1 ? "One thing left" : `${missing.length} things left`} so visitors see a complete site.
                Everything else on{" "}
                <Link href="/admin/getting-started" className="underline underline-offset-2 hover:text-blue-900">Getting Started</Link>{" "}
                is optional.
              </p>
              <ul className="space-y-2.5">
                {missing.map(({ key, label, hint, href }) => {
                  const Icon = ICONS[key];
                  const row = (
                    <>
                      <div className="w-6 h-6 rounded-full border-2 border-blue-300 flex items-center justify-center flex-shrink-0">
                        <Icon className="h-3 w-3 text-blue-400" />
                      </div>
                      <span className="flex-1">
                        {label}
                        <span className="block text-xs text-blue-700">{hint}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={key}>
                      {href ? (
                        <Link href={href} className="flex items-center gap-3 text-sm text-blue-800 hover:text-blue-900 group">
                          {row}
                          <span className="flex items-center gap-1 text-xs font-medium text-blue-700">
                            Do it <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3 text-sm text-blue-800">{row}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
            {modalAvailable && (
              <button
                onClick={() => setModalOpen(true)}
                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                Resume Setup
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
