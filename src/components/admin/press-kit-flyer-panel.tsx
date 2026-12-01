"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, Upload } from "lucide-react";
import { cspSafeImageSrc } from "@/lib/csp-safe-image";

interface PressKitFlyerPanelProps {
  bookId:        string;
  blockers:      string[];
  backgroundUrl: string | null;
  /** Changes after every save, so the preview is redrawn. */
  version:       number;
}

export function PressKitFlyerPanel({ bookId, blockers, backgroundUrl, version }: PressKitFlyerPanelProps) {
  const router = useRouter();
  const base = `/api/admin/press-kit/${bookId}`;
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState<"png" | "pdf" | null>(null);
  const ready = blockers.length === 0;

  // Fetched (not a plain <img src>) so a failure shows its reason.
  useEffect(() => {
    if (!ready) return;
    const abort = new AbortController();
    let url: string | null = null;
    setLoading(true);
    setError("");
    fetch(`${base}/export?format=preview`, { signal: abort.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Preview failed");
        url = URL.createObjectURL(await res.blob());
        setPreview(url);
      })
      .catch((err: Error) => { if (!abort.signal.aborted) { setPreview(null); setError(err.message); } })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => { abort.abort(); if (url) URL.revokeObjectURL(url); };
  }, [base, ready, version]);

  // Fetched so the buttons can show progress, block repeat taps and report failures.
  async function download(format: "png" | "pdf") {
    setDownloading(format);
    setError("");
    try {
      const res = await fetch(`${base}/export?format=${format}`);
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Download failed. Please try again.");
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? `book-promo.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      // Revoked later: some browsers read the file after the click returns.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed. Please try again.");
    } finally {
      setDownloading(null);
    }
  }

  async function changeBackground(init: RequestInit) {
    setUploading(true);
    setError("");
    try {
      const res = await fetch(`${base}/background`, init);
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Upload failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const button = "flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border";

  return (
    <section className="bg-white border border-gray-200 rounded-xl p-6 space-y-4 max-w-2xl">
      <h2 className="text-base font-semibold text-gray-900">Your promo</h2>
      <p className="text-xs text-gray-500">Save your changes below to update the preview.</p>

      {ready ? (
        <div className="flex flex-wrap gap-2">
          {(["png", "pdf"] as const).map((format) => (
            <button key={format} type="button" disabled={downloading !== null} onClick={() => download(format)}
              className={`${button} disabled:opacity-60 ${format === "png"
                ? "bg-blue-600 border-blue-600 text-white hover:bg-blue-700"
                : "border-blue-200 text-blue-600 hover:bg-blue-50"}`}>
              {downloading === format
                ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                : <Download className="h-3.5 w-3.5" />}
              {downloading === format ? "Preparing…" : `Download ${format.toUpperCase()}`}
            </button>
          ))}
        </div>
      ) : (
        <ul className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
          {blockers.map((b) => <li key={b}>{b}</li>)}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className={`${button} border-gray-200 text-gray-700 hover:bg-gray-50 cursor-pointer`}>
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          {backgroundUrl ? "Replace background" : "Upload background"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const body = new FormData();
              body.append("file", file);
              changeBackground({ method: "POST", body });
            }}
          />
        </label>
        {backgroundUrl && (
          <button type="button" disabled={uploading} onClick={() => changeBackground({ method: "DELETE" })}
            className="text-sm text-red-600 hover:underline">
            Remove background
          </button>
        )}
        <span className="text-xs text-gray-400">Portrait 4:5 art with no text, up to 4 MB.</span>
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {ready && loading && (
        <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Drawing preview…</p>
      )}
      {ready && preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cspSafeImageSrc(preview)} alt="Book promo preview" className="w-full max-w-md rounded-lg border border-gray-200" />
      )}
    </section>
  );
}
