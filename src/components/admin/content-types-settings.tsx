"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/lib/use-toast";
import { CONTENT_TYPES, CONTENT_TYPE_LABELS, type ContentCounts, type ContentType } from "@/lib/admin-content-types";

const NOUN: Record<ContentType, [string, string]> = {
  books:   ["book", "books"],
  courses: ["course", "courses"],
  music:   ["music list", "music lists"],
};

/** Settings → Account → What do you create? Controls which content types the admin menu shows. */
export function ContentTypesSettings() {
  const router = useRouter();
  const toast  = useToast();
  const [types,  setTypes]  = useState<ContentType[] | null>(null);
  const [saved,  setSaved]  = useState<ContentType[]>([]);
  const [counts, setCounts] = useState<ContentCounts>({ books: 0, courses: 0, music: 0 });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");

  useEffect(() => {
    fetch("/api/admin/content-types")
      .then((r) => r.json())
      .then((d) => {
        if (!Array.isArray(d.types)) return;
        setTypes(d.types); setSaved(d.types); setCounts(d.counts);
      })
      .catch(() => {});
  }, []);

  // Land on this section from the sidebar's "+ Add …" link.
  useEffect(() => {
    if (types && window.location.hash === "#content-types") {
      document.getElementById("content-types")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [types]);

  function toggle(t: ContentType) {
    setError("");
    setTypes((cur) => (cur ?? []).includes(t) ? (cur ?? []).filter((x) => x !== t) : [...(cur ?? []), t]);
  }

  async function save() {
    if (!types || types.length === 0) { setError("Choose at least one."); return; }
    setSaving(true); setError("");
    try {
      const res  = await fetch("/api/admin/content-types", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ types }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Save failed");
      setTypes(json.types); setSaved(json.types);
      toast("success", "Menu updated.");
      router.refresh(); // the sidebar is rendered by the layout
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  const dirty = !!types && (types.length !== saved.length || types.some((t) => !saved.includes(t)));

  return (
    <section id="content-types" className="bg-white rounded-xl border border-gray-200 p-6 mb-6 scroll-mt-20">
      <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-1">
        <LayoutGrid className="h-4 w-4 text-gray-400" />
        What do you create?
      </h2>
      <p className="text-sm text-gray-500 mb-4">
        Your admin menu shows the tools for what you tick here. You can change this at any time.
      </p>

      {!types ? (
        <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
      ) : (
        <div className="space-y-2">
          {CONTENT_TYPES.map((t) => {
            const n = counts[t];
            const hasContent = n > 0;
            return (
              <label key={t} className={`flex items-start gap-3 text-sm ${hasContent ? "cursor-not-allowed" : "cursor-pointer"}`}>
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-gray-300"
                  checked={types.includes(t)}
                  disabled={hasContent}
                  onChange={() => toggle(t)}
                />
                <span>
                  <span className="font-medium text-gray-900">{CONTENT_TYPE_LABELS[t]}</span>
                  {hasContent && (
                    <span className="block text-xs text-gray-500">
                      Always shown: you have {n} {NOUN[t][n === 1 ? 0 : 1]}.
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      )}

      {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

      <div className="mt-4">
        <Button onClick={save} disabled={saving || !dirty}>
          {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving…</> : <><Check className="h-4 w-4 mr-2" />Save</>}
        </Button>
      </div>
    </section>
  );
}
