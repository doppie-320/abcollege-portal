"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPeso, type EventFineSettings, type FineOption, type FineTotals } from "@/lib/fines";
import { FIELD_LABEL, Icon } from "@/app/attendance/ui";
import { updateEventFines } from "@/app/admin/fines/actions";
import ActionForm from "../ActionForm";

const SUBTLE_FIELD =
  "mb-0 w-full rounded-[5px] border border-rule bg-paper px-3 py-2 text-[13.5px] text-ink shadow-none focus:border-[#b9ae92] focus:shadow-[0_0_0_3px_rgba(19,42,77,0.08)] focus:outline-none";

/**
 * Checkbox chips, checked = must attend. Every option also goes in a hidden
 * field so the action knows which unchecked ones to exempt.
 */
function RequiredGroup({
  legend,
  name,
  allName,
  options,
  exempt,
}: {
  legend: string;
  name: string;
  allName: string;
  options: FineOption[];
  exempt: number[];
}) {
  const [required, setRequired] = useState(() => new Set(options.map((o) => o.id).filter((id) => !exempt.includes(id))));
  const everyone = required.size === options.length;

  function toggle(id: number) {
    setRequired((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <fieldset aria-labelledby={`${name}-label`} className="m-0 min-w-0 border-none p-0">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span id={`${name}-label`} className={`${FIELD_LABEL} mb-0`}>
          {legend}
        </span>
        <button
          type="button"
          onClick={() => setRequired(everyone ? new Set() : new Set(options.map((o) => o.id)))}
          className="mono cursor-pointer rounded border-none bg-transparent px-1.5 py-0.5 text-[10px] tracking-[0.04em] text-blue uppercase hover:bg-[#e6f3ff] hover:text-navy"
        >
          {everyone ? "Clear all" : "Select all"}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <label key={option.id} className="m-0 cursor-pointer" title={option.detail}>
            <input type="hidden" name={allName} value={option.id} />
            <input
              type="checkbox"
              name={name}
              value={option.id}
              checked={required.has(option.id)}
              onChange={() => toggle(option.id)}
              className="peer sr-only"
            />
            <span className="mono flex items-center gap-1.5 rounded-md border border-dashed border-rule bg-transparent px-2 py-1 text-[10.5px] tracking-[0.02em] text-ink-soft line-through decoration-ink-soft/50 transition-colors duration-150 peer-checked:border-solid peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-checked:no-underline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-blue">
              {option.label}
            </span>
          </label>
        ))}
      </div>
      <span className="mt-1 block text-[11.5px] font-normal text-ink-soft">
        {everyone
          ? "Everyone must attend."
          : required.size === 0
            ? "Nobody is required, so nobody will be fined."
            : `${options.length - required.size} exempt (struck through).`}
      </span>
    </fieldset>
  );
}

/** The event's fine amount, who has to attend, and a summary of its fines. */
export default function FineSettings({
  eventId,
  takesAttendance,
  settings,
  courses,
  yearLevels,
  totals,
}: {
  eventId: number;
  takesAttendance: boolean;
  settings: EventFineSettings;
  courses: FineOption[];
  yearLevels: FineOption[];
  totals: FineTotals;
}) {
  const finesHref = `/admin/fines?event=${eventId}&status=all`;
  const count = totals.pending.count + totals.paid.count + totals.waived.count;

  return (
    <>
      <ActionForm action={updateEventFines} className="flex flex-col gap-4">
        <input type="hidden" name="eventId" value={eventId} />

        <label className="m-0">
          <span className={FIELD_LABEL}>Fine per absence</span>
          <span className="relative block">
            <span className="mono pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-ink-soft">
              &#8369;
            </span>
            <input
              type="text"
              name="fineAmount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              defaultValue={settings.fine_amount > 0 ? settings.fine_amount.toFixed(2) : ""}
              className={`${SUBTLE_FIELD} pl-7 font-mono tabular-nums`}
            />
          </span>
          <span className="mt-1 block text-[11.5px] font-normal text-ink-soft">
            Charged to required students who were absent or rejected, once check-in closes. Blank or 0 = no fine.
            Unpaid fines follow changes to this amount; paid and waived ones keep theirs.
          </span>
        </label>

        <RequiredGroup
          legend="Required courses"
          name="requiredCourse"
          allName="course"
          options={courses}
          exempt={settings.exemptCourseIds}
        />
        <RequiredGroup
          legend="Required year levels"
          name="requiredYearLevel"
          allName="yearLevel"
          options={yearLevels}
          exempt={settings.exemptYearLevelIds}
        />

        {!takesAttendance && (
          <p className="mb-0 flex items-start gap-1.5 rounded-lg border border-dashed border-orange/50 bg-orange/[0.05] px-3 py-2 text-[12px] text-ink-soft">
            <span className="mt-px text-orange">
              <Icon name="alert" size={13} />
            </span>
            This event doesn&apos;t take attendance, so nobody is fined until you turn attendance on.
          </p>
        )}

        <button type="submit" className="btn self-end rounded-lg px-4 py-2 text-[13px]">
          <Icon name="check" size={13} />
          Save fines
        </button>
      </ActionForm>

      <div className="mt-4 rounded-lg border border-dashed border-navy/30 bg-[#e6f3ff]/60 px-3.5 py-2.5">
        <span className="mono mb-1 flex items-center justify-between gap-2 text-[10px] tracking-[0.08em] text-blue uppercase">
          <span className="flex items-center gap-1.5">
            <Icon name="coins" size={11} />
            Fines so far
          </span>
          {count > 0 && (
            <Link href={finesHref} className="group flex items-center gap-1 text-blue no-underline hover:text-navy">
              Review
              <span className="transition-transform duration-150 group-hover:translate-x-0.5">
                <Icon name="arrowRight" size={11} />
              </span>
            </Link>
          )}
        </span>
        {count === 0 ? (
          <p className="mb-0 text-[12.5px] text-navy-deep">None yet. Fines appear here after check-in closes.</p>
        ) : (
          <p className="mb-0 text-[12.5px] font-medium text-navy-deep tabular-nums">
            {totals.pending.count} unpaid ({formatPeso(totals.pending.total)}) &middot; {totals.paid.count} paid (
            {formatPeso(totals.paid.total)}) &middot; {totals.waived.count} waived
          </p>
        )}
      </div>
    </>
  );
}
