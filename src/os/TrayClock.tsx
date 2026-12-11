import { useEffect, useId, useRef, useState } from "react";
import { useClock } from "./hooks";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** A month as weeks of day numbers, with nulls before the 1st and after the last day. */
export function monthGrid(year: number, month: number): (number | null)[][] {
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

function Calendar() {
  const today = new Date();
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const title = new Date(view.year, view.month, 1).toLocaleDateString([], { month: "long", year: "numeric" });
  const shift = (by: number) =>
    setView(({ year, month }) => {
      const d = new Date(year, month + by, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  const isToday = (day: number) =>
    day === today.getDate() && view.month === today.getMonth() && view.year === today.getFullYear();

  return (
    <div className="calendar">
      <div className="calendar__head">
        <button type="button" className="bevel" aria-label="Previous month" onClick={() => shift(-1)}>
          ‹
        </button>
        <span aria-live="polite">{title}</span>
        <button type="button" className="bevel" aria-label="Next month" onClick={() => shift(1)}>
          ›
        </button>
      </div>
      <table>
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map((d, i) => (
              <th key={i} scope="col" abbr={WEEKDAY_NAMES[i]}>
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthGrid(view.year, view.month).map((week, w) => (
            <tr key={w}>
              {week.map((day, d) => (
                <td
                  key={d}
                  className={day && isToday(day) ? "is-today" : undefined}
                  aria-current={day && isToday(day) ? "date" : undefined}
                >
                  {day ?? ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The taskbar clock; click it for this month's calendar. */
export function TrayClock() {
  const time = useClock();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupId = useId();
  const date = new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div
      className="tray-clock"
      ref={rootRef}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="taskbar__clock"
        title={date}
        aria-label={`${time}, ${date}. Calendar`}
        aria-expanded={open}
        aria-controls={open ? popupId : undefined}
        onClick={() => setOpen(!open)}
      >
        {time}
      </button>
      {open && (
        <div id={popupId} className="tray-clock__popup" role="dialog" aria-label="Calendar">
          <Calendar />
        </div>
      )}
    </div>
  );
}
