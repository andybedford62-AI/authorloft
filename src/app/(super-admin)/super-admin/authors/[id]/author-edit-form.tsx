"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check, Loader2, CheckCircle, AlertTriangle,
  Globe, Mail, User, Shield, ToggleLeft, CreditCard, Bot, RotateCcw, Gift, X, Tag, Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "@/components/admin/rich-text-editor";

type Plan = {
  id: string;
  name: string;
  tier: string;
  monthlyPriceCents: number;
};

type Author = {
  id: string;
  name: string;
  displayName: string | null;
  email: string;
  slug: string;
  customDomain: string | null;
  bio: string | null;
  shortBio: string | null;
  tagline: string | null;
  contactEmail: string | null;
  isActive: boolean;
  isSuperAdmin: boolean;
  hideNextStepsChecklist: boolean;
  isFoundingMember: boolean;
  foundingMemberSince: Date | null;
  planId: string | null;
};

interface Props {
  author: Author;
  plans: Plan[];
  aiUsageCount:   number;
  aiUsageCap:     number;
  aiUsageResetAt: Date | null;
  hasOwnKey:      boolean;
  trialPlanId:      string | null;
  trialStartsAt:    Date | null;
  trialEndsAt:      Date | null;
  assignedCouponId: string | null;
}

function Section({ title, icon: Icon, children }: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
        <Icon className="h-4 w-4 text-gray-400" />
        <h2 className="text-sm font-semibold text-gray-700">{title}</h2>
      </div>
      <div className="px-6 py-5 space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, hint, children }: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

const inputClass =
  "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";

const textareaClass =
  "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none";

export function AuthorEditForm({ author, plans, aiUsageCount, aiUsageCap, aiUsageResetAt, hasOwnKey, trialPlanId, trialStartsAt, trialEndsAt, assignedCouponId: initialCouponId }: Props) {
  const router = useRouter();

  const [form, setForm] = useState({
    name:         author.name,
    displayName:  author.displayName  ?? "",
    email:        author.email,
    slug:         author.slug,
    customDomain: author.customDomain ?? "",
    bio:          author.bio          ?? "",
    shortBio:     author.shortBio     ?? "",
    tagline:      author.tagline      ?? "",
    contactEmail: author.contactEmail ?? "",
    isActive:               author.isActive,
    isSuperAdmin:           author.isSuperAdmin,
    hideNextStepsChecklist: author.hideNextStepsChecklist,
    isFoundingMember:       author.isFoundingMember,
    planId:                 author.planId ?? "",
  });

  const [saving,  setSaving]  = useState(false);
  const [status,  setStatus]  = useState<"idle" | "success" | "error">("idle");
  const [errMsg,  setErrMsg]  = useState("");

  // Founding member — instant PATCH toggle, tracked outside `form` so we can show the "since" date
  const [foundingMemberSince, setFoundingMemberSince] = useState<Date | null>(author.foundingMemberSince);

  // Trial section state
  const [currentTrialPlanId,  setCurrentTrialPlanId]  = useState<string | null>(trialPlanId);
  const [currentTrialEndsAt,  setCurrentTrialEndsAt]  = useState<Date | null>(trialEndsAt ?? null);
  const [trialSelectedPlanId, setTrialSelectedPlanId] = useState<string>(trialPlanId ?? "");
  const [trialDuration,       setTrialDuration]       = useState<number>(3);
  const [trialSaving,         setTrialSaving]         = useState(false);
  const [trialStatus,         setTrialStatus]         = useState<"idle" | "success" | "error">("idle");

  // Coupon section state
  const [assignedCouponId,    setAssignedCouponId]    = useState<string | null>(initialCouponId);
  const [couponInput,         setCouponInput]         = useState("");
  const [couponSaving,        setCouponSaving]        = useState(false);
  const [couponStatus,        setCouponStatus]        = useState<"idle" | "success" | "error">("idle");
  const [couponErrMsg,        setCouponErrMsg]        = useState("");
  const [trialErrMsg,         setTrialErrMsg]         = useState("");

  async function handleSetTrial() {
    if (!trialSelectedPlanId) return;
    setTrialSaving(true);
    setTrialStatus("idle");
    try {
      const res = await fetch(`/api/super-admin/authors/${author.id}/trial`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ planId: trialSelectedPlanId, durationMonths: trialDuration }),
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentTrialPlanId(trialSelectedPlanId);
        setCurrentTrialEndsAt(new Date(data.trialEndsAt));
        setTrialStatus("success");
        setTimeout(() => setTrialStatus("idle"), 4000);
      } else {
        setTrialErrMsg(data.error || "Could not set trial.");
        setTrialStatus("error");
      }
    } catch {
      setTrialErrMsg("Network error.");
      setTrialStatus("error");
    } finally {
      setTrialSaving(false);
    }
  }

  // "Run plan checks now" — runs today's trial-expiry and grace-period jobs for
  // this author only (whatever is already due), without waiting for the nightly crons.
  const [checksRunning, setChecksRunning] = useState(false);
  const [checksResult,  setChecksResult]  = useState<string | null>(null);
  async function handleRunPlanChecks() {
    if (!window.confirm("Run the trial-expiry and plan-limit checks for this author now? Anything already due will happen now (plan change, emails, unpublishing over-limit content).")) return;
    setChecksRunning(true);
    setChecksResult(null);
    try {
      const res  = await fetch(`/api/super-admin/authors/${author.id}/plan-checks`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) { setChecksResult(data.error || "Could not run the checks."); return; }
      const t = data.trial, g = data.grace;
      setChecksResult(
        `Trial: ${t.warned} warning sent, ${t.expired} moved to Free, ${t.clearedPaying} paying returned to plan. ` +
        `Plan limits: ${g.action}${g.emailed ? `, "${g.emailed}" email sent` : ""}, ${g.hidden} unpublished, ${g.restored} restored.`,
      );
      router.refresh();
    } catch {
      setChecksResult("Network error.");
    } finally {
      setChecksRunning(false);
    }
  }

  async function handleClearTrial() {
    setTrialSaving(true);
    setTrialStatus("idle");
    try {
      const res = await fetch(`/api/super-admin/authors/${author.id}/trial`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ planId: null }),
      });
      if (res.ok) {
        setCurrentTrialPlanId(null);
        setCurrentTrialEndsAt(null);
        setTrialSelectedPlanId("");
        setTrialStatus("success");
        setTimeout(() => setTrialStatus("idle"), 4000);
      } else {
        const data = await res.json().catch(() => ({}));
        setTrialErrMsg(data.error || "Could not clear trial.");
        setTrialStatus("error");
      }
    } catch {
      setTrialErrMsg("Network error.");
      setTrialStatus("error");
    } finally {
      setTrialSaving(false);
    }
  }

  // AI Usage section state
  const [aiCap,      setAiCap]      = useState(aiUsageCap);
  const [aiCount,    setAiCount]    = useState(aiUsageCount);
  const [aiResetAt,  setAiResetAt]  = useState<Date | null>(aiUsageResetAt);
  const [aiSaving,   setAiSaving]   = useState(false);
  const [aiStatus,   setAiStatus]   = useState<"idle" | "success" | "error">("idle");
  const [aiErrMsg,   setAiErrMsg]   = useState("");

  async function handleAiSave(opts: { cap?: number; resetCount?: boolean }) {
    setAiSaving(true);
    setAiStatus("idle");
    setAiErrMsg("");
    try {
      const res = await fetch(`/api/super-admin/authors/${author.id}/ai-usage`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          ...(opts.cap !== undefined ? { aiUsageCap: opts.cap } : {}),
          ...(opts.resetCount ? { resetCount: true } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (opts.cap !== undefined) setAiCap(data.aiUsageCap);
        if (opts.resetCount) { setAiCount(0); setAiResetAt(new Date(data.aiUsageResetAt)); }
        setAiStatus("success");
        setTimeout(() => setAiStatus("idle"), 3000);
      } else {
        setAiErrMsg(data.error || "Could not update AI usage.");
        setAiStatus("error");
      }
    } catch {
      setAiErrMsg("Network error.");
      setAiStatus("error");
    } finally {
      setAiSaving(false);
    }
  }

  function set(field: keyof typeof form, value: string | boolean) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setStatus("idle");
  }

  async function handleSave() {
    setSaving(true);
    setStatus("idle");
    setErrMsg("");

    try {
      const res = await fetch(`/api/super-admin/authors/${author.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          displayName:  form.displayName  || null,
          customDomain: form.customDomain || null,
          bio:          form.bio          || null,
          shortBio:     form.shortBio     || null,
          tagline:      form.tagline      || null,
          contactEmail: form.contactEmail || null,
          planId:       form.planId       || null,
        }),
      });

      if (res.ok) {
        router.push("/super-admin/authors");
      } else {
        const d = await res.json().catch(() => ({}));
        setErrMsg(d.error || "Could not save changes.");
        setStatus("error");
      }
    } catch {
      setErrMsg("Something went wrong. Please try again.");
      setStatus("error");
    } finally {
      setSaving(false);
    }
  }

  const TIER_COLORS: Record<string, string> = {
    FREE: "text-gray-500",
    STANDARD: "text-blue-600",
    PREMIUM: "text-purple-600",
  };

  return (
    <div className="space-y-5">

      {/* ── Identity ─────────────────────────────────────────────────── */}
      <Section title="Identity" icon={User}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full name" hint="Legal / account name">
            <input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Display name" hint="Shown publicly on the site (optional)">
            <input
              value={form.displayName}
              onChange={(e) => set("displayName", e.target.value)}
              placeholder="Same as full name if blank"
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Tagline" hint="Short one-liner shown under the name on the author site">
          <input
            value={form.tagline}
            onChange={(e) => set("tagline", e.target.value)}
            placeholder="e.g. Award-winning crime fiction author"
            className={inputClass}
          />
        </Field>
        <Field label="Short bio" hint="Used in cards and previews (1–2 sentences)">
          <RichTextEditor
            value={form.shortBio}
            onChange={(val) => set("shortBio", val)}
            placeholder="A brief intro shown on the homepage…"
          />
        </Field>
        <Field label="Full bio" hint="Shown on the About page">
          <RichTextEditor
            value={form.bio}
            onChange={(val) => set("bio", val)}
            placeholder="Full biography shown on the About page…"
          />
        </Field>
      </Section>

      {/* ── Contact & Access ─────────────────────────────────────────── */}
      <Section title="Contact & Login" icon={Mail}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Login email" hint="Used to sign in — must be unique">
            <input
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Public contact email" hint="Shown on contact form (optional)">
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => set("contactEmail", e.target.value)}
              placeholder="hello@authorname.com"
              className={inputClass}
            />
          </Field>
        </div>
      </Section>

      {/* ── Domain & URL ─────────────────────────────────────────────── */}
      <Section title="Domain & URL" icon={Globe}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Slug" hint="authorloft.com subdomain — must be unique, lowercase, no spaces">
            <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-500">
              <span className="px-3 py-2 bg-gray-50 text-gray-400 text-sm border-r border-gray-200 select-none">
                authorloft.com/
              </span>
              <input
                value={form.slug}
                onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                className="flex-1 px-3 py-2 text-sm text-gray-900 focus:outline-none"
              />
            </div>
          </Field>
          <Field label="Custom domain" hint="e.g. www.authorname.com — leave blank if not set">
            <input
              value={form.customDomain}
              onChange={(e) => set("customDomain", e.target.value.toLowerCase().trim())}
              placeholder="www.authorname.com"
              className={inputClass}
            />
          </Field>
        </div>
      </Section>

      {/* ── Plan assignment ──────────────────────────────────────────── */}
      <Section title="Plan" icon={CreditCard}>
        <Field label="Assigned plan" hint="Controls feature access and content limits">
          <select
            value={form.planId}
            onChange={(e) => set("planId", e.target.value)}
            className={inputClass}
          >
            <option value="">— No plan assigned —</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} ({plan.tier}){plan.monthlyPriceCents > 0
                  ? ` — $${(plan.monthlyPriceCents / 100).toFixed(2)}/mo`
                  : " — Free"}
              </option>
            ))}
          </select>
          {form.planId && (() => {
            const selected = plans.find((p) => p.id === form.planId);
            return selected ? (
              <p className={`text-xs mt-1 font-medium ${TIER_COLORS[selected.tier] ?? "text-gray-500"}`}>
                {selected.tier} tier selected
              </p>
            ) : null;
          })()}
        </Field>
      </Section>

      {/* ── Trial Upgrade ────────────────────────────────────────────── */}
      <Section title="Trial Upgrade" icon={Gift}>
        <div className="space-y-4">
          {/* Active trial banner */}
          {currentTrialPlanId && currentTrialEndsAt && (() => {
            const daysLeft = Math.ceil((currentTrialEndsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
            const trialPlanName = plans.find((p) => p.id === currentTrialPlanId)?.name ?? "paid";
            const expired = daysLeft <= 0;
            return (
              <div className={`flex items-start justify-between gap-4 rounded-xl border px-4 py-3 ${expired ? "bg-red-50 border-red-200" : "bg-green-50 border-green-200"}`}>
                <div>
                  <p className={`text-sm font-semibold ${expired ? "text-red-700" : "text-green-700"}`}>
                    {expired ? "Trial expired" : `Active ${trialPlanName} trial`}
                  </p>
                  <p className={`text-xs mt-0.5 ${expired ? "text-red-500" : "text-green-600"}`}>
                    {expired
                      ? `Expired on ${currentTrialEndsAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`
                      : `Expires ${currentTrialEndsAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} — ${daysLeft} day${daysLeft === 1 ? "" : "s"} remaining`
                    }
                  </p>
                </div>
                <button
                  type="button"
                  disabled={trialSaving}
                  onClick={handleClearTrial}
                  className="flex-shrink-0 flex items-center gap-1 text-xs text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
                  title="End trial and revert to Free"
                >
                  <X className="h-3.5 w-3.5" /> End trial
                </button>
              </div>
            );
          })()}

          {/* No trial — set new one */}
          {!currentTrialPlanId && (
            <p className="text-sm text-gray-500">
              No active trial. Grant this author a time-limited free upgrade below.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Plan to trial">
              <select
                value={trialSelectedPlanId}
                onChange={(e) => setTrialSelectedPlanId(e.target.value)}
                className={inputClass}
              >
                <option value="">— Select a plan —</option>
                {plans.filter((p) => p.tier !== "FREE").map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} ({plan.tier})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Duration">
              <select
                value={trialDuration}
                onChange={(e) => setTrialDuration(Number(e.target.value))}
                className={inputClass}
              >
                {[1, 2, 3, 6, 12].map((m) => (
                  <option key={m} value={m}>{m} month{m > 1 ? "s" : ""}</option>
                ))}
              </select>
            </Field>
          </div>

          <Button
            type="button"
            disabled={trialSaving || !trialSelectedPlanId}
            onClick={handleSetTrial}
          >
            {trialSaving
              ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />{currentTrialPlanId ? "Updating…" : "Granting…"}</>
              : <><Check className="h-4 w-4 mr-2" />{currentTrialPlanId ? "Update Trial" : "Grant Trial"}</>}
          </Button>

          <p className="text-xs text-gray-400">
            A trial sets the author's plan immediately. They'll receive a 7-day warning email before it expires, then auto-revert to Free.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100">
            <Button type="button" variant="outline" disabled={checksRunning} onClick={handleRunPlanChecks}>
              {checksRunning ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Running…</> : "Run plan checks now"}
            </Button>
            <span className="text-xs text-gray-400">Runs tonight's trial and plan-limit jobs for this author only. Does only what is already due.</span>
          </div>
          {checksResult && (
            <p className="text-xs text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">{checksResult}</p>
          )}

          {trialStatus === "success" && (
            <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-3 flex items-center gap-2">
              <CheckCircle className="h-4 w-4" /> {currentTrialPlanId ? "Trial updated." : "Trial cleared — author is back on Free."}
            </p>
          )}
          {trialStatus === "error" && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> {trialErrMsg}
            </p>
          )}
        </div>
      </Section>

      {/* ── Coupon Assignment ────────────────────────────────────────── */}
      <Section title="Assign Coupon" icon={Tag}>
        <div className="space-y-3">
          <p className="text-xs text-gray-500">
            Assign a Stripe coupon ID to this author. It will auto-apply the next time they start a subscription checkout. Create coupons first on the{" "}
            <a href="/super-admin/coupons" className="text-purple-600 hover:underline">Coupons page</a>.
          </p>

          {assignedCouponId ? (
            <div className="flex items-center justify-between p-3 rounded-lg bg-green-50 border border-green-200">
              <div>
                <p className="text-xs font-medium text-green-800">Coupon assigned</p>
                <code className="text-xs font-mono text-green-700">{assignedCouponId}</code>
              </div>
              <button
                onClick={async () => {
                  setCouponSaving(true); setCouponStatus("idle");
                  const res = await fetch(`/api/super-admin/authors/${author.id}/coupon`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ couponId: null }),
                  });
                  setCouponSaving(false);
                  if (res.ok) { setAssignedCouponId(null); setCouponStatus("success"); setCouponErrMsg(""); }
                  else { setCouponStatus("error"); setCouponErrMsg("Failed to remove coupon."); }
                }}
                disabled={couponSaving}
                className="flex items-center gap-1.5 text-xs text-red-600 hover:text-red-800 font-medium disabled:opacity-50"
              >
                {couponSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                Remove
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                value={couponInput}
                onChange={e => setCouponInput(e.target.value)}
                placeholder="Paste coupon ID (e.g. 0gNAZ9ms)"
                className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <Button
                onClick={async () => {
                  if (!couponInput.trim()) return;
                  setCouponSaving(true); setCouponStatus("idle");
                  const res = await fetch(`/api/super-admin/authors/${author.id}/coupon`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ couponId: couponInput.trim() }),
                  });
                  setCouponSaving(false);
                  if (res.ok) { setAssignedCouponId(couponInput.trim()); setCouponInput(""); setCouponStatus("success"); setCouponErrMsg(""); }
                  else { setCouponStatus("error"); setCouponErrMsg("Failed to assign coupon."); }
                }}
                disabled={couponSaving || !couponInput.trim()}
              >
                {couponSaving ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" />Assigning…</> : <><Tag className="h-4 w-4 mr-1.5" />Assign</>}
              </Button>
            </div>
          )}

          {couponStatus === "success" && (
            <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-3 flex items-center gap-2">
              <CheckCircle className="h-4 w-4" /> {assignedCouponId ? "Coupon assigned." : "Coupon removed."}
            </p>
          )}
          {couponStatus === "error" && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> {couponErrMsg}
            </p>
          )}
        </div>
      </Section>

      {/* ── Account flags ────────────────────────────────────────────── */}
      <Section title="Account Flags" icon={Shield}>
        <div className="space-y-3">
          {/* Active toggle */}
          <div className="flex items-center justify-between py-2 border-b border-gray-100">
            <div>
              <p className="text-sm font-medium text-gray-800">Account active</p>
              <p className="text-xs text-gray-400">Inactive accounts cannot log in and their public site is hidden</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.isActive}
              onClick={() => set("isActive", !form.isActive)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                form.isActive ? "bg-green-500" : "bg-gray-200"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  form.isActive ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Super admin toggle */}
          <div className="flex items-center justify-between py-2 border-b border-gray-100">
            <div>
              <p className="text-sm font-medium text-gray-800">Super admin</p>
              <p className="text-xs text-gray-400">Grants access to the Super Admin area — use with caution</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.isSuperAdmin}
              onClick={() => set("isSuperAdmin", !form.isSuperAdmin)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                form.isSuperAdmin ? "bg-purple-600" : "bg-gray-200"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  form.isSuperAdmin ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Next Steps checklist — instant PATCH, no Save needed */}
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-medium text-gray-800">Hide Next Steps checklist</p>
              <p className="text-xs text-gray-400">
                {form.hideNextStepsChecklist
                  ? "Author has dismissed this card. Toggle off to restore it."
                  : "Next Steps card is visible on the author's dashboard."}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.hideNextStepsChecklist}
              onClick={async () => {
                const next = !form.hideNextStepsChecklist;
                set("hideNextStepsChecklist", next);
                await fetch(`/api/super-admin/authors/${author.id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ hideNextStepsChecklist: next }),
                });
              }}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                form.hideNextStepsChecklist ? "bg-amber-500" : "bg-gray-200"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  form.hideNextStepsChecklist ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Founding member — instant PATCH, no Save needed */}
          <div className="flex items-center justify-between py-2 border-t border-gray-100 pt-3">
            <div>
              <p className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                <Star className={`h-3.5 w-3.5 ${form.isFoundingMember ? "fill-amber-500 text-amber-500" : "text-gray-300"}`} />
                Founding Member
              </p>
              <p className="text-xs text-gray-400">
                {form.isFoundingMember && foundingMemberSince
                  ? `Awarded ${new Date(foundingMemberSince).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}. Shows a public badge on their author site and a badge on their dashboard.`
                  : "Manually award founding member status — shows a public badge on their author site and a badge on their dashboard."}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.isFoundingMember}
              onClick={async () => {
                const next = !form.isFoundingMember;
                set("isFoundingMember", next);
                setFoundingMemberSince(next ? new Date() : null);
                await fetch(`/api/super-admin/authors/${author.id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ isFoundingMember: next }),
                });
              }}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${
                form.isFoundingMember ? "bg-amber-500" : "bg-gray-200"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  form.isFoundingMember ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>
      </Section>

      {/* ── AI Usage ─────────────────────────────────────────────────── */}
      <Section title="AI Usage" icon={Bot}>
        <div className="space-y-4">
          {/* Status row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-center">
              <p className="text-xl font-bold text-gray-900">{aiCount}</p>
              <p className="text-xs text-gray-500 mt-0.5">Used this month</p>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-center">
              <p className="text-xl font-bold text-gray-900">{aiCap}</p>
              <p className="text-xs text-gray-500 mt-0.5">Monthly cap</p>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-center">
              <p className={`text-sm font-semibold ${hasOwnKey ? "text-green-600" : "text-gray-400"}`}>
                {hasOwnKey ? "Own key active" : "Platform key"}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">Key source</p>
            </div>
          </div>

          {aiResetAt && (
            <p className="text-xs text-gray-400">
              Counter last reset: {new Date(aiResetAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </p>
          )}

          {/* Cap editor */}
          <div className="flex items-end gap-3">
            <div className="space-y-1">
              <label htmlFor="ai-cap" className="block text-sm font-medium text-gray-700">
                Monthly cap
              </label>
              <input
                id="ai-cap"
                type="number"
                min={0}
                value={aiCap}
                onChange={(e) => setAiCap(Number(e.target.value))}
                className={`${inputClass} w-28`}
              />
            </div>
            <Button
              type="button"
              disabled={aiSaving}
              onClick={() => handleAiSave({ cap: aiCap })}
            >
              {aiSaving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving…</> : <><Check className="h-4 w-4 mr-2" />Save Cap</>}
            </Button>
          </div>

          {/* Reset counter */}
          <div className="pt-1 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              disabled={aiSaving}
              onClick={() => handleAiSave({ resetCount: true })}
            >
              <RotateCcw className="h-4 w-4 mr-2" />Reset Counter to 0
            </Button>
            <p className="text-xs text-gray-400 mt-1.5">Resets the monthly count immediately.</p>
          </div>

          {aiStatus === "success" && (
            <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-3 flex items-center gap-2">
              <CheckCircle className="h-4 w-4" /> Updated successfully.
            </p>
          )}
          {aiStatus === "error" && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> {aiErrMsg}
            </p>
          )}
        </div>
      </Section>

      {/* ── Save bar ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-6 py-4">
        <div>
          {status === "success" && (
            <span className="flex items-center gap-1.5 text-sm text-green-600">
              <CheckCircle className="h-4 w-4" /> Changes saved successfully
            </span>
          )}
          {status === "error" && (
            <span className="flex items-center gap-1.5 text-sm text-red-600">
              <AlertTriangle className="h-4 w-4" /> {errMsg}
            </span>
          )}
        </div>
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving}
        >
          {saving
            ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving…</>
            : <><Check className="h-4 w-4 mr-2" />Save Changes</>
          }
        </Button>
      </div>

    </div>
  );
}
