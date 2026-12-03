"use client";

import { useState, useEffect, useRef } from "react";
import {
  Plus, Loader2, Trash2, Edit2, ToggleLeft, ToggleRight, BookOpen, Film, Package, Headphones,
  Upload, FileText, X, CheckCircle, Check, Gift, Zap, Users,
} from "lucide-react";
import { HelpTip } from "@/components/admin/help-tip";
import { IconButton } from "@/components/admin/icon-button";
import { ShippingProfileForm, type ShippingProfileRow } from "@/components/admin/shipping-settings";
import { summarizeProfile, buyerTotalText } from "@/lib/shipping-summary";
import { countryName } from "@/lib/shipping-countries";
import { Button } from "@/components/ui/button";
import { showToast } from "@/lib/use-toast";
import { StripeCountrySelect } from "@/components/admin/stripe-country-select";

// ── Format config ─────────────────────────────────────────────────────────────

type FormatKey = "EBOOK" | "AUDIO" | "FLIPBOOK" | "PRINT";

const FORMATS: Record<FormatKey, {
  label: string;
  description: string;
  defaultLabel: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
  needsFile: boolean;
  fileAccept: string;
  fileHint: string;
}> = {
  EBOOK: {
    label: "eBook",
    description: "Digital download (PDF, ePub, MOBI)",
    defaultLabel: "eBook",
    icon: <BookOpen className="h-4 w-4" />,
    color: "#2563eb",
    bg: "#eff6ff",
    needsFile: true,
    fileAccept: ".pdf,.epub,.mobi",
    fileHint: "PDF / ePub / MOBI",
  },
  AUDIO: {
    label: "Audio Book",
    description: "Downloadable audio file (MP3, M4B)",
    defaultLabel: "Audio Book",
    icon: <Headphones className="h-4 w-4" />,
    color: "#d97706",
    bg: "#fffbeb",
    needsFile: true,
    fileAccept: ".mp3,.m4b,.m4a",
    fileHint: "MP3 / M4B / M4A",
  },
  FLIPBOOK: {
    label: "Flip Book",
    description: "Interactive online flip-book edition",
    defaultLabel: "Flip Book",
    icon: <Film className="h-4 w-4" />,
    color: "#7c3aed",
    bg: "#f5f3ff",
    needsFile: true,
    fileAccept: ".pdf,.epub,.mobi",
    fileHint: "PDF / ePub / MOBI",
  },
  PRINT: {
    label: "Print / Physical",
    description: "Paperback or hardcover",
    defaultLabel: "Paperback",
    icon: <Package className="h-4 w-4" />,
    color: "#059669",
    bg: "#ecfdf5",
    needsFile: false,
    fileAccept: "",
    fileHint: "",
  },
};

const FORMAT_KEYS = Object.keys(FORMATS) as FormatKey[];

// ── Types ─────────────────────────────────────────────────────────────────────

type DirectSaleItem = {
  id: string;
  format: FormatKey;
  label: string;
  description: string | null;
  priceCents: number;
  isActive: boolean;
  isReaderMagnet: boolean;
  sortOrder: number;
  fileUrl: string | null;
  fileKey: string | null;
  fileName: string | null;
  shippingProfileId: string | null;
  printBinding?: string | null;
  magnetLeadCount?: number;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function dollarsTocents(dollars: string): number {
  const parsed = parseFloat(dollars.replace(/[^0-9.]/g, ""));
  if (isNaN(parsed)) return 0;
  return Math.round(parsed * 100);
}

function centsToDollars(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** Paperback or Hardcover: decides which format card on the book page this print edition is sold under. */
function PrintBindingSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-gray-600">This print edition is a</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm"
      >
        <option value="PAPERBACK">Paperback</option>
        <option value="HARDBACK">Hardcover</option>
      </select>
      <p className="text-xs text-gray-400">Readers see it under the matching format on your book page.</p>
    </div>
  );
}

/** Which shipping profile prices a Print edition's postage. Shows what it charges; create/edit without leaving the book. */
function ShippingProfileSelect({
  profiles,
  value,
  onChange,
  shipFrom,
  onShipFromChange,
  onCreated,
  onUpdated,
}: {
  profiles: ShippingProfileRow[];
  value: string;
  onChange: (id: string) => void;
  shipFrom: string | null;
  onShipFromChange: (code: string | null) => void;
  onCreated: (profile: ShippingProfileRow) => void;
  onUpdated: (profile: ShippingProfileRow) => void;
}) {
  const [mode, setMode] = useState<"idle" | "creating" | "editing">("idle");
  const selected = profiles.find((p) => p.id === value) ?? null;

  if (mode === "creating" || (mode === "editing" && selected)) {
    const editing = mode === "editing" ? selected : null;
    return (
      <div className="space-y-2">
        {editing && editing.itemCount > 1 && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
            “{editing.name}” is used by {editing.itemCount} print editions. Changing its prices changes shipping on all of them.
          </p>
        )}
        <ShippingProfileForm
          profile={editing}
          shipFrom={shipFrom}
          onShipFromChange={onShipFromChange}
          onCancel={() => setMode("idle")}
          onSaved={(saved) => {
            if (editing) onUpdated(saved);
            else { onCreated(saved); onChange(saved.id); }
            setMode("idle");
          }}
        />
      </div>
    );
  }

  const summary = selected ? summarizeProfile(selected, shipFrom) : null;

  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-gray-600">Shipping profile</label>
      {profiles.length === 0 ? (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
          Print editions need a shipping profile (postage by country) before they can be sold.{" "}
          <button type="button" className="underline font-medium" onClick={() => setMode("creating")}>Create one now</button>
        </p>
      ) : (
        <>
          <select
            value={value}
            onChange={(e) => (e.target.value === "__new" ? setMode("creating") : onChange(e.target.value))}
            className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm"
          >
            <option value="">Choose a profile…</option>
            {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            <option value="__new">+ New shipping profile…</option>
          </select>

          {summary && selected && (
            <div className="rounded-md bg-white border border-gray-200 px-3 py-2 space-y-1">
              <p className="text-xs font-medium text-gray-700">What buyers pay for shipping</p>
              <ul className="text-xs text-gray-600 space-y-0.5">
                {summary.lines.map((l, i) => <li key={i}>{l}</li>)}
              </ul>
              {summary.warning && <p className="text-xs text-amber-700">{summary.warning}</p>}
              <button type="button" className="text-xs text-blue-600 hover:underline" onClick={() => setMode("editing")}>
                Edit these prices
              </button>
            </div>
          )}

          <span className="flex gap-3 text-xs">
            <a href="/admin/settings?tab=shipping" className="text-gray-500 underline hover:text-gray-700">Manage shipping profiles</a>
            <a href="/admin/help?article=ha_print_shipping" target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">How shipping works</a>
          </span>
        </>
      )}
    </div>
  );
}

// ── File Upload widget (per item) ─────────────────────────────────────────────

function FileUploadWidget({
  item,
  bookId,
  onUpdated,
  fileAccept,
  fileHint,
}: {
  item: DirectSaleItem;
  bookId: string;
  onUpdated: (updated: DirectSaleItem) => void;
  fileAccept: string;
  fileHint: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [removing, setRemoving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError("");
    setUploading(true);

    try {
      // Step 1 — get a signed upload URL from our API (tiny request, no file data)
      const urlRes = await fetch("/api/admin/upload/book-file-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, fileName: file.name, fileSize: file.size }),
      });

      if (!urlRes.ok) {
        const data = await urlRes.json().catch(() => ({}));
        setUploadError(data.error || "Could not start upload. Please try again.");
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      const { signedUrl, fileKey } = await urlRes.json();

      // Step 2 — upload file directly from browser to Supabase (bypasses Vercel size limit)
      const uploadRes = await fetch(signedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });

      if (!uploadRes.ok) {
        const text = await uploadRes.text().catch(() => uploadRes.statusText);
        setUploadError(`Upload failed (${uploadRes.status}): ${text}`);
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      // Step 3 — tell our API the upload is done so it can record fileKey in DB
      const completeRes = await fetch("/api/admin/upload/book-file-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, fileKey, fileName: file.name }),
      });

      if (!completeRes.ok) {
        const data = await completeRes.json().catch(() => ({}));
        setUploadError(data.error || "File uploaded but could not save. Please try again.");
      } else {
        onUpdated({ ...item, fileUrl: fileKey, fileKey, fileName: file.name });
        showToast("success", "File uploaded");
      }
    } catch (err: any) {
      setUploadError(err?.message ?? "Unexpected error. Please try again.");
    }

    setUploading(false);
    // Reset input so the same file can be re-uploaded if needed
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleRemoveFile() {
    if (!confirm("Remove the uploaded file? Buyers will no longer be able to download it.")) return;
    setRemoving(true);
    const res = await fetch(`/api/admin/books/${bookId}/direct-sales/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clearFile: true }),
    });
    if (res.ok) {
      onUpdated({ ...item, fileUrl: null, fileKey: null, fileName: null });
    }
    setRemoving(false);
  }

  const hasFile = !!item.fileKey;

  return (
    <div className="mt-2 pl-12">
      {hasFile ? (
        /* ── File attached ─────────────────────────────────────────────────── */
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-green-50 border border-green-200 text-green-700 text-xs">
            <CheckCircle className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="font-medium truncate max-w-[200px]" title={item.fileName ?? undefined}>
              {item.fileName ?? "File uploaded"}
            </span>
          </div>
          <label className="relative cursor-pointer">
            <span className="flex items-center gap-1 px-2 py-1 rounded text-xs border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
              {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
              {uploading ? "Uploading…" : "Replace"}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept={fileAccept}
              className="sr-only"
              disabled={uploading || removing}
              onChange={handleFileChange}
            />
          </label>
          <button
            type="button"
            disabled={removing || uploading}
            onClick={handleRemoveFile}
            className="flex items-center gap-1 px-2 py-1 rounded text-xs border border-red-200 text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            {removing ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
            Remove
          </button>
        </div>
      ) : (
        /* ── No file yet — amber, so a missing file is obvious at a glance ──── */
        <label className="relative cursor-pointer inline-flex">
          <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors
            ${uploading
              ? "border-blue-200 bg-blue-50 text-blue-600"
              : "border-dashed border-amber-300 bg-amber-50 text-amber-700 hover:border-amber-400 hover:bg-amber-100"
            }`}
          >
            {uploading ? (
              <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading…</>
            ) : (
              <><FileText className="h-3.5 w-3.5" /> Upload file ({fileHint}) — required</>
            )}
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept={fileAccept}
            className="sr-only"
            disabled={uploading}
            onChange={handleFileChange}
          />
        </label>
      )}
      {uploadError && <p className="text-xs text-red-600 mt-1">{uploadError}</p>}
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function DirectSalesItems({
  bookId,
  salesEnabled,
  planTier = "FREE",
  stripeConnectOnboarded,
}: {
  bookId: string;
  salesEnabled: boolean;
  planTier?: "FREE" | "STANDARD" | "PREMIUM";
  stripeConnectOnboarded: boolean;
}) {
  const [items, setItems] = useState<DirectSaleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add-form state
  const [adding, setAdding] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<FormatKey>("EBOOK");
  const [customLabel, setCustomLabel] = useState("");
  const [description, setDescription] = useState("");
  const [priceInput, setPriceInput] = useState("0.00");
  const [addError, setAddError] = useState("");
  const [saving, setSaving] = useState(false);

  // Inline-edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPrice, setEditPrice] = useState("0.00");
  const [editSaving, setEditSaving] = useState(false);

  // Per-item pending state (toggle / delete)
  const [pending, setPending] = useState<Record<string, boolean>>({});

  // Stripe Connect
  const [connectLoading, setConnectLoading] = useState(false);
  const [connectError, setConnectError] = useState("");
  // "" = untouched: fine if an account already exists, otherwise the server asks for a country
  const [connectCountry, setConnectCountry] = useState("");

  // Toggle error (shown inline above the item list)
  const [toggleError, setToggleError] = useState("");

  // Shipping profiles (Print editions only)
  const [shipProfiles, setShipProfiles] = useState<ShippingProfileRow[]>([]);
  const [addProfileId, setAddProfileId] = useState("");
  const [editProfileId, setEditProfileId] = useState("");
  const [addBinding, setAddBinding] = useState("PAPERBACK");
  const [editBinding, setEditBinding] = useState("PAPERBACK");
  const [shipFrom, setShipFrom] = useState<string | null>(null);

  // ── Load ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    fetch("/api/admin/shipping")
      .then((r) => r.json())
      .then((d) => {
        const list: ShippingProfileRow[] = Array.isArray(d.profiles) ? d.profiles : [];
        setShipProfiles(list);
        setShipFrom(d.shipFromCountry ?? null);
        if (list.length > 0) setAddProfileId((cur) => cur || list[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`/api/admin/books/${bookId}/direct-sales`)
      .then((r) => r.json())
      .then((data) => { setItems(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => { setError("Could not load direct sale items."); setLoading(false); });
  }, [bookId]);

  // ── Add ────────────────────────────────────────────────────────────────────
  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAddError("");

    // Free-plan authors can only offer free Reader Magnets, so force price 0 and
    // mark the edition as a magnet up front.
    const priceCents = salesEnabled ? dollarsTocents(priceInput) : 0;
    const label = customLabel.trim() || (selectedFormat === "PRINT" && addBinding === "HARDBACK" ? "Hardcover" : FORMATS[selectedFormat].defaultLabel);

    setSaving(true);
    const res = await fetch(`/api/admin/books/${bookId}/direct-sales`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        format: selectedFormat,
        label,
        description: description.trim() || undefined,
        priceCents,
        isReaderMagnet: salesEnabled ? undefined : true,
        ...(selectedFormat === "PRINT" && addProfileId && { shippingProfileId: addProfileId }),
        ...(selectedFormat === "PRINT" && { printBinding: addBinding }),
      }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setAddError(data.error || "Could not add item.");
    } else {
      const created = await res.json();
      setItems((prev) => [...prev, { ...created, magnetLeadCount: 0 }]);
      showToast("success", "Format added");
      setCustomLabel("");
      setDescription("");
      setPriceInput("0.00");
      setAdding(false);
    }
    setSaving(false);
  }

  // ── Toggle reader magnet ───────────────────────────────────────────────────
  async function toggleMagnet(item: DirectSaleItem) {
    setToggleError("");
    setPending((p) => ({ ...p, [item.id]: true }));
    const res = await fetch(`/api/admin/books/${bookId}/direct-sales/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isReaderMagnet: !item.isReaderMagnet }),
    });
    if (res.ok) {
      const updated = await res.json();
      setItems((prev) => prev.map((i) => (i.id === updated.id ? { ...updated, magnetLeadCount: i.magnetLeadCount } : i)));
      showToast("success", "Saved");
    } else {
      const data = await res.json().catch(() => ({}));
      setToggleError(data.error || "Could not update item. Please try again.");
    }
    setPending((p) => ({ ...p, [item.id]: false }));
  }

  // ── Toggle active ──────────────────────────────────────────────────────────
  async function toggleActive(item: DirectSaleItem) {
    setToggleError("");
    setPending((p) => ({ ...p, [item.id]: true }));
    const res = await fetch(`/api/admin/books/${bookId}/direct-sales/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.ok) {
      const updated = await res.json();
      setItems((prev) => prev.map((i) => (i.id === updated.id ? { ...updated, magnetLeadCount: i.magnetLeadCount } : i)));
      showToast("success", "Saved");
    } else {
      const data = await res.json().catch(() => ({}));
      setToggleError(data.error || "Could not update item. Please try again.");
    }
    setPending((p) => ({ ...p, [item.id]: false }));
  }

  // ── Delete ─────────────────────────────────────────────────────────────────
  async function deleteItem(id: string, label: string) {
    if (!confirm(`Remove "${label}"? This cannot be undone.`)) return;
    setPending((p) => ({ ...p, [id]: true }));
    const res = await fetch(`/api/admin/books/${bookId}/direct-sales/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      showToast("success", "Removed");
    }
    setPending((p) => ({ ...p, [id]: false }));
  }

  // ── Start edit ─────────────────────────────────────────────────────────────
  function startEdit(item: DirectSaleItem) {
    setEditingId(item.id);
    setEditLabel(item.label);
    setEditDesc(item.description ?? "");
    setEditPrice(centsToDollars(item.priceCents));
    setEditProfileId(item.shippingProfileId ?? "");
    setEditBinding(item.printBinding === "HARDBACK" ? "HARDBACK" : "PAPERBACK");
  }

  // ── Save edit ──────────────────────────────────────────────────────────────
  async function saveEdit(item: DirectSaleItem) {
    setEditSaving(true);
    const res = await fetch(`/api/admin/books/${bookId}/direct-sales/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: editLabel.trim() || (item.format === "PRINT" && editBinding === "HARDBACK" ? "Hardcover" : FORMATS[item.format].defaultLabel),
        description: editDesc.trim() || null,
        priceCents: dollarsTocents(editPrice),
        ...(item.format === "PRINT" && editProfileId && { shippingProfileId: editProfileId }),
        ...(item.format === "PRINT" && { printBinding: editBinding }),
      }),
    });
    if (res.ok) {
      const updated = await res.json();
      setItems((prev) => prev.map((i) => (i.id === updated.id ? { ...updated, magnetLeadCount: i.magnetLeadCount } : i)));
      showToast("success", "Saved");
      setEditingId(null);
    } else {
      const data = await res.json().catch(() => ({}));
      setToggleError(data.error || "Could not save. Please try again.");
    }
    setEditSaving(false);
  }

  // ── Connect Stripe ────────────────────────────────────────────────────────
  async function handleConnect() {
    setConnectError("");
    setConnectLoading(true);
    try {
      const res = await fetch("/api/admin/stripe/connect", {
        method: "POST",
        ...(connectCountry && {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ country: connectCountry }),
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setConnectError(data.error || "Could not start Stripe setup. Please try again.");
        setConnectLoading(false);
      }
    } catch {
      setConnectError("Could not start Stripe setup. Please try again.");
      setConnectLoading(false);
    }
  }

  // ── Capability flags ────────────────────────────────────────────────────────
  // All plans can now sell eBooks (FREE = eBook only). Paid editions still
  // need a connected Stripe account before they can go live.
  const canSellPaid = salesEnabled;
  const stripeReady = stripeConnectOnboarded;
  const isPaidPlan = planTier === "STANDARD" || planTier === "PREMIUM";

  const allowedFormats: FormatKey[] =
    planTier === "PREMIUM"  ? ["EBOOK", "AUDIO", "FLIPBOOK", "PRINT"] :
    planTier === "STANDARD" ? ["EBOOK", "PRINT"] :
                              ["EBOOK"];

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            Direct Sales
            <HelpTip id="direct-sales" />
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Offer different editions directly to readers — eBook, Audio Book, Flip Book, or Print.
            Each can have its own price and be activated or deactivated independently.
          </p>
        </div>
        {!adding && (
          <Button type="button" size="sm" className="whitespace-nowrap" onClick={() => setAdding(true)}>
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Format
          </Button>
        )}
      </div>

      {/* ── Capability banners ───────────────────────────────────────────────── */}
      {canSellPaid && !isPaidPlan && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 flex items-start gap-3">
          <BookOpen className="h-5 w-5 text-indigo-500 mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-medium text-indigo-900">Sell eBooks &amp; offer Reader Magnets on your free plan</p>
            <p className="text-indigo-700 mt-0.5">
              Set a price and sell your eBook directly to readers via Stripe, or give it away free
              as a Reader Magnet to build your email list.
              For Print, Audio, Flipbook formats, bundles, and shopping cart,{" "}
              <a href="/admin/settings#billing" className="underline font-medium">upgrade to Standard</a>.
            </p>
          </div>
        </div>
      )}
      {canSellPaid && !stripeReady && (
        <div className="rounded-lg border border-violet-200 bg-violet-50 p-4 flex items-start gap-3">
          <Zap className="h-5 w-5 text-violet-500 mt-0.5 shrink-0" />
          <div className="flex-1 text-sm">
            <p className="font-medium text-violet-900">Connect Stripe to sell paid editions</p>
            <p className="text-violet-700 mt-1">
              Free Reader Magnets work without it. To charge for an edition, connect your Stripe
              account — payments land directly in your own Stripe account and AuthorLoft takes{" "}
              <strong>no platform fee</strong> (Stripe&apos;s standard processing fee applies). A paid
              edition stays hidden from readers until Stripe is connected.
            </p>
            <div className="mt-3">
              <StripeCountrySelect
                value={connectCountry}
                onChange={setConnectCountry}
                placeholder="Select your country…"
              />
            </div>
            {connectError && <p className="text-red-600 mt-2 text-xs">{connectError}</p>}
            <button
              type="button"
              onClick={handleConnect}
              disabled={connectLoading}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 transition-colors disabled:opacity-60"
            >
              {connectLoading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Redirecting…</>
              ) : (
                <><Zap className="h-4 w-4" /> Connect Stripe</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Info panel ──────────────────────────────────────────────────────── */}
      {canSellPaid && items.length === 0 && !loading && !adding && (
        <div className="rounded-lg bg-blue-50 border border-blue-100 p-4 text-sm text-blue-700 space-y-1">
          <p className="font-medium">How direct sales work</p>
          <p className="text-blue-600">
            Add one or more formats (eBook, Flip Book, Print). Each format shows its own buy
            button on your public book page. For digital formats, upload your file here —
            buyers receive a secure download link after payment.
          </p>
          <p className="text-blue-600 mt-1">
            Payments go directly to your connected Stripe account. AuthorLoft takes{" "}
            <strong>no platform fee</strong>; Stripe&apos;s standard processing fee applies.
          </p>
          <p className="text-blue-600 mt-1">
            You are the seller of record. Sales tax or VAT is added at checkout only if you&apos;ve turned
            on Stripe Tax in your Stripe dashboard; otherwise no tax is collected and you&apos;re
            responsible for any tax you owe.
          </p>
          <p className="text-blue-600 font-medium mt-1">
            Make sure <em>Direct Sales</em> is enabled in the Book Details section above.
          </p>
        </div>
      )}

      {/* ── Add form ────────────────────────────────────────────────────────── */}
      {adding && (
        <form
          onSubmit={handleAdd}
          className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-4"
        >
          <p className="text-sm font-medium text-gray-700">Add a format for direct sale</p>

          {/* Format picker — filtered by plan tier */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FORMAT_KEYS.filter((key) => allowedFormats.includes(key)).map((key) => {
              const fmt = FORMATS[key];
              const active = selectedFormat === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSelectedFormat(key);
                    setCustomLabel("");
                  }}
                  style={active ? { borderColor: fmt.color, backgroundColor: fmt.bg, color: fmt.color } : {}}
                  className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors
                    ${active
                      ? "shadow-sm"
                      : "border-gray-200 text-gray-600 bg-white hover:border-gray-300 hover:bg-gray-50"
                    }`}
                >
                  <span style={active ? { color: fmt.color } : { color: "#6b7280" }}>
                    {fmt.icon}
                  </span>
                  <span className="text-xs font-semibold">{fmt.label}</span>
                  <span className="text-[10px] leading-tight text-gray-400">{fmt.description}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Label */}
            <div className={canSellPaid ? "sm:col-span-2 space-y-1" : "sm:col-span-3 space-y-1"}>
              <label className="text-xs font-medium text-gray-600">
                Button label{" "}
                <span className="text-gray-400 font-normal">
                  (optional — defaults to "{selectedFormat === "PRINT" && addBinding === "HARDBACK" ? "Hardcover" : FORMATS[selectedFormat].defaultLabel}")
                </span>
              </label>
              <input
                type="text"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder={selectedFormat === "PRINT" && addBinding === "HARDBACK" ? "Hardcover" : FORMATS[selectedFormat].defaultLabel}
                className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              />
            </div>

            {/* Price — only when the author can sell paid editions */}
            {canSellPaid && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-600">
                  Price (USD) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    required
                    className="block w-full rounded-md border border-gray-300 bg-white pl-7 pr-3 py-2 text-sm shadow-sm focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  />
                </div>
              </div>
            )}
          </div>

          {canSellPaid && !isPaidPlan && (
            <p className="text-xs text-indigo-700 bg-indigo-50 border border-indigo-200 rounded px-3 py-2 flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              Set a price to sell, or leave at $0.00 to offer as a free Reader Magnet.
            </p>
          )}

          {selectedFormat === "PRINT" && <PrintBindingSelect value={addBinding} onChange={setAddBinding} />}
          {selectedFormat === "PRINT" && (
            <ShippingProfileSelect profiles={shipProfiles} value={addProfileId} onChange={setAddProfileId} shipFrom={shipFrom} onShipFromChange={setShipFrom} onCreated={(p) => setShipProfiles((prev) => [...prev, p])} onUpdated={(p) => setShipProfiles((prev) => prev.map((x) => (x.id === p.id ? p : x)))} />
          )}

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-600">
              Short note{" "}
              <span className="text-gray-400 font-normal">
                (optional — shown to buyers, e.g. "DRM-free PDF + ePub")
              </span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. DRM-free · PDF + ePub included"
              maxLength={120}
              className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            />
          </div>

          {FORMATS[selectedFormat].needsFile && (
            <p className="text-xs text-blue-600 bg-blue-50 border border-blue-100 rounded px-3 py-2">
              After adding this format, upload your {FORMATS[selectedFormat].fileHint} file so buyers can download it after payment.
            </p>
          )}

          {addError && <p className="text-xs text-red-600">{addError}</p>}

          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={saving}>
              {saving
                ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />Saving…</>
                : <><Check className="h-3.5 w-3.5 mr-1.5" />Save Format</>}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => { setAdding(false); setAddError(""); setCustomLabel(""); setDescription(""); setPriceInput("0.00"); }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* ── Toggle error ─────────────────────────────────────────────────────── */}
      {toggleError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {toggleError}
        </p>
      )}

      {/* ── Item list ────────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-gray-400 py-4">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : items.length > 0 ? (
        <div className="divide-y divide-gray-100">
          {items.map((item) => {
            const fmt = FORMATS[item.format] ?? FORMATS.EBOOK;
            const isBusy = pending[item.id];
            const isEditing = editingId === item.id;

            return (
              <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                {isEditing ? (
                  /* ── Inline edit form ───────────────────────────────────── */
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className={canSellPaid ? "sm:col-span-2 space-y-1" : "sm:col-span-3 space-y-1"}>
                        <label className="text-xs font-medium text-gray-600">Button label</label>
                        <input
                          type="text"
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          placeholder={fmt.defaultLabel}
                          className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                        />
                      </div>
                      {canSellPaid && (
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-gray-600">Price (USD)</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="block w-full rounded-md border border-gray-300 bg-white pl-7 pr-3 py-2 text-sm shadow-sm focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                    {item.format === "PRINT" && <PrintBindingSelect value={editBinding} onChange={setEditBinding} />}
                    {item.format === "PRINT" && (
                      <ShippingProfileSelect profiles={shipProfiles} value={editProfileId} onChange={setEditProfileId} shipFrom={shipFrom} onShipFromChange={setShipFrom} onCreated={(p) => setShipProfiles((prev) => [...prev, p])} onUpdated={(p) => setShipProfiles((prev) => prev.map((x) => (x.id === p.id ? p : x)))} />
                    )}
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-gray-600">Short note (optional)</label>
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="e.g. DRM-free · PDF + ePub included"
                        maxLength={120}
                        className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button type="button" size="sm" disabled={editSaving} onClick={() => saveEdit(item)}>
                        {editSaving ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />Saving…</> : <><Check className="h-3.5 w-3.5 mr-1.5" />Save</>}
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* ── Row ────────────────────────────────────────────────── */
                  <>
                    <div className="flex items-center gap-3">
                      {/* Format icon */}
                      <div
                        className="flex-shrink-0 h-9 w-9 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: fmt.bg, color: fmt.color }}
                        title={fmt.label}
                      >
                        {fmt.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium text-gray-800">{item.label}</p>
                          <span
                            className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{ backgroundColor: fmt.bg, color: fmt.color }}
                          >
                            {fmt.label}
                          </span>
                          {canSellPaid ? (
                            <span className="text-sm font-semibold text-gray-700">
                              ${centsToDollars(item.priceCents)}
                            </span>
                          ) : (
                            <span className="text-sm font-semibold text-emerald-700">Free</span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-xs text-gray-400 mt-0.5">{item.description}</p>
                        )}
                        {item.format === "PRINT" && (
                          item.shippingProfileId ? (
                            (() => {
                              const prof = shipProfiles.find((p) => p.id === item.shippingProfileId);
                              const total = prof ? buyerTotalText(prof, shipFrom, item.priceCents) : null;
                              return (
                                <p className="text-xs text-gray-400 mt-0.5">
                                  {item.printBinding === "HARDBACK" ? "Hardcover" : "Paperback"} · Ships with: {prof?.name ?? "shipping profile"}
                                  {total && shipFrom ? ` · a buyer in ${countryName(shipFrom)} pays ${total}` : ""}
                                </p>
                              );
                            })()
                          ) : (
                            <p className="text-xs text-amber-700 mt-0.5">No shipping profile. Edit this format to choose one before it can be sold.</p>
                          )
                        )}
                      </div>

                      {/* Missing-file badge — only for formats that need one */}
                      {fmt.needsFile && !item.fileKey && (
                        <span
                          className="flex-shrink-0 text-xs px-2 py-0.5 rounded-full font-medium bg-amber-100 text-amber-700"
                          title="Buyers can't check out for this format until a file is uploaded"
                        >
                          Missing file
                        </span>
                      )}

                      {/* Status badge */}
                      <span
                        className={`flex-shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${
                          item.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"
                        }`}
                      >
                        {item.isActive ? "Active" : "Inactive"}
                      </span>

                      {/* Actions */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <IconButton
                          icon={<Edit2 className="h-4 w-4" />}
                          title="Edit"
                          variant="edit"
                          disabled={isBusy}
                          onClick={() => startEdit(item)}
                        />
                        <IconButton
                          icon={item.isActive ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                          title={item.isActive ? "Deactivate (hide from your site)" : "Activate"}
                          variant={item.isActive ? "warning" : "add"}
                          loading={isBusy}
                          onClick={() => toggleActive(item)}
                        />
                        <IconButton
                          icon={<Trash2 className="h-4 w-4" />}
                          title="Delete"
                          variant="delete"
                          loading={isBusy}
                          onClick={() => deleteItem(item.id, item.label)}
                        />
                      </div>
                    </div>

                    {/* ── File upload (only for digital formats) ─────────── */}
                    {fmt.needsFile && (
                      <FileUploadWidget
                        item={item}
                        bookId={bookId}
                        fileAccept={fmt.fileAccept}
                        fileHint={fmt.fileHint}
                        onUpdated={(updated) =>
                          setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
                        }
                      />
                    )}

                    {/* ── Reader Magnet ───────────────────────────────────── */}
                    {fmt.needsFile && (
                      canSellPaid ? (
                        item.fileKey && (
                          <div className="pl-12 mt-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => toggleMagnet(item)}
                              className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-50 transition-colors group"
                            >
                              <span className={`relative inline-flex h-4 w-7 flex-shrink-0 rounded-full border transition-colors ${
                                item.isReaderMagnet ? "bg-emerald-500 border-emerald-500" : "bg-gray-200 border-gray-200"
                              }`}>
                                <span className={`inline-block h-3 w-3 mt-0.5 rounded-full bg-white shadow transition-transform ${
                                  item.isReaderMagnet ? "translate-x-3.5" : "translate-x-0.5"
                                }`} />
                              </span>
                              <span className={item.isReaderMagnet ? "text-emerald-700 font-medium" : ""}>
                                Give it away free (Reader Magnet)
                              </span>
                              {item.isReaderMagnet && (
                                <span className="text-emerald-600 text-[10px] bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                                  Free in exchange for email
                                </span>
                              )}
                            </button>
                            <p className="text-[10px] text-gray-400 mt-0.5 ml-9">
                              {item.isReaderMagnet
                                ? "Readers download this free for their email. Your price is kept — turn this off to sell it again."
                                : "Give this edition away free to build your email list. Your price is remembered."}
                            </p>
                            {item.isReaderMagnet && (item.magnetLeadCount ?? 0) > 0 && (
                              <p className="text-[10px] text-emerald-600 mt-0.5 ml-9 flex items-center gap-1">
                                <Users className="h-3 w-3" /> {item.magnetLeadCount} reader{item.magnetLeadCount === 1 ? "" : "s"} captured
                              </p>
                            )}
                          </div>
                        )
                      ) : (
                        <div className="pl-12 mt-1 flex items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            <Gift className="h-3 w-3" /> Free Reader Magnet
                          </span>
                          {!item.fileKey && (
                            <span className="text-gray-400">Upload a file so readers can download it</span>
                          )}
                          {(item.magnetLeadCount ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-1 text-emerald-600">
                              <Users className="h-3 w-3" /> {item.magnetLeadCount} captured
                            </span>
                          )}
                        </div>
                      )
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
