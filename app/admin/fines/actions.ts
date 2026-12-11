'use server'

import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/actionResult";
import { isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { FINE_STATUSES, parseAmount, type FineHistoryEntry, type FineStatus } from "@/lib/fines";
import { fetchFineHistory, toFineError } from "@/lib/fines-server";

const MAX_REASON_LENGTH = 500;

// Every action re-checks admin here; the database functions enforce it again,
// so this only produces friendlier errors.
async function requireAdmin() {
    if (!(await isAdmin())) throw new Error("Only admins can manage fines.");
    return createClient();
}

function eventIdFrom(formData: FormData): number {
    const eventId = Number(formData.get("eventId"));
    if (!Number.isInteger(eventId) || eventId <= 0) throw new Error("Missing event.");
    return eventId;
}

function text(formData: FormData, name: string): string {
    const value = formData.get(name);
    return typeof value === "string" ? value.trim() : "";
}

/**
 * Sets one student's fine for one event: its status (unpaid, paid or waived),
 * its amount (blank follows the event's fine) and why.
 */
export async function resolveFine(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
    const supabase = await requireAdmin();

    const userId = text(formData, "userId");
    const status = text(formData, "status") as FineStatus;
    const amount = parseAmount(text(formData, "amount"));
    const reason = text(formData, "reason");

    if (!userId) return { error: "Missing student." };
    if (!FINE_STATUSES.includes(status)) return { fieldErrors: { status: "Pick a status." } };
    if (amount === undefined) return { fieldErrors: { amount: "Enter an amount like 50 or 25.50." } };
    if (reason.length > MAX_REASON_LENGTH) {
        return { fieldErrors: { reason: `Keep the reason under ${MAX_REASON_LENGTH} characters.` } };
    }

    const { error } = await supabase.rpc("resolve_fine", {
        p_event_id: eventIdFrom(formData),
        p_user_id: userId,
        p_status: status,
        p_amount: amount,
        p_reason: reason || null,
    });
    if (error) return { error: toFineError(error) };

    refresh();
    return { success: true };
}

/** A fine's history, loaded when its dialog opens. */
export async function loadFineHistory(
    eventId: number,
    userId: string,
): Promise<{ data: FineHistoryEntry[]; error?: undefined } | { data?: undefined; error: string }> {
    if (!(await isAdmin())) return { error: "Only admins can view fine history." };
    try {
        return { data: await fetchFineHistory(eventId, userId) };
    } catch (error) {
        console.error("[fines] couldn't load history:", error);
        return { error: "Couldn't load this fine's history." };
    }
}

function ids(formData: FormData, name: string): number[] {
    return formData
        .getAll(name)
        .map(Number)
        .filter((id) => Number.isInteger(id) && id > 0);
}

/**
 * An event's fine and who has to attend. The form lists every course and year
 * level as a checkbox, checked when required, so unchecked ones are exempt.
 */
export async function updateEventFines(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
    const supabase = await requireAdmin();

    const amount = parseAmount(text(formData, "fineAmount"));
    if (amount === undefined) return { fieldErrors: { fineAmount: "Enter an amount like 50 or 25.50." } };

    const required = (name: string) => new Set(ids(formData, name));
    const requiredCourses = required("requiredCourse");
    const requiredYears = required("requiredYearLevel");

    const { error } = await supabase.rpc("set_event_fines", {
        p_event_id: eventIdFrom(formData),
        p_fine_amount: amount ?? 0,
        p_exempt_course_ids: ids(formData, "course").filter((id) => !requiredCourses.has(id)),
        p_exempt_yearlevel_ids: ids(formData, "yearLevel").filter((id) => !requiredYears.has(id)),
    });
    if (error) return { error: toFineError(error) };

    refresh();
    return { success: true };
}
