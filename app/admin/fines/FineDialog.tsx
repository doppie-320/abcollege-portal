"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  FINE_STATUS_LABELS,
  FINE_STATUSES,
  fineName,
  formatPeso,
  parseAmount,
  type AdminFine,
  type FineHistoryEntry,
  type FineStatus,
} from "@/lib/fines";
import { useBackdropDismiss } from "@/lib/useBackdropDismiss";
import LocalTime from "@/app/attendance/LocalTime";
import { FIELD_LABEL, FINE_DOTS, FineBadge, Icon, PersonChip, type IconName } from "@/app/attendance/ui";
import { loadFineHistory } from "./actions";

/** What the admin chose; `amount` null means "no specific amount" (see resolve_fine). */
export type FineChange = {
  event_id: number;
  user_id: string;
  status: FineStatus;
  amount: number | null;
  reason: string;
};

const SUBTLE_FIELD =
  "mb-0 w-full rounded-[5px] border border-rule bg-paper px-3 py-2 text-[13.5px] text-ink shadow-none focus:border-[#b9ae92] focus:shadow-[0_0_0_3px_rgba(19,42,77,0.08)] focus:outline-none";

const SUBMIT_LABELS: Record<FineStatus, string> = {
  pending: "Save as unpaid",
  paid: "Mark as paid",
  waived: "Waive fine",
};

const REASON_PLACEHOLDERS: Record<FineStatus, string> = {
  pending: "e.g. Reduced for arriving late",
  paid: "e.g. Paid in cash, OR #1234",
  waived: "e.g. Excused with a medical certificate",
};

function describe(entry: FineHistoryEntry): { title: string; icon: IconName; dot: string } {
  switch (entry.action) {
    case "paid":
      return { title: "Marked as paid", icon: "check", dot: FINE_DOTS.paid };
    case "waived":
      return { title: "Waived", icon: "x", dot: FINE_DOTS.waived };
    case "reopened":
      return { title: "Reopened as unpaid", icon: "history", dot: FINE_DOTS.pending };
    default:
      return { title: "Adjusted", icon: "pen", dot: "bg-navy" };
  }
}

/** Update one student's fine, and see every earlier change to it. */
export default function FineDialog({
  fine,
  onClose,
  onSave,
}: {
  fine: AdminFine;
  onClose: () => void;
  onSave: (change: FineChange) => void;
}) {
  const backdrop = useBackdropDismiss(onClose);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<FineStatus>(fine.status === "pending" ? "paid" : fine.status);
  // Only an adjusted amount is filled in; blank keeps following the event (or the current amount).
  const [amount, setAmount] = useState(fine.adjusted ? fine.amount.toFixed(2) : "");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [history, setHistory] = useState<FineHistoryEntry[] | null>(null);
  const [historyError, setHistoryError] = useState("");

  const blankAmount = status === "pending" ? fine.event_amount : fine.amount;
  const typed = parseAmount(amount);
  const effective = typed === undefined ? null : (typed ?? blankAmount);
  const unchanged = status === fine.status && effective === fine.amount && !reason.trim();

  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    loadFineHistory(fine.event_id, fine.user_id)
      .then((result) => {
        if (cancelled) return;
        if (result.error) setHistoryError(result.error);
        else setHistory(result.data ?? []);
      })
      .catch(() => !cancelled && setHistoryError("Couldn't load this fine's history."));
    return () => {
      cancelled = true;
    };
  }, [fine.event_id, fine.user_id, fine.updated_at]);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (typed === undefined) {
      setError("Enter an amount like 50 or 25.50.");
      return;
    }
    if (status === "pending" && effective === 0) {
      setError("An unpaid fine needs an amount. To clear it, waive it instead.");
      return;
    }
    onSave({ event_id: fine.event_id, user_id: fine.user_id, status, amount: typed, reason: reason.trim() });
  }

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[100] flex items-end justify-center bg-[rgba(13,30,56,0.55)] backdrop-blur-[2px] sm:items-center sm:p-6"
      {...backdrop}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fine-heading"
        onClick={(e) => e.stopPropagation()}
        className="animate-pop-in flex max-h-full w-full max-w-[540px] flex-col overflow-hidden rounded-t-lg border border-rule bg-paper shadow-[0_24px_60px_rgba(13,30,56,0.35)] sm:max-h-[min(760px,100%)] sm:rounded-lg"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b-[3px] border-orange bg-navy py-2.5 pr-3 pl-[18px]">
          <span className="mono min-w-0 truncate text-[11.5px] tracking-[0.08em] text-navy-tint">
            FINE / {fine.event_name.toUpperCase()}
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex shrink-0 cursor-pointer rounded border-none bg-white/[0.12] p-[5px] text-paper transition-colors duration-150 hover:bg-white/[0.24] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-grid"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="h-[3px] shrink-0 bg-yellow" aria-hidden="true" />

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="px-5 pt-5">
            <h2 id="fine-heading" className="mb-0 text-[19px] leading-tight">
              Update fine
            </h2>
            <p className="mono mt-1 mb-0 text-[11px] text-ink-soft">
              {fine.event_name} &middot; <LocalTime value={fine.event_start} format="date" /> &middot; event fine{" "}
              {formatPeso(fine.event_amount)}
            </p>
            <PersonChip
              first={fine.first_name}
              last={fine.last_name}
              detail={[fine.student_id, fine.course, fine.year_level].filter(Boolean).join(" · ") || "—"}
              aside={
                <span className="flex flex-col items-end gap-1">
                  <span className="font-display text-[15px] font-semibold text-navy-deep tabular-nums">
                    {formatPeso(fine.amount)}
                  </span>
                  <FineBadge status={fine.status} />
                </span>
              }
            />
            {!fine.liable && (
              <p className="mt-3 mb-0 flex items-start gap-1.5 rounded-lg border border-dashed border-[#b3261e]/40 bg-[#b3261e]/[0.04] px-3 py-2 text-[12px] text-ink-soft">
                <span className="mt-px text-[#b3261e]">
                  <Icon name="alert" size={13} />
                </span>
                {fineName(fine)} paid this fine, but no longer owes it: their attendance was corrected or they were
                exempted. If you refund them, waive the fine and note the refund.
              </p>
            )}
          </div>

          <form onSubmit={submit} className="flex flex-col gap-4 px-5 pt-5">
            <div>
              <span className={FIELD_LABEL} id="fine-status-label">
                Status
              </span>
              <div
                role="radiogroup"
                aria-labelledby="fine-status-label"
                className="flex gap-0.5 rounded-[5px] border border-rule bg-paper p-0.5"
              >
                {FINE_STATUSES.map((option) => (
                  <label key={option} className="m-0 flex-1 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value={option}
                      checked={status === option}
                      onChange={() => {
                        setStatus(option);
                        setError("");
                      }}
                      className="peer sr-only"
                    />
                    <span className="mono flex items-center justify-center gap-1.5 rounded-[3px] px-3 py-[7px] text-[11px] tracking-[0.04em] text-ink-soft uppercase transition-colors duration-150 peer-checked:bg-[#E6F3FF] peer-checked:text-navy peer-focus-visible:outline-2 peer-focus-visible:outline-blue hover:bg-vellum-2 peer-checked:hover:bg-[#E6F3FF]">
                      <span className={`size-1.5 rounded-full ${FINE_DOTS[option]}`} />
                      {FINE_STATUS_LABELS[option]}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <label className="m-0">
              <span className={FIELD_LABEL}>Amount</span>
              <span className="relative block">
                <span className="mono pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-ink-soft">
                  &#8369;
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setError("");
                  }}
                  placeholder={blankAmount.toFixed(2)}
                  aria-invalid={typed === undefined || undefined}
                  className={`${SUBTLE_FIELD} pl-7 font-mono tabular-nums`}
                />
              </span>
              <span className="mt-1 block text-[11.5px] font-normal text-ink-soft">
                {status === "pending"
                  ? `Blank = the event's fine (${formatPeso(fine.event_amount)}), and follows it if it changes. Type an amount to adjust it.`
                  : `Blank = ${formatPeso(fine.amount)}. ${status === "paid" ? "The amount collected" : "The amount waived"} is saved with the fine.`}
              </span>
            </label>

            <label className="m-0">
              <span className={FIELD_LABEL}>Reason (optional)</span>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder={REASON_PLACEHOLDERS[status]}
                className={`${SUBTLE_FIELD} resize-y`}
              />
              <span className="mt-1 block text-[11.5px] font-normal text-ink-soft">
                Saved in the history below. The student sees the latest reason with their fine.
              </span>
            </label>

            {error && (
              <p role="alert" className="animate-fade-in mb-0 flex items-start gap-1.5 text-[12px] font-medium text-[#b3261e]">
                <span aria-hidden="true">&#9888;</span>
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" className="btn ghost rounded-lg px-4 py-2 text-[13px]" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" disabled={unchanged} className="btn rounded-lg px-4 py-2 text-[13px]">
                <Icon name="check" size={13} />
                {SUBMIT_LABELS[status]}
              </button>
            </div>
          </form>

          {/* ───────── History ───────── */}
          <div className="mt-5 border-t border-rule-soft px-5 pt-4 pb-5">
            <h3 className="mono mb-3 flex items-center gap-1.5 text-[10px] font-normal tracking-[0.1em] text-ink-soft uppercase">
              <Icon name="history" size={11} />
              History
            </h3>
            {historyError ? (
              <p className="mb-0 text-[12.5px] text-[#b3261e]">{historyError}</p>
            ) : history === null ? (
              <p className="mono mb-0 text-[11px] text-ink-soft">Loading…</p>
            ) : history.length === 0 ? (
              <p className="mb-0 text-[12.5px] text-ink-soft">
                No changes yet. This fine is {formatPeso(fine.event_amount)}, the event&apos;s fine.
              </p>
            ) : (
              <ol className="relative m-0 list-none p-0">
                <span aria-hidden="true" className="absolute top-2 bottom-2 left-[11px] w-px bg-rule" />
                {history.map((entry, index) => {
                  const { title, icon, dot } = describe(entry);
                  return (
                    <li key={entry.id} className="relative flex gap-3 pb-3 last:pb-0">
                      <span
                        className={`relative z-[1] mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-paper text-paper ${dot} ${
                          index === 0 ? "ring-2 ring-navy/15" : ""
                        }`}
                      >
                        <Icon name={icon} size={11} />
                      </span>
                      <div className="min-w-0 flex-1 rounded-lg border border-rule-soft bg-vellum/30 px-3 py-2">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-[13px] font-semibold text-navy-deep">{title}</span>
                          <span className="mono text-[11px] text-ink tabular-nums">
                            {entry.amount === null ? "event's fine" : formatPeso(entry.amount)}
                            {entry.previous_amount !== null && entry.previous_amount !== entry.amount && (
                              <span className="text-ink-soft"> (was {formatPeso(entry.previous_amount)})</span>
                            )}
                          </span>
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="mono text-[11px] text-ink">
                            <LocalTime value={entry.happened_at} format="datetime" />
                          </span>
                          {entry.actor && <span className="text-[11.5px] text-ink-soft">by {entry.actor}</span>}
                        </span>
                        {entry.reason && (
                          <p className="mt-1.5 mb-0 border-l-2 border-orange/60 pl-2 text-[12px] text-ink-soft italic [overflow-wrap:anywhere]">
                            {entry.reason}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
