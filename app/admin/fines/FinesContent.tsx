"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import Select from "@/components/Select";
import { toast } from "@/components/Toaster";
import { settle } from "@/lib/actionResult";
import {
  FINE_PAGE_SIZE,
  FINE_STATUS_LABELS,
  FINE_STATUSES,
  fineName,
  fineQueryHref,
  formatPeso,
  type AdminFine,
  type FineFilter,
  type FineOption,
  type FinePage,
  type FineQuery,
} from "@/lib/fines";
import LocalTime from "@/app/attendance/LocalTime";
import {
  EmptyState,
  FINE_DOTS,
  FineBadge,
  Frame,
  Icon,
  Initials,
  PageHeader,
  PanelHeader,
  StatStrip,
} from "@/app/attendance/ui";
import { resolveFine } from "./actions";
import FineDialog, { type FineChange } from "./FineDialog";

/** How long typing in the search box waits before asking the server. */
const SEARCH_DEBOUNCE_MS = 300;

const EDIT_BUTTON =
  "flex cursor-pointer items-center gap-1.5 rounded-md border border-rule bg-paper px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap text-navy transition-colors duration-150 hover:border-navy/30 hover:bg-[#e6f3ff] focus-visible:outline-2 focus-visible:outline-blue disabled:cursor-not-allowed disabled:opacity-50";

/** Ties a row to its fine: one student, one event. */
function fineKey(fine: Pick<AdminFine, "event_id" | "user_id">): string {
  return `${fine.event_id}:${fine.user_id}`;
}

type PendingFine = AdminFine & { pending?: boolean };

function applyChange(fines: PendingFine[], change: FineChange): PendingFine[] {
  return fines.map((fine) => {
    if (fineKey(fine) !== fineKey(change)) return fine;
    const amount = change.amount ?? (change.status === "pending" ? fine.event_amount : fine.amount);
    return {
      ...fine,
      status: change.status,
      amount,
      adjusted: amount !== fine.event_amount,
      amount_due: change.status === "pending" ? amount : 0,
      reason: change.reason || null,
      updated_at: new Date().toISOString(),
      pending: true,
    };
  });
}

export default function FinesContent({
  query,
  events,
  fines,
  total,
  page,
  totals,
  failed,
}: FinePage & { query: FineQuery; events: FineOption[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchInput, setSearchInput] = useState(query.search);
  // The search this page last asked for, and the last one the server answered.
  const [requestedSearch, setRequestedSearch] = useState(query.search);
  const [shownSearch, setShownSearch] = useState(query.search);
  const [isNavigating, startNavigation] = useTransition();
  const [, startSaving] = useTransition();
  const [shown, applyOptimistic] = useOptimistic<PendingFine[], FineChange>(fines, applyChange);
  // By key so the dialog follows the row when the page refreshes with saved data.
  const [editing, setEditing] = useState<string | null>(null);
  const editingFine = editing ? shown.find((fine) => fineKey(fine) === editing) : undefined;

  const pageCount = Math.max(1, Math.ceil(total / FINE_PAGE_SIZE));
  const pageStart = page * FINE_PAGE_SIZE;
  const allCount = totals.pending.count + totals.paid.count + totals.waived.count;
  const selectedEvent = events.find((event) => event.id === query.eventId);

  // Filtering, searching and paging all happen on the server; the URL holds
  // what's shown so it survives a reload and the back button.
  function navigate(next: Partial<FineQuery>) {
    const target = { ...query, search: searchInput, ...next };
    setRequestedSearch(target.search.trim());
    startNavigation(() => router.replace(fineQueryHref(pathname, target), { scroll: false }));
  }

  // The search changed without this page asking (the back button): show it in
  // the box, or the debounce below would send the old text straight back.
  if (query.search !== shownSearch) {
    setShownSearch(query.search);
    if (query.search !== requestedSearch) {
      setRequestedSearch(query.search);
      setSearchInput(query.search);
    }
  }

  // Search once typing pauses rather than on every key.
  useEffect(() => {
    if (searchInput.trim() === query.search) return;
    const timer = setTimeout(() => navigate({ search: searchInput, page: 0 }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // navigate changes every render; the timer only cares about the input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput, query.search]);

  /** Shows the change at once; the action refreshes the page, or a toast says why it failed. */
  function save(fine: AdminFine, change: FineChange) {
    setEditing(null);
    const formData = new FormData();
    formData.set("eventId", String(change.event_id));
    formData.set("userId", change.user_id);
    formData.set("status", change.status);
    formData.set("amount", change.amount === null ? "" : String(change.amount));
    formData.set("reason", change.reason);

    startSaving(async () => {
      applyOptimistic(change);
      const result = await settle(resolveFine({}, formData));
      const error = result.error ?? ("fieldErrors" in result ? Object.values(result.fieldErrors ?? {})[0] : undefined);
      if (error) toast(`Couldn't update ${fineName(fine)}'s fine. ${error}`);
    });
  }

  const filters: { value: FineFilter; label: string; count: number }[] = [
    { value: "all", label: "All", count: allCount },
    ...FINE_STATUSES.map((status) => ({ value: status, label: FINE_STATUS_LABELS[status], count: totals[status].count })),
  ];

  return (
    <>
      <PageHeader
        back={{ href: "/admin", label: "Admin console" }}
        eyebrow="SOE HUB / ADMIN PANEL / FINES"
        title="Fines"
        description="Students who missed or were rejected from an event owe its fine. Record payments made in person, adjust or waive fines, and note why."
        actions={
          <Link href="/admin/attendance" className="btn ghost rounded-lg px-4 py-2 text-[13.5px]">
            <Icon name="sliders" />
            Event fine settings
          </Link>
        }
      />

      <Frame className="animate-fade-in-up p-0">
        <StatStrip
          columns="grid-cols-1 sm:grid-cols-3"
          stats={[
            {
              label: `Unpaid · ${totals.pending.count}`,
              value: formatPeso(totals.pending.total),
              dot: FINE_DOTS.pending,
            },
            {
              label: `Collected · ${totals.paid.count}`,
              value: formatPeso(totals.paid.total),
              dot: FINE_DOTS.paid,
            },
            {
              label: `Waived · ${totals.waived.count}`,
              value: formatPeso(totals.waived.total),
              dot: FINE_DOTS.waived,
            },
          ]}
        />
        {selectedEvent && (
          <p className="mono mb-0 border-t border-rule-soft px-4 py-2 text-[10.5px] text-ink-soft">
            Totals for {selectedEvent.label} only.
          </p>
        )}
      </Frame>

      <Frame className={`animate-fade-in-up mt-6 p-0 [animation-delay:0.06s] ${isNavigating ? "opacity-70" : ""}`}>
        <PanelHeader icon="receipt" title="All fines">
          <span className="mono text-[11px] text-ink-soft">
            {total} fine{total === 1 ? "" : "s"}
          </span>
        </PanelHeader>

        {/* ───────── Toolbar ───────── */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-rule-soft px-5 py-3">
          <div className="relative w-full sm:w-[280px]">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft">
              <Icon name="search" size={14} />
            </span>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, ID, course, event"
              aria-label="Search fines"
              autoComplete="off"
              className="mb-0 rounded-lg py-2 pr-8 pl-9 text-[13px] shadow-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  navigate({ search: "", page: 0 });
                }}
                aria-label="Clear search"
                className="animate-pop-in absolute top-1/2 right-2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-ink-soft transition-colors duration-150 hover:bg-[rgba(0,0,0,0.06)] hover:text-navy-deep"
              >
                <Icon name="x" size={12} />
              </button>
            )}
          </div>

          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
            {filters.map((option) => {
              const active = query.filter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => navigate({ filter: option.value, page: 0 })}
                  aria-pressed={active}
                  className={`mono flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] tracking-[0.04em] uppercase transition-colors duration-150 ${
                    active
                      ? "border-navy bg-navy text-white"
                      : "border-rule bg-transparent text-ink-soft hover:bg-[rgba(0,0,0,0.05)] hover:text-navy-deep"
                  }`}
                >
                  {option.value !== "all" && <span className={`size-1.5 rounded-full ${FINE_DOTS[option.value]}`} />}
                  {option.label}
                  <span className={`rounded px-1 tabular-nums ${active ? "bg-white/15" : "bg-vellum-2"}`}>
                    {option.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="w-full sm:ml-auto sm:w-[260px]">
            <Select
              compact
              aria-label="Filter by event"
              value={query.eventId ? String(query.eventId) : ""}
              onChange={(value) => navigate({ eventId: value ? Number(value) : null, page: 0 })}
              options={[
                { value: "", label: "All events" },
                ...events.map((event) => ({
                  value: String(event.id),
                  label: event.detail ? `${event.label} (${event.detail.toLowerCase()})` : event.label,
                })),
              ]}
            />
          </div>
        </div>

        {/* ───────── Table ───────── */}
        {failed ? (
          <EmptyState icon="alert" title="COULDN'T LOAD FINES">
            Something went wrong reading the fines. Reload the page to try again.
          </EmptyState>
        ) : shown.length === 0 ? (
          <EmptyState icon={allCount === 0 ? "coins" : "search"} title={allCount === 0 ? "NO FINES" : "NO MATCHES"}>
            {allCount === 0
              ? "Fines show up here once check-in closes for an event with a fine. Set an event's fine on its attendance page."
              : "No fines match this search or filter."}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-rule-soft bg-vellum/50">
                  {["Student", "Event", "Reason fined", "Amount", "Status", "Last change", ""].map((label) => (
                    <th
                      key={label}
                      scope="col"
                      className="mono px-5 py-3 text-[10px] font-normal tracking-[0.08em] whitespace-nowrap text-ink-soft uppercase"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-rule-soft">
                {shown.map((fine, index) => (
                  <tr
                    key={fineKey(fine)}
                    aria-busy={fine.pending || undefined}
                    className={`group animate-fade-in transition-[background-color,opacity] duration-150 hover:bg-vellum/40 ${
                      fine.pending ? "opacity-60" : ""
                    }`}
                    style={{ animationDelay: `${Math.min(index, 12) * 25}ms` }}
                  >
                    <td className="px-5 py-3.5 shadow-[inset_3px_0_0_transparent] transition-shadow duration-150 group-hover:shadow-[inset_3px_0_0_var(--orange)]">
                      <span className="flex items-center gap-3">
                        <span className="mono flex size-9 shrink-0 items-center justify-center rounded-full border border-navy bg-vellum text-[11.5px] font-semibold text-navy-deep">
                          <Initials first={fine.first_name} last={fine.last_name} />
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold whitespace-nowrap text-navy-deep">{fineName(fine)}</span>
                          <span className="mono block text-[11px] whitespace-nowrap text-ink-soft">
                            {[fine.student_id, fine.course, fine.year_level].filter(Boolean).join(" · ") || "—"}
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="block max-w-[220px] truncate font-medium text-ink">{fine.event_name}</span>
                      <span className="mono block text-[11px] text-ink-soft">
                        <LocalTime value={fine.event_start} format="date" />
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-[12.5px] whitespace-nowrap text-ink-soft">
                      {!fine.liable ? (
                        <span className="text-blue">Now marked present</span>
                      ) : fine.attendance_status === "rejected" ? (
                        "Rejected at check-in"
                      ) : (
                        "Absent"
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`font-display block text-[15px] font-semibold tabular-nums ${
                          fine.status === "waived" ? "text-ink-soft line-through" : "text-navy-deep"
                        }`}
                      >
                        {formatPeso(fine.amount)}
                      </span>
                      {fine.adjusted && (
                        <span className="mono block text-[10px] text-orange">
                          Adjusted from {formatPeso(fine.event_amount)}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="flex flex-col items-start gap-1">
                        <FineBadge status={fine.status} />
                        {!fine.liable && fine.status === "paid" && (
                          <span className="mono text-[10px] whitespace-nowrap text-[#b3261e]">Refund due?</span>
                        )}
                      </span>
                    </td>
                    <td className="max-w-[240px] px-5 py-3.5">
                      {fine.updated_at ? (
                        <>
                          <span className="mono block text-[11px] whitespace-nowrap text-ink">
                            {fine.pending ? "Saving…" : <LocalTime value={fine.updated_at} format="short" />}
                            {fine.updated_by && !fine.pending && (
                              <span className="text-ink-soft"> &middot; {fine.updated_by}</span>
                            )}
                          </span>
                          {fine.reason && (
                            <span className="mt-1 block truncate text-[12px] text-ink-soft italic" title={fine.reason}>
                              {fine.reason}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-rule">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 pl-2 text-right">
                      <button
                        type="button"
                        onClick={() => setEditing(fineKey(fine))}
                        disabled={fine.pending}
                        className={EDIT_BUTTON}
                        aria-label={`Update ${fineName(fine)}'s fine for ${fine.event_name}`}
                      >
                        <Icon name="pen" size={12} />
                        Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ───────── Pager ───────── */}
        {!failed && total > 0 && (
          <div className="flex h-14 items-center justify-between gap-3 border-t border-rule-soft px-5">
            <span className="mono text-[10px] text-ink-soft">
              Showing {pageStart + 1}&ndash;{Math.min(pageStart + FINE_PAGE_SIZE, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn ghost rounded-lg px-2 py-1 text-xs"
                onClick={() => navigate({ page: Math.max(page - 1, 0) })}
                disabled={page === 0}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn ghost rounded-lg px-2 py-1 text-xs"
                onClick={() => navigate({ page: Math.min(page + 1, pageCount - 1) })}
                disabled={page >= pageCount - 1}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Frame>

      {editingFine && (
        <FineDialog
          fine={editingFine}
          onClose={() => setEditing(null)}
          onSave={(change) => save(editingFine, change)}
        />
      )}
    </>
  );
}

