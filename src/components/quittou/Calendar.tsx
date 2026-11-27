import { eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, isToday, startOfMonth, startOfWeek } from "date-fns";
import { isLate, type Debt } from "@/lib/quittou";

/** Only days with commitments get a selection/panel; empty days stay plain. */
export function useDaySelection(all: Debt[], inMonth: Debt[], monthKey: string, selected: string | null) {
  const today = format(new Date(), "yyyy-MM-dd");
  const has = (k: string) => all.some(d => d.due === k);
  const fallback = today.startsWith(monthKey) && has(today) ? today : (inMonth.find(d => d.due >= today)?.due ?? inMonth[0]?.due ?? "");
  const selKey = selected === "none" ? "" : selected && selected.startsWith(monthKey) && has(selected) ? selected : fallback;
  const dayDebts = selKey ? all.filter(d => d.due === selKey) : [];
  return { selKey, dayDebts };
}

export function MonthCalendar({ month, all, selKey, onSelect, compact }: { month: Date; all: Debt[]; selKey: string; onSelect: (k: string) => void; compact?: boolean }) {
  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(month)), end: endOfWeek(endOfMonth(month)) });
  return (
    <div className={compact ? "cal-compact" : ""}>
      <div className="calendar-grid">
        {["D", "S", "T", "Q", "Q", "S", "S"].map((w, i) => <span key={i} className="calendar-weekday">{w}</span>)}
        {days.map(day => {
          const key = format(day, "yyyy-MM-dd");
          const list = all.filter(d => d.due === key);
          const marks = [list.some(d => d.paid) && "paid", list.some(d => !d.paid && !isLate(d)) && "due", list.some(isLate) && "late"].filter(Boolean) as string[];
          return (
            <button key={key} type="button" onClick={() => onSelect(list.length ? key : "none")} aria-pressed={selKey === key}
              className={`calendar-day ${isSameMonth(day, month) ? "" : "is-out"} ${marks.length ? "has-marks" : ""} ${selKey === key ? "is-selected" : ""} ${isToday(day) ? "is-today" : ""}`}>
              {format(day, "d")}
              {marks.length > 0 && <span className="cal-dots" aria-hidden>{marks.map(m => <i key={m} className={`dot dot-${m}`} />)}</span>}
            </button>
          );
        })}
      </div>
      <div className="legend"><span><i className="dot dot-paid" />Pago</span><span><i className="dot dot-due" />Pendente</span><span><i className="dot dot-late" />Atrasado</span></div>
    </div>
  );
}
