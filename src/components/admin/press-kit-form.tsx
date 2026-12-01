"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Highlight, PressKitIssue } from "@/lib/press-kit-data";
import { PALETTES, PALETTE_KEYS, type PaletteKey } from "@/lib/press-kit-palettes";
import { LIMITS, overLimit, wordCount, type PressKitLimit } from "@/lib/press-kit-limits";

type TextKey =
  | "heading" | "tagline" | "synopsis" | "bio" | "isbnPaperback" | "isbnHardcover" | "isbnEbook"
  | "qrUrl" | "qrLabel";

interface PressKitFormProps {
  bookId:   string;
  palette:  PaletteKey;
  saved:    Record<TextKey, string> & { highlights: Highlight[] };
  /** What the flyer uses when a field is left blank. */
  defaults: { heading: string; tagline: string | null; synopsis: string; bio: string; qrUrl: string; qrLabel: string };
  bookIsbn: string | null;
  issues:   PressKitIssue[];
}

/** Live word and character count: red over the maximum, amber under the minimum. */
function Counter({ text, limit }: { text: string; limit: PressKitLimit }) {
  const words = wordCount(text);
  const over = overLimit(text, limit);
  const short = words > 0 && words < limit.min;
  return (
    <p className={`text-xs ${over ? "text-red-600 font-medium" : short ? "text-amber-700" : "text-gray-500"}`}>
      {words} / {limit.maxWords} words · {text.trim().length} / {limit.maxChars} characters
      {over ? " · Too long" : short ? ` · Aim for at least ${limit.min} words` : ""}
    </p>
  );
}

/** The limit for a text box, if it has one. "heading" alone means a highlight's heading in LIMITS. */
function limitFor(key: TextKey): PressKitLimit | undefined {
  if (key === "heading") return LIMITS.promoHeading;
  return (LIMITS as Partial<Record<TextKey, PressKitLimit>>)[key];
}

const inputClass =
  "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

export function PressKitForm({ bookId, palette: savedPalette, saved, defaults, bookIsbn, issues }: PressKitFormProps) {
  const router = useRouter();
  // Boxes that follow the book page or profile until changed.
  const followed = {
    heading: defaults.heading, tagline: defaults.tagline ?? "", synopsis: defaults.synopsis, bio: defaults.bio,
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
  const [palette, setPalette] = useState<PaletteKey>(savedPalette);
  const [saving, setSaving]   = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Only text the author changed can block saving; untouched text is saved as blank.
  const changed = (key: keyof typeof followed) => values[key].trim() !== followed[key].trim();
  const tooLong = [
    ...(["heading", "tagline", "synopsis", "bio", "qrLabel"] as const)
      .filter((key) => changed(key) && overLimit(values[key], limitFor(key)!))
      .map((key) => (key === "qrLabel" ? "QR label" : key === "heading" ? "promo heading" : key)),
    ...highlights.flatMap((h, i) =>
      overLimit(h.heading, LIMITS.heading) || overLimit(h.line, LIMITS.line) ? [`highlight ${i + 1}`] : []),
  ];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (tooLong.length) return;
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
        body:    JSON.stringify({ ...entries, highlights, palette }),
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
        {limitFor(key) && <Counter text={values[key]} limit={limitFor(key)!} />}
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
            <AlertCircle className="h-4 w-4" /> To check before the promo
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
        <h2 className="text-base font-semibold text-gray-900">Colors</h2>
        <div role="radiogroup" aria-label="Color palette" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {PALETTE_KEYS.map((key) => {
            const p = PALETTES[key];
            return (
              <button key={key} type="button" role="radio" aria-checked={palette === key} onClick={() => setPalette(key)}
                className={`text-left rounded-lg border p-2 space-y-1.5 ${palette === key ? "border-blue-600 ring-2 ring-blue-200" : "border-gray-200 hover:bg-gray-50"}`}>
                <span className="flex h-8 rounded overflow-hidden" aria-hidden>
                  <span className="flex-1" style={{ background: `linear-gradient(180deg, ${p.top}, ${p.bottom})` }} />
                  <span className="w-1/3" style={{ background: p.accent }} />
                </span>
                <span className="block text-sm font-medium text-gray-800">{p.label}</span>
                <span className="block text-xs text-gray-500">{p.suits}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-gray-500">Save to update the preview. Premium plans can still set a custom accent color in Appearance, which replaces the palette accent.</p>
      </section>

      <section className={section}>
        <h2 className="text-base font-semibold text-gray-900">Book copy</h2>
        {field("heading", "Promo heading", "Printed at the top, e.g. New Release. Clear it to go back to Book Promo.")}
        {field("tagline", "Tagline", "Filled from your short description's opening line, if it is short.")}
        {field("synopsis", "Synopsis", "80–90 words works best. Filled from your book page; clear it to go back to that.", 6)}
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-gray-700 mb-1.5">Inside the Book (highlights)</legend>
          <div className="text-xs text-gray-600 bg-blue-50 border border-blue-100 rounded-lg p-3 space-y-1">
            <p>Add 3–5 reasons for someone to read or cover your book. They appear as a list under “Inside the Book”. Leave them all blank to hide the list.</p>
            <p>Think about: the hook or mystery, who it is for, themes or lessons, real-life expertise, or what makes it different.</p>
            <p><strong>Example heading:</strong> A festive mystery</p>
            <p><strong>Example line:</strong> Young readers follow clues to find a missing Christmas stocking.</p>
          </div>
          {highlights.map((h, i) => (
            <div key={i} className="grid sm:grid-cols-3 gap-2">
              {(["heading", "line"] as const).map((part) => (
                <div key={part} className={`space-y-1 ${part === "line" ? "sm:col-span-2" : ""}`}>
                  <input
                    type="text"
                    aria-label={`Highlight ${i + 1} ${part}`}
                    placeholder={part === "heading" ? `Heading ${i + 1} (2–5 words)` : "One sentence explaining it"}
                    value={h[part]}
                    onChange={(e) =>
                      setHighlights((rows) => rows.map((r, n) => (n === i ? { ...r, [part]: e.target.value } : r)))
                    }
                    className={inputClass}
                  />
                  {h[part] && <Counter text={h[part]} limit={LIMITS[part]} />}
                </div>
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
            <p>ISBN on the book page: {bookIsbn}. It is used automatically. To label it for a format:</p>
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
        <h2 className="text-base font-semibold text-gray-900">QR code</h2>
        {field("qrUrl", "QR link", "Your public book page unless you change it.")}
        {field("qrLabel", "QR label")}
      </section>

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={saving || tooLong.length > 0}>
          {saving
            ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving…</>
            : <><Check className="h-4 w-4 mr-2" />Save Changes</>}
        </Button>
        {tooLong.length > 0 && (
          <span role="alert" className="text-sm text-red-600">Shorten to save: {tooLong.join(", ")}.</span>
        )}
        {message && (
          <span role="status" className={`text-sm ${message.ok ? "text-green-600 font-medium" : "text-red-600"}`}>
            {message.text}
          </span>
        )}
      </div>
    </form>
  );
}
