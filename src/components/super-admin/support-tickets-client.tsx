"use client";

import { useMemo, useState } from "react";
import { Check, Send, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";

type TicketType = "ISSUE" | "ENHANCEMENT" | "QUESTION";
type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "WONT_DO";

export type TicketRow = {
  id: string;
  type: TicketType;
  status: TicketStatus;
  subject: string;
  message: string;
  reply: string | null;
  adminNotes: string | null;
  authorName: string;
  authorEmail: string;
  createdAt: string;
  repliedAt: string | null;
};

const TYPE_LABEL: Record<TicketType, string> = {
  ISSUE: "Issue", ENHANCEMENT: "Enhancement", QUESTION: "Question",
};
const STATUS_LABEL: Record<TicketStatus, string> = {
  OPEN: "Open", IN_PROGRESS: "In progress", RESOLVED: "Resolved", WONT_DO: "Won't do",
};
const STATUS_CLS: Record<TicketStatus, string> = {
  OPEN: "bg-blue-50 text-blue-700",
  IN_PROGRESS: "bg-amber-50 text-amber-700",
  RESOLVED: "bg-green-50 text-green-700",
  WONT_DO: "bg-gray-100 text-gray-600",
};
const TYPE_CLS: Record<TicketType, string> = {
  ISSUE: "bg-red-50 text-red-700",
  ENHANCEMENT: "bg-purple-50 text-purple-700",
  QUESTION: "bg-gray-100 text-gray-600",
};

const inputCls =
  "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";

function TicketCard({
  ticket,
  onChange,
}: {
  ticket: TicketRow;
  onChange: (t: TicketRow) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [notes, setNotes] = useState(ticket.adminNotes ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function save(patch: Record<string, unknown>, okMsg: string) {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`/api/super-admin/support-tickets/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(d.error || "Could not save. Please try again.");
        return;
      }
      onChange({
        ...ticket,
        status: d.ticket.status,
        reply: d.ticket.reply,
        repliedAt: d.ticket.repliedAt,
        adminNotes: d.ticket.adminNotes,
      });
      if ("reply" in patch) {
        setReply("");
        setMsg(d.emailed ? "Reply saved and emailed." : "Reply saved, but the email could not be sent.");
      } else {
        setMsg(okMsg);
      }
    } catch {
      setMsg("Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-start gap-3 text-left p-4"
      >
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_CLS[ticket.type]}`}>
              {TYPE_LABEL[ticket.type]}
            </span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_CLS[ticket.status]}`}>
              {STATUS_LABEL[ticket.status]}
            </span>
            {ticket.repliedAt && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Check className="h-3 w-3" /> Replied
              </span>
            )}
          </div>
          <p className="font-medium text-gray-900 truncate">{ticket.subject}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {ticket.authorName} · {ticket.authorEmail} · {new Date(ticket.createdAt).toLocaleDateString()}
          </p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-gray-400 mt-1" /> : <ChevronDown className="h-4 w-4 text-gray-400 mt-1" />}
      </button>

      {open && (
        <div className="border-t border-gray-100 p-4 space-y-4">
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{ticket.message}</p>

          <div className="flex items-center gap-2">
            <label htmlFor={`st-${ticket.id}`} className="text-sm font-medium text-gray-700">Status</label>
            <select
              id={`st-${ticket.id}`}
              value={ticket.status}
              disabled={busy}
              onChange={(e) => save({ status: e.target.value }, "Status updated.")}
              className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm"
            >
              {(Object.keys(STATUS_LABEL) as TicketStatus[]).map((s) => (
                <option key={s} value={s}>{STATUS_LABEL[s]}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor={`rp-${ticket.id}`} className="text-sm font-medium text-gray-700">
              Reply to author (emailed, and shown in their Help &amp; Support tab)
            </label>
            {ticket.reply && (
              <div className="bg-green-50 border border-green-100 rounded-lg px-3 py-2 text-sm text-gray-700 whitespace-pre-wrap">
                <p className="text-xs text-gray-400 mb-1">
                  Last reply{ticket.repliedAt ? ` · ${new Date(ticket.repliedAt).toLocaleDateString()}` : ""}
                </p>
                {ticket.reply}
              </div>
            )}
            <textarea
              id={`rp-${ticket.id}`}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={4}
              placeholder={ticket.reply ? "Send a new reply (replaces the one shown to the author)…" : "Write your reply…"}
              className={`${inputCls} resize-none`}
            />
            <Button
              type="button"
              size="sm"
              disabled={busy || !reply.trim()}
              onClick={() => save({ reply }, "")}
            >
              <Send className="h-4 w-4 mr-2" /> Send reply
            </Button>
          </div>

          <div className="space-y-1">
            <label htmlFor={`nt-${ticket.id}`} className="text-sm font-medium text-gray-700">
              Private notes (never shown to the author)
            </label>
            <textarea
              id={`nt-${ticket.id}`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Dev notes, repro steps, links…"
              className={`${inputCls} resize-none`}
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy || notes === (ticket.adminNotes ?? "")}
              onClick={() => save({ adminNotes: notes }, "Notes saved.")}
            >
              <Check className="h-4 w-4 mr-2" /> Save notes
            </Button>
          </div>

          {msg && <p className="text-sm text-gray-600">{msg}</p>}
        </div>
      )}
    </div>
  );
}

export function SupportTicketsClient({ initialTickets }: { initialTickets: TicketRow[] }) {
  const [tickets, setTickets] = useState(initialTickets);
  const [statusFilter, setStatusFilter] = useState<"ACTIVE" | "ALL" | TicketStatus>("ACTIVE");
  const [typeFilter, setTypeFilter] = useState<"ALL" | TicketType>("ALL");

  const openCount = tickets.filter((t) => t.status === "OPEN").length;

  const visible = useMemo(
    () =>
      tickets.filter((t) => {
        if (typeFilter !== "ALL" && t.type !== typeFilter) return false;
        if (statusFilter === "ALL") return true;
        if (statusFilter === "ACTIVE") return t.status === "OPEN" || t.status === "IN_PROGRESS";
        return t.status === statusFilter;
      }),
    [tickets, statusFilter, typeFilter]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
        >
          <option value="ACTIVE">Open &amp; in progress</option>
          <option value="ALL">All statuses</option>
          {(Object.keys(STATUS_LABEL) as TicketStatus[]).map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </select>
        <select
          aria-label="Filter by type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
        >
          <option value="ALL">All types</option>
          {(Object.keys(TYPE_LABEL) as TicketType[]).map((t) => (
            <option key={t} value={t}>{TYPE_LABEL[t]}</option>
          ))}
        </select>
        <span className="text-sm text-gray-500">
          {openCount} open · {visible.length} shown
        </span>
      </div>

      {visible.length === 0 ? (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-8 text-center text-gray-500 text-sm">
          No tickets match.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((t) => (
            <TicketCard
              key={t.id}
              ticket={t}
              onChange={(u) => setTickets((prev) => prev.map((x) => (x.id === u.id ? u : x)))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
