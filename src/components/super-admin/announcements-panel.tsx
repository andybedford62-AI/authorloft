"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus, Megaphone, X, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnnouncementBanner } from "@/components/admin/announcement-banner";
import {
  ANNOUNCEMENT_TIERS, DEFAULT_DURATION_DAYS, LIMITS, announcementStatus, effectiveEnd,
  type AnnouncementStatus, type AnnouncementTier,
} from "@/lib/announcements";

type Row = {
  id:        string;
  title:     string;
  body:      string;
  ctaLabel:  string | null;
  ctaUrl:    string | null;
  tiers:     AnnouncementTier[];
  startsAt:  string;
  endsAt:    string | null;
  isActive:  boolean;
  _count:    { dismissals: number };
};

type FormState = {
  title: string; body: string; ctaLabel: string; ctaUrl: string;
  tiers: AnnouncementTier[]; startsAt: string; endsAt: string; isActive: boolean;
};

/** Date → value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const fmt = (d: Date) => d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

const STATUS_STYLE: Record<AnnouncementStatus, { label: string; cls: string }> = {
  live:      { label: "Live",      cls: "bg-green-50 text-green-700 border-green-200" },
  scheduled: { label: "Scheduled", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  ended:     { label: "Ended",     cls: "bg-gray-50 text-gray-500 border-gray-200" },
  off:       { label: "Off",       cls: "bg-gray-50 text-gray-500 border-gray-200" },
};

const tierName = (t: string) => t.charAt(0) + t.slice(1).toLowerCase();

function emptyForm(): FormState {
  return { title: "", body: "", ctaLabel: "", ctaUrl: "", tiers: ["STANDARD", "PREMIUM"], startsAt: toLocalInput(new Date()), endsAt: "", isActive: true };
}

function rowToForm(r: Row): FormState {
  return {
    title: r.title, body: r.body, ctaLabel: r.ctaLabel ?? "", ctaUrl: r.ctaUrl ?? "",
    tiers: r.tiers, startsAt: toLocalInput(new Date(r.startsAt)),
    endsAt: r.endsAt ? toLocalInput(new Date(r.endsAt)) : "", isActive: r.isActive,
  };
}

function formToPayload(f: FormState) {
  return {
    title: f.title, body: f.body, ctaLabel: f.ctaLabel || null, ctaUrl: f.ctaUrl || null,
    tiers: f.tiers,
    startsAt: new Date(f.startsAt).toISOString(),
    endsAt: f.endsAt ? new Date(f.endsAt).toISOString() : null,
    isActive: f.isActive,
  };
}

function AnnouncementModal({
  title, form, setForm, onSave, onClose, saving, error,
}: {
  title: string; form: FormState; setForm: (f: FormState) => void;
  onSave: () => void; onClose: () => void; saving: boolean; error: string | null;
}) {
  const inputCls = "w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent";
  const labelCls = "block text-sm font-medium text-gray-700 mb-1.5";
  const count = (v: string, max: number) => (
    <span className={`text-xs ${v.length > max ? "text-red-600" : "text-gray-400"}`}>{v.length} / {max}</span>
  );
  const toggleTier = (t: AnnouncementTier) =>
    setForm({ ...form, tiers: form.tiers.includes(t) ? form.tiers.filter((x) => x !== t) : [...form.tiers, t] });

  const canSave = form.title.trim() && form.body.trim() && form.tiers.length > 0 && form.startsAt;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white border border-gray-200 rounded-2xl shadow-2xl w-full max-w-2xl mx-auto max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <h3 className="font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 overflow-y-auto flex-1">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="ann-title" className={labelCls}>Title <span className="text-red-500">*</span></label>
              {count(form.title, LIMITS.title)}
            </div>
            <input id="ann-title" autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Book Promo" className={inputCls} />
            <p className="text-xs text-gray-400 mt-1">Shown as &quot;New: {form.title || "…"}&quot;.</p>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="ann-body" className={labelCls}>Message <span className="text-red-500">*</span></label>
              {count(form.body, LIMITS.body)}
            </div>
            <textarea id="ann-body" rows={3} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="One or two short sentences." className={inputCls} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ann-cta-label" className={labelCls}>Button text</label>
              <input id="ann-cta-label" value={form.ctaLabel} onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                placeholder="e.g. Try it" className={inputCls} />
            </div>
            <div>
              <label htmlFor="ann-cta-url" className={labelCls}>Button link</label>
              <input id="ann-cta-url" value={form.ctaUrl} onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })}
                placeholder="/admin/book-promo" className={inputCls} />
              <p className="text-xs text-gray-400 mt-1">An /admin/… page, or a full https:// link (opens in a new tab).</p>
            </div>
          </div>

          <fieldset>
            <legend className={labelCls}>Show to <span className="text-red-500">*</span></legend>
            <div className="flex flex-wrap gap-4">
              {ANNOUNCEMENT_TIERS.map((t) => (
                <label key={t} className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={form.tiers.includes(t)} onChange={() => toggleTier(t)}
                    className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500" />
                  {tierName(t)}
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-1">Authors on a trial count as the plan they are trialling.</p>
          </fieldset>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ann-start" className={labelCls}>Starts <span className="text-red-500">*</span></label>
              <input id="ann-start" type="datetime-local" value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label htmlFor="ann-end" className={labelCls}>Ends</label>
              <input id="ann-end" type="datetime-local" value={form.endsAt}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })} className={inputCls} />
              <p className="text-xs text-gray-400 mt-1">Leave blank to stop after {DEFAULT_DURATION_DAYS} days.</p>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500" />
            On (switch off to hide it without deleting)
          </label>

          <div>
            <p className={labelCls}>Preview</p>
            <div className="rounded-lg overflow-hidden border border-gray-200">
              <AnnouncementBanner preview announcement={{
                id: "preview", title: form.title || "Title", body: form.body || "Message",
                ctaLabel: form.ctaLabel || null, ctaUrl: form.ctaUrl || null,
              }} />
            </div>
          </div>

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 flex-shrink-0">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={onSave} disabled={saving || !canSave}>
            {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving…</> : <><Check className="h-4 w-4 mr-2" />Save Announcement</>}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function AnnouncementsPanel({ initialRows }: { initialRows: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const sortRows = (list: Row[]) => [...list].sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  function openAdd() { setForm(emptyForm()); setError(null); setModal("add"); }
  function openEdit(r: Row) { setEditingId(r.id); setForm(rowToForm(r)); setError(null); setModal("edit"); }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const isEdit = modal === "edit" && editingId;
    const res = await fetch(isEdit ? `/api/super-admin/announcements/${editingId}` : "/api/super-admin/announcements", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formToPayload(form)),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (res?.ok) {
      setRows((prev) => sortRows(isEdit ? prev.map((r) => (r.id === editingId ? data : r)) : [...prev, data]));
      setModal(null);
      router.refresh();
    } else {
      setError(data?.error ?? "Could not save. Please try again.");
    }
    setSaving(false);
  }

  async function handleToggle(r: Row) {
    setTogglingId(r.id);
    const res = await fetch(`/api/super-admin/announcements/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !r.isActive }),
    }).catch(() => null);
    if (res?.ok) {
      const updated = await res.json();
      setRows((prev) => prev.map((x) => (x.id === r.id ? updated : x)));
    }
    setTogglingId(null);
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    const res = await fetch(`/api/super-admin/announcements/${confirmDelete.id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) setRows((prev) => prev.filter((r) => r.id !== confirmDelete.id));
    setDeleting(false);
    setConfirmDelete(null);
    router.refresh();
  }

  const now = new Date();

  return (
    <>
      {modal && (
        <AnnouncementModal
          title={modal === "add" ? "New Announcement" : "Edit Announcement"}
          form={form} setForm={setForm} onSave={handleSave} onClose={() => setModal(null)} saving={saving} error={error}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div role="alertdialog" aria-labelledby="ann-del-title" className="bg-white border border-gray-200 rounded-xl shadow-lg p-6 max-w-sm w-full">
            <h3 id="ann-del-title" className="font-semibold text-gray-900 mb-2">Delete &quot;{confirmDelete.title}&quot;?</h3>
            <p className="text-sm text-gray-500 mb-6">
              The banner disappears for everyone and its {confirmDelete._count.dismissals} dismissal record{confirmDelete._count.dismissals === 1 ? "" : "s"} are removed. This can&apos;t be undone. To hide it but keep it, switch it off instead.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="ghost" onClick={() => setConfirmDelete(null)}>Cancel</Button>
              <Button variant="danger" onClick={handleDelete} disabled={deleting}>
                <Trash2 className="h-4 w-4 mr-1.5" />{deleting ? "Deleting…" : "Delete"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">Switch one off to hide it without deleting.</p>
          <Button onClick={openAdd} className="flex-shrink-0 ml-4">
            <Plus className="h-4 w-4 mr-2" />New Announcement
          </Button>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center">
            <Megaphone className="h-8 w-8 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">No announcements yet.</p>
            <button onClick={openAdd} className="mt-2 text-sm text-purple-600 hover:underline">Write the first one →</button>
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => {
              const timing = { isActive: r.isActive, startsAt: new Date(r.startsAt), endsAt: r.endsAt ? new Date(r.endsAt) : null };
              const status = STATUS_STYLE[announcementStatus(timing, now)];
              return (
                <div key={r.id} className={`bg-white rounded-xl border p-4 ${r.isActive ? "border-purple-200" : "border-gray-200"}`}>
                  <div className="flex items-start gap-4">
                    <button
                      onClick={() => handleToggle(r)}
                      disabled={togglingId === r.id}
                      role="switch"
                      aria-checked={r.isActive}
                      aria-label={`${r.title}: ${r.isActive ? "on" : "off"}`}
                      title={r.isActive ? "On — click to switch off" : "Off — click to switch on"}
                      className={`relative inline-flex h-5 w-9 flex-shrink-0 mt-0.5 items-center rounded-full transition-colors disabled:opacity-40 ${r.isActive ? "bg-purple-600" : "bg-gray-200"}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${r.isActive ? "translate-x-4" : "translate-x-0.5"}`} />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-gray-900">{r.title}</span>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${status.cls}`}>{status.label}</span>
                        <span className="text-xs text-gray-500">{r.tiers.map(tierName).join(", ")}</span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1 line-clamp-2">{r.body}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {fmt(timing.startsAt)} → {fmt(effectiveEnd(timing))}{!r.endsAt && " (default)"} · Dismissed by {r._count.dismissals}
                      </p>
                    </div>

                    <div className="flex items-center gap-0.5 flex-shrink-0">
                      <button onClick={() => openEdit(r)} title="Edit" aria-label={`Edit ${r.title}`}
                        className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => setConfirmDelete(r)} title="Delete" aria-label={`Delete ${r.title}`}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
