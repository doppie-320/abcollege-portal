import { formatPeso, type MyFine } from "@/lib/fines";
import LocalTime from "./LocalTime";
import { EmptyState, FINE_DOTS, FineBadge, Frame, PanelHeader, StatStrip } from "./ui";

function why(fine: MyFine): string {
  if (!fine.liable) return "Attendance corrected";
  return fine.attendance_status === "rejected" ? "Rejected at check-in" : "Absent";
}

/** The student's own fines. Read-only: payments are made to the council and recorded by an admin. */
export default function MyFines({ fines }: { fines: MyFine[] }) {
  const owed = fines.reduce((sum, fine) => sum + fine.amount_due, 0);
  const unpaid = fines.filter((fine) => fine.status === "pending").length;
  const paid = fines.filter((fine) => fine.status === "paid").reduce((sum, fine) => sum + fine.amount, 0);

  return (
    <Frame className="animate-fade-in-up p-0 [animation-delay:0.12s]">
      <PanelHeader icon="coins" title="My fines">
        <span className="mono text-[11px] text-ink-soft">
          {fines.length} fine{fines.length === 1 ? "" : "s"}
        </span>
      </PanelHeader>

      {fines.length === 0 ? (
        <EmptyState icon="check" title="NO FINES">
          Missing a required event, or being rejected at check-in, adds its fine here.
        </EmptyState>
      ) : (
        <>
          <StatStrip
            columns="grid-cols-2"
            stats={[
              { label: `Owed · ${unpaid}`, value: formatPeso(owed), dot: FINE_DOTS.pending },
              { label: "Paid", value: formatPeso(paid), dot: FINE_DOTS.paid },
            ]}
          />
          {owed > 0 && (
            <p className="mb-0 border-t border-rule-soft bg-orange/[0.05] px-4 py-2.5 text-[12px] text-ink-soft">
              Pay the student council in person. An officer marks your fine as paid once they receive it.
            </p>
          )}
          <ul className="m-0 list-none divide-y divide-rule-soft border-t border-rule-soft">
            {fines.map((fine) => (
              <li key={fine.event_id} className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="mb-0.5 truncate text-[13.5px] font-semibold text-navy-deep">{fine.event_name}</p>
                  <p className="mono mb-0 text-[11px] text-ink-soft">
                    <LocalTime value={fine.event_start} format="date" /> &middot; {why(fine)}
                  </p>
                  {fine.reason && (
                    <p className="mt-1.5 mb-0 border-l-2 border-orange/60 pl-2 text-[12px] text-ink-soft italic [overflow-wrap:anywhere]">
                      {fine.reason}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={`font-display text-[15px] font-semibold tabular-nums ${
                      fine.status === "waived" ? "text-ink-soft line-through" : "text-navy-deep"
                    }`}
                  >
                    {formatPeso(fine.amount)}
                  </span>
                  <FineBadge status={fine.status} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Frame>
  );
}
