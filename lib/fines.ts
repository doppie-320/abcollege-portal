// Shared fine types and helpers, safe to import from client components.
// The rules live in Postgres: see supabase/migrations/20261211120000_fines.sql.

import type { AttendanceStatus } from "@/lib/attendance";

/** pending: still owed · paid: an admin recorded the payment · waived: an admin cancelled it. */
export type FineStatus = "pending" | "paid" | "waived";

export const FINE_STATUSES: readonly FineStatus[] = ["pending", "paid", "waived"];

export const FINE_STATUS_LABELS: Record<FineStatus, string> = {
  pending: "Unpaid",
  paid: "Paid",
  waived: "Waived",
};

/** A student's own fine, from my_fines(). */
export type MyFine = {
  event_id: number;
  event_name: string;
  event_start: string;
  /** Null when they never checked in. */
  attendance_status: AttendanceStatus | null;
  /** False for a paid fine they no longer owe (their attendance was corrected). */
  liable: boolean;
  status: FineStatus;
  amount: number;
  /** An admin set an amount other than the event's. */
  adjusted: boolean;
  amount_due: number;
  reason: string | null;
  updated_at: string | null;
};

/** One row of the admin list, from admin_fines(). */
export type AdminFine = MyFine & {
  event_amount: number;
  user_id: string;
  student_id: string | null;
  first_name: string | null;
  last_name: string | null;
  course: string | null;
  year_level: string | null;
  updated_by: string | null;
};

export type FineTotals = Record<FineStatus, { count: number; total: number }>;

export const NO_FINE_TOTALS: FineTotals = {
  pending: { count: 0, total: 0 },
  paid: { count: 0, total: 0 },
  waived: { count: 0, total: 0 },
};

/** One change to a fine; see fine_history_report. */
export type FineHistoryEntry = {
  id: number;
  event_id: number;
  user_id: string;
  action: "adjusted" | "paid" | "waived" | "reopened";
  status: FineStatus;
  /** Null follows the event's fine. */
  amount: number | null;
  previous_status: FineStatus;
  previous_amount: number | null;
  reason: string | null;
  actor: string | null;
  happened_at: string;
};

/** An event's fine settings, for the attendance page's fines panel. */
export type EventFineSettings = {
  fine_amount: number;
  exemptCourseIds: number[];
  exemptYearLevelIds: number[];
};

export type FineOption = { id: number; label: string; detail?: string };

// Fines -----------------------------------------------------------------------

export const FINE_PAGE_SIZE = 20;

export type FineFilter = "all" | FineStatus;

/** What the admin fines page is showing. `page` is 0-based. */
export type FineQuery = {
  filter: FineFilter;
  eventId: number | null;
  search: string;
  page: number;
};

export type FinePage = {
  fines: AdminFine[];
  /** How many fines match the filters, across every page. */
  total: number;
  /** The page actually shown, which is the last one when the URL asked past it. */
  page: number;
  totals: FineTotals;
  failed: boolean;
};

const DEFAULT_FILTER: FineFilter = "pending";
const FILTERS: readonly FineFilter[] = ["all", ...FINE_STATUSES];
const MAX_SEARCH_LENGTH = 100;

type SearchParams = Record<string, string | string[] | undefined>;

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Reads ?status=, ?event=, ?q= and ?page= (1-based) from the fines page's URL. */
export function parseFineQuery(params: SearchParams): FineQuery {
  const status = firstParam(params.status);
  const event = Number.parseInt(firstParam(params.event) ?? "", 10);
  const page = Number.parseInt(firstParam(params.page) ?? "", 10);

  return {
    filter: FILTERS.find((filter) => filter === status) ?? DEFAULT_FILTER,
    eventId: Number.isInteger(event) && event > 0 ? event : null,
    search: (firstParam(params.q) ?? "").trim().slice(0, MAX_SEARCH_LENGTH),
    page: Number.isFinite(page) && page > 1 ? page - 1 : 0,
  };
}

/** The fines page's URL for a query, leaving out the defaults. */
export function fineQueryHref(pathname: string, query: FineQuery): string {
  const params = new URLSearchParams();
  if (query.filter !== DEFAULT_FILTER) params.set("status", query.filter);
  if (query.eventId) params.set("event", String(query.eventId));
  const search = query.search.trim().slice(0, MAX_SEARCH_LENGTH);
  if (search) params.set("q", search);
  if (query.page > 0) params.set("page", String(query.page + 1));

  const queryString = params.toString();
  return queryString ? `${pathname}?${queryString}` : pathname;
}

// Money -----------------------------------------------------------------------

const PESO = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

export function formatPeso(amount: number): string {
  return PESO.format(amount);
}

/**
 * Reads a typed amount: blank is null, anything else must be zero or more with
 * at most two decimal places. Returns undefined when it isn't a valid amount.
 */
export function parseAmount(value: string): number | null | undefined {
  const trimmed = value.replace(/[₱,\s]/g, "");
  if (!trimmed) return null;
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(trimmed)) return undefined;
  return Number(trimmed);
}

export function fineName(fine: Pick<AdminFine, "first_name" | "last_name">): string {
  return [fine.last_name, fine.first_name].filter(Boolean).join(", ") || "Unnamed student";
}
