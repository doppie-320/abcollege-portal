import type { PostgrestError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
  FINE_PAGE_SIZE,
  NO_FINE_TOTALS,
  type AdminFine,
  type EventFineSettings,
  type FineHistoryEntry,
  type FineOption,
  type FinePage,
  type FineQuery,
  type FineTotals,
  type MyFine,
} from "@/lib/fines";

/**
 * Database functions raise FINE_* (and EVENT_*) codes with a readable hint;
 * pass those through and hide anything else.
 */
export function toFineError(error: PostgrestError): string {
  if (error.message.startsWith("FINE_") || error.message.startsWith("EVENT_")) {
    return error.hint || error.message;
  }
  console.error("Fine error:", error);
  return "Something went wrong. Please try again.";
}

/** numeric columns arrive as numbers, but be safe if one comes back as a string. */
function money(value: unknown): number {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

function toMyFine(row: MyFine): MyFine {
  return { ...row, amount: money(row.amount), amount_due: money(row.amount_due) };
}

/** The signed-in student's fines, newest event first. */
export async function fetchMyFines(): Promise<MyFine[]> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("my_fines");
  if (error) throw error;

  return (data as MyFine[]).map(toMyFine);
}

type AdminFineRow = AdminFine & { total_count: number };

type TotalsRow = {
  pending_count: number;
  pending_total: number;
  paid_count: number;
  paid_total: number;
  waived_count: number;
  waived_total: number;
};

/**
 * One page of fines for the admin fines page, filtered in the database. The
 * functions only answer admins, so this is safe to start before the admin
 * check finishes.
 */
export async function fetchFinePage({ filter, eventId, search, page }: FineQuery): Promise<FinePage> {
  const supabase = await createClient();

  const fetchRows = (pageIndex: number, limit = FINE_PAGE_SIZE) =>
    supabase.rpc("admin_fines", {
      p_event_id: eventId,
      p_status: filter === "all" ? null : filter,
      p_search: search || null,
      p_limit: limit,
      p_offset: pageIndex * FINE_PAGE_SIZE,
    });

  const [rowsResult, totalsResult] = await Promise.all([
    fetchRows(page),
    supabase.rpc("fine_totals", { p_event_id: eventId }).single<TotalsRow>(),
  ]);

  if (rowsResult.error || totalsResult.error) {
    console.error("[fines] couldn't load fines:", (rowsResult.error ?? totalsResult.error)?.message);
    return { fines: [], total: 0, page: 0, totals: NO_FINE_TOTALS, failed: true };
  }

  let rows = (rowsResult.data ?? []) as AdminFineRow[];
  let pageIndex = page;

  // Asked for a page past the end (an old link, or the last fine on it was
  // just resolved): show the last page instead of an empty one.
  if (rows.length === 0 && page > 0) {
    const probe = await fetchRows(0, 1);
    const total = Number((probe.data as AdminFineRow[] | null)?.[0]?.total_count ?? 0);
    pageIndex = Math.max(0, Math.ceil(total / FINE_PAGE_SIZE) - 1);

    if (total > 0) {
      const lastPage = await fetchRows(pageIndex);
      if (lastPage.error) {
        console.error("[fines] couldn't load fines:", lastPage.error.message);
        return { fines: [], total: 0, page: 0, totals: NO_FINE_TOTALS, failed: true };
      }
      rows = (lastPage.data ?? []) as AdminFineRow[];
    }
  }

  const totals = totalsResult.data;

  return {
    fines: rows.map((row) => ({
      ...withoutTotal(row),
      amount: money(row.amount),
      amount_due: money(row.amount_due),
      event_amount: money(row.event_amount),
    })),
    total: Number(rows[0]?.total_count ?? 0),
    page: pageIndex,
    totals: toTotals(totals),
    failed: false,
  };
}

function withoutTotal(row: AdminFineRow): AdminFine {
  const fine: Partial<AdminFineRow> = { ...row };
  delete fine.total_count;
  return fine as AdminFine;
}

function toTotals(row: TotalsRow | null): FineTotals {
  if (!row) return NO_FINE_TOTALS;
  return {
    pending: { count: Number(row.pending_count), total: money(row.pending_total) },
    paid: { count: Number(row.paid_count), total: money(row.paid_total) },
    waived: { count: Number(row.waived_count), total: money(row.waived_total) },
  };
}

/** One student's history for one event's fine, newest first. */
export async function fetchFineHistory(eventId: number, userId: string): Promise<FineHistoryEntry[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("fine_history_report")
    .select()
    .eq("event_id", eventId)
    .eq("user_id", userId)
    .order("happened_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;

  return (data as FineHistoryEntry[]).map((entry) => ({
    ...entry,
    amount: entry.amount === null ? null : money(entry.amount),
    previous_amount: entry.previous_amount === null ? null : money(entry.previous_amount),
  }));
}

/** Events that take attendance, newest first, for the fines page's event filter. */
export async function fetchFinedEventOptions(): Promise<FineOption[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("events")
    .select("event_id, event_name, fine_amount")
    .eq("takes_attendance", true)
    .order("event_start", { ascending: false });
  if (error) throw error;

  return data.map((event) => ({
    id: event.event_id,
    label: event.event_name,
    detail: money(event.fine_amount) > 0 ? undefined : "No fine",
  }));
}

/** Every course and year level, for the exemption checklists. */
export async function fetchFineGroups(): Promise<{ courses: FineOption[]; yearLevels: FineOption[] }> {
  const supabase = await createClient();

  const [courses, yearLevels] = await Promise.all([
    supabase.from("courses").select("id, name, short_name").order("id"),
    supabase.from("yearlevels").select("id, name").order("id"),
  ]);
  if (courses.error) throw courses.error;
  if (yearLevels.error) throw yearLevels.error;

  return {
    courses: courses.data.map((course) => ({ id: course.id, label: course.short_name, detail: course.name })),
    yearLevels: yearLevels.data.map((year) => ({ id: year.id, label: year.name })),
  };
}

export async function fetchEventFineSettings(eventId: number): Promise<EventFineSettings | null> {
  const supabase = await createClient();

  const [event, courses, yearLevels] = await Promise.all([
    supabase.from("events").select("fine_amount").eq("event_id", eventId).maybeSingle(),
    supabase.from("event_fine_exempt_courses").select("course_id").eq("event_id", eventId),
    supabase.from("event_fine_exempt_yearlevels").select("yearlevel_id").eq("event_id", eventId),
  ]);
  if (event.error) throw event.error;
  if (courses.error) throw courses.error;
  if (yearLevels.error) throw yearLevels.error;
  if (!event.data) return null;

  return {
    fine_amount: money(event.data.fine_amount),
    exemptCourseIds: courses.data.map((row) => row.course_id),
    exemptYearLevelIds: yearLevels.data.map((row) => row.yearlevel_id),
  };
}

export async function fetchEventFineTotals(eventId: number): Promise<FineTotals> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("fine_totals", { p_event_id: eventId }).single<TotalsRow>();
  if (error) throw error;

  return toTotals(data);
}
