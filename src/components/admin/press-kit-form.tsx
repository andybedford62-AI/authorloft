"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Highlight, PressKitIssue } from "@/lib/press-kit-data";

type TextKey =
  | "tagline" | "synopsis" | "bio" | "isbnPaperback" | "isbnHardcover" | "isbnEbook"
  | "qrUrl" | "qrLabel" | "scene" | "mood";

interface PressKitFormProps {
  bookId:   string;
  saved:    Record<TextKey, string> & { highlights: Highlight[] };
  /** What the flyer uses when a field is left blank. */
  defaults: { tagline: string | null; synopsis: string; bio: string; qrUrl: string; qrLabel: string };
  bookIsbn: string | null;
  issues:   PressKitIssue[];
}

const inputClass =
  "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

export function PressKitForm({ bookId, saved, defaults, bookIsbn, issues }: PressKitFormProps) {
  const router = useRouter();
  // Boxes that follow the book page or profile until changed.
  const followed = {
    tagline: defaults.tagline ?? "", synopsis: defaults.synopsis, bio: defaults.bio,
    qrUrl: defaults.qrUrl, qrLabel: defaults.qrLabel,
  };
  const followedKeys = Object.keys(followed) as (keyof typeof followed)[];
  const [values, setValues] = useState(() => {
    const start = { ...saved };
    for (const key of followedKeys) start[key] = saved[key] || followed[key];
    return start;
  });
  const [highlights, setHighlights] = useState<Highlight[]>(
    Array.from({ length: 5 }, (_, i) => saved.highlights[i] ?? { heading: "", line: "" }),
  );
  const [saving, setSaving]   = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      // Unchanged text is saved as blank, so later book page edits still flow through.
      const entries = { ...values };
      for (const key of followedKeys) {
        if (entries[key].trim() === followed[key].trim()) entries[key] = "";
      }
      const res = await fetch(`/api/admin/press-kit/${bookId}`, {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ ...entries, highlights }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Save failed");
      setMessage({ ok: true, text: "Saved!" });
      router.refresh(); // re-checks the missing-field list
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  }

  const field = (key: TextKey, label: string, hint?: string, rows?: number) => {
    const props = {
      id: key,
      value: values[key],
      className: inputClass,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setValues((v) => ({ ...v, [key]: e.target.value })),
    };
    return (
      <div className="space-y-1.5">
        <label htmlFor={key} className="block text-sm font-medium text-gray-700">{label}</label>
        {rows ? <textarea rows={rows} {...props} /> : <input type="text" {...props} />}
        {hint && <p className="text-xs text-gray-400">{hint}</p>}
      </div>
    );
  };

  const section = "bg-white border border-gray-200 rounded-xl p-6 space-y-5";

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
      {issues.length > 0 && (
        <section className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-800">
            <AlertCircle className="h-4 w-4" /> To check before the flyer
          </p>
          <ul className="space-y-1 text-sm text-amber-800">
            {issues.map((i, n) => (
              <li key={n}>
                <strong>{i.field}:</strong> {i.message}{" "}
                {i.fixHref && <Link href={i.fixHref} className="underline">Fix</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={section}>
        <h2 className="text-base font-semibold text-gray-900">Book copy</h2>
        {field("tagline", "Tagline", "12 words or fewer. Filled from your short description's opening line, if it is short.")}
        {field("synopsis", "Synopsis", "80–90 words works best. Filled from your book page; clear it to go back to that.", 6)}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-gray-700 mb-1.5">Five highlights</legend>
          {highlights.map((h, i) => (
            <div key={i} className="grid sm:grid-cols-3 gap-2">
              {(["heading", "line"] as const).map((part) => (
                <input
                  key={part}
                  type="text"
                  aria-label={`Highlight ${i + 1} ${part}`}
                  placeholder={part === "heading" ? `Heading ${i + 1} (2–5 words)` : "One line (14 words max)"}
                  value={h[part]}
                  onChange={(e) =>
                    setHighlights((rows) => rows.map((r, n) => (n === i ? { ...r, [part]: e.target.value } : r)))
                  }
                  className={`${inputClass} ${part === "line" ? "sm:col-span-2" : ""}`}
                />
              ))}
            </div>
          ))}
        </fieldset>
        {field("bio", "Author bio", "45–55 words works best. Filled from your profile; clear it to go back to that.", 4)}
      </section>

      <section className={section}>
        <h2 className="text-base font-semibold text-gray-900">ISBNs</h2>
        {bookIsbn && (
          <div className="space-y-1.5 text-xs text-gray-500">
            <p>ISBN on the book page: {bookIsbn}. The flyer shows it as “ISBN” unless you assign it to a format:</p>
            <div className="flex flex-wrap gap-2">
              {([["isbnPaperback", "Paperback"], ["isbnHardcover", "Hardcover"], ["isbnEbook", "Ebook"]] as const).map(([key, name]) => (
                <button key={key} type="button" onClick={() => setValues((v) => ({ ...v, [key]: bookIsbn }))}
                  className="px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50">
                  Use as {name}
                </button>
              ))}
            </div>
          </div>
        )}
        {field("isbnPaperback", "Paperback ISBN")}
        {field("isbnHardcover", "Hardcover ISBN")}
        {field("isbnEbook", "Ebook ISBN")}
      </section>

      <section className={section}>
        <h2 className="text-base font-semibold text-gray-900">QR code and artwork</h2>
        {field("qrUrl", "QR link", "Your public book page unless you change it.")}
        {field("qrLabel", "QR label")}
        {field("scene", "Background scene", "For art prompts, e.g. a sunken wreck at night.")}
        {field("mood", "Mood", "e.g. suspenseful")}
      </section>

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={saving}>
          {saving
            ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving…</>
            : <><Check className="h-4 w-4 mr-2" />Save Changes</>}
        </Button>
        {message && (
          <span role="status" className={`text-sm ${message.ok ? "text-green-600 font-medium" : "text-red-600"}`}>
            {message.text}
          </span>
        )}
      </div>
    </form>
  );
}
