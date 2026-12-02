"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { useToast } from "@/lib/use-toast";

type Data = {
  standardStartDays: number | null;
  standardStartOfferEndsAt: string | null;
  standardStartName: string | null;
  standardStartNameEndsAt: string | null;
  inPeriod: number;
  used: number;
};

/** "2027-01-06" for a date input, read in the browser's time zone. */
function toDateInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
/** End of the chosen day, in this browser's time zone. */
const endOfDay = (d: string) => (d ? new Date(`${d}T23:59:59`).toISOString() : null);
const fmt = (iso: string) => new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });

// The 30-day Standard start: normally always on for every new account (and Free
// authors who opt in, once). A holiday name can be layered on top with its own
// end date; after it the plain name and navy/gold styling come back by themselves.
export function StandardStartPanel() {
  const toast = useToast();
  const [data, setData] = useState<Data | null>(null);
  const [days, setDays] = useState("");
  const [name, setName] = useState("");
  const [nameEnds, setNameEnds] = useState("");
  const [stopOn, setStopOn] = useState("");
  const [saving, setSaving] = useState(false);

  function load(d: Data) {
    setData(d);
    setDays(d.standardStartDays ? String(d.standardStartDays) : "");
    setName(d.standardStartName ?? "");
    setNameEnds(toDateInput(d.standardStartNameEndsAt));
    setStopOn(toDateInput(d.standardStartOfferEndsAt));
  }

  useEffect(() => { fetch("/api/super-admin/standard-start").then((r) => r.json()).then(load).catch(() => {}); }, []);

  async function save(turnOff = false) {
    if (turnOff && !window.confirm("Switch the 30-day Standard start off? New sign-ups will start on Free. Authors already in their 30 days keep them until they end.")) return;
    setSaving(true);
    try {
      const res = await fetch("/api/super-admin/standard-start", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          days: turnOff ? null : days,
          name,
          nameEndsAt: endOfDay(nameEnds),
          offerEndsAt: endOfDay(stopOn),
        }),
      });
      const json = await res.json();
      if (!res.ok) { toast("error", json.error ?? "Save failed"); return; }
      load(json);
      toast("success", turnOff ? "Switched off" : "Saved");
    } finally {
      setSaving(false);
    }
  }

  if (!data) return <div className="flex items-center gap-2 text-sm text-gray-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>;

  const now = new Date();
  const stop = data.standardStartOfferEndsAt ? new Date(data.standardStartOfferEndsAt) : null;
  const live = !!data.standardStartDays && (!stop || stop > now);
  const labelLive = !!data.standardStartName && (!data.standardStartNameEndsAt || new Date(data.standardStartNameEndsAt) > now);

  return (
    <div className="space-y-5">
      <p className={`rounded-lg px-3 py-2 text-sm ${live ? "bg-green-50 text-green-800 border border-green-200" : "bg-gray-50 text-gray-600 border border-gray-200"}`}>
        {live ? (
          <>
            On: new accounts get <strong>{data.standardStartDays} days of Standard</strong> free
            {stop ? <>, until the offer stops on <strong>{fmt(stop.toISOString())}</strong></> : <>, always</>}.
            {" "}Shown as <strong>{labelLive ? data.standardStartName : "30-day Standard start"}</strong>
            {labelLive && data.standardStartNameEndsAt ? <> until {fmt(data.standardStartNameEndsAt)}, then the plain name</> : null}.
          </>
        ) : "Off: new accounts start on the Free plan."}
        {" "}{data.inPeriod} author{data.inPeriod === 1 ? "" : "s"} in their 30 days now · {data.used} used in total.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">
          <span className="block text-xs font-medium text-gray-600 mb-1">Free days on Standard</span>
          <input type="number" min={1} max={90} value={days} onChange={(e) => setDays(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm" />
        </label>
        <label className="text-sm">
          <span className="block text-xs font-medium text-gray-600 mb-1">Stop the offer on (normally empty)</span>
          <input type="date" value={stopOn} onChange={(e) => setStopOn(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm" />
        </label>
      </div>

      <div className="rounded-lg border border-gray-200 p-4 space-y-3">
        <p className="text-sm font-semibold text-gray-800">Holiday name (optional)</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            <span className="block text-xs font-medium text-gray-600 mb-1">Name shown to authors</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Christmas Special"
              className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm" />
          </label>
          <label className="text-sm">
            <span className="block text-xs font-medium text-gray-600 mb-1">Show the holiday name until</span>
            <input type="date" value={nameEnds} onChange={(e) => setNameEnds(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm" />
          </label>
        </div>
        <p className="text-xs text-gray-500">
          After that day the promo goes back to &quot;30-day Standard start&quot; in navy and gold. The 30 days keep running.
          Names with Christmas, holiday, festive or New Year get the red and gold holiday look.
        </p>
      </div>

      <p className="text-xs text-gray-500">
        Dates run to 11:59 pm in your time zone. Once per account; paying and trial accounts don&apos;t qualify. Changing the days affects new starts only.
      </p>

      <div className="flex gap-2">
        <button type="button" onClick={() => save(false)} disabled={saving || !days}
          className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          <Check className="h-4 w-4" /> {saving ? "Saving…" : "Save"}
        </button>
        {data.standardStartDays && (
          <button type="button" onClick={() => save(true)} disabled={saving}
            className="rounded-md px-3 py-1.5 text-sm font-semibold text-gray-600 hover:bg-gray-100">
            Switch off
          </button>
        )}
      </div>
    </div>
  );
}
