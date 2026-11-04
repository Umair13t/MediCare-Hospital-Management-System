import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../api/api";
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, CalendarRange } from "lucide-react";

/**
 * WeeklyOverview — Weekly appointments chart (Mon–Sun).
 * Save as: Components/dashboard/WeeklyOverview.jsx  (replaces the old file)
 *
 * <WeeklyOverview appointments={appointments} />  → uses data from the dashboard (no extra API call)
 * <WeeklyOverview />                              → fetches /appointments/doctor by itself (old behaviour)
 */

const DAY = 24 * 60 * 60 * 1000;
const STATUSES = [
  { key: "completed", label: "Completed", color: "#16a34a" },
  { key: "confirmed", label: "Confirmed", color: "#2563eb" },
  { key: "pending", label: "Pending", color: "#f59e0b" },
  { key: "cancelled", label: "Cancelled", color: "#ef4444" },
];

const W = 720;
const H = 300;
const PAD = { top: 16, right: 12, bottom: 34, left: 34 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const mondayOf = (d) => {
  const s = startOfDay(d);
  return new Date(s.getTime() - ((s.getDay() + 6) % 7) * DAY);
};
const fmtShort = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

const niceMax = (n) => Math.max(4, Math.ceil(n / 4) * 4);

const topRounded = (x, y, w, h, r) => {
  const rr = Math.min(r, h);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
};

function buildWeek(appointments, weekStart) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStart.getTime() + i * DAY);
    return {
      date,
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      counts: { completed: 0, confirmed: 0, pending: 0, cancelled: 0 },
    };
  });
  appointments.forEach((a) => {
    if (!a.appointmentDate) return;
    const idx = Math.floor((startOfDay(new Date(a.appointmentDate)) - weekStart) / DAY);
    if (idx >= 0 && idx < 7 && days[idx].counts[a.status] !== undefined) {
      days[idx].counts[a.status] += 1;
    }
  });
  return days;
}

function WeeklyOverview({ appointments: appointmentsProp }) {
  const [fetched, setFetched] = useState([]);

  // Only fetch when the parent did not pass appointments
  useEffect(() => {
    if (appointmentsProp) return;
    const load = async () => {
      try {
        const response = await apiRequest("/appointments/doctor");
        setFetched(response.data?.appointments || response.appointments || []);
      } catch (error) {
        console.error("Weekly appointments error:", error);
      }
    };
    load();
  }, [appointmentsProp]);

  const appointments = appointmentsProp || fetched;

  const [offset, setOffset] = useState(0);
  const [hidden, setHidden] = useState([]);
  const [active, setActive] = useState(null);

  const todayStart = startOfDay(new Date());
  const weekStart = new Date(mondayOf(new Date()).getTime() + offset * 7 * DAY);
  const weekEnd = new Date(weekStart.getTime() + 6 * DAY);

  const visible = STATUSES.filter((s) => !hidden.includes(s.key));

  const { days, totals, prevTotal, max, busiest, avg } = useMemo(() => {
    const days = buildWeek(appointments, weekStart).map((d) => ({
      ...d,
      total: visible.reduce((s, st) => s + d.counts[st.key], 0),
    }));
    const prevDays = buildWeek(appointments, new Date(weekStart.getTime() - 7 * DAY));
    const prevTotal = prevDays.reduce(
      (s, d) => s + visible.reduce((x, st) => x + d.counts[st.key], 0),
      0,
    );
    const totals = Object.fromEntries(
      STATUSES.map((st) => [st.key, days.reduce((s, d) => s + d.counts[st.key], 0)]),
    );
    const sum = days.reduce((s, d) => s + d.total, 0);
    const busiest = sum ? days.reduce((b, d) => (d.total > b.total ? d : b), days[0]) : null;
    return {
      days,
      totals,
      prevTotal,
      max: niceMax(Math.max(...days.map((d) => d.total), 0)),
      busiest,
      avg: sum / 7,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointments, offset, hidden]);

  const total = days.reduce((s, d) => s + d.total, 0);
  const change = prevTotal === 0 ? (total === 0 ? 0 : 100) : Math.round(((total - prevTotal) / prevTotal) * 100);
  const finished = totals.completed + totals.cancelled;
  const completion = finished ? Math.round((totals.completed / finished) * 100) : 0;

  const slot = PLOT_W / 7;
  const barW = Math.min(44, slot * 0.52);
  const y = (v) => PAD.top + PLOT_H - (v / max) * PLOT_H;
  const baseY = PAD.top + PLOT_H;
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);

  const toggle = (key) =>
    setHidden((h) => (h.includes(key) ? h.filter((k) => k !== key) : [...h, key]));

  const activeDay = active !== null ? days[active] : null;
  const activeX = active !== null ? PAD.left + slot * active + slot / 2 : 0;

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <style>{`
        @keyframes wkGrow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
        .wk-bar { animation: wkGrow 650ms cubic-bezier(.2,.8,.2,1) both; }
        @media (prefers-reduced-motion: reduce) { .wk-bar { animation: none; } }
      `}</style>

      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-gray-200 px-6 py-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Weekly appointments</h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
            <CalendarRange size={14} />
            {fmtShort(weekStart)} – {fmtShort(weekEnd)}
            {offset === 0 && (
              <span className="ml-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                This week
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setOffset((o) => o - 1)}
            aria-label="Previous week"
            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => setOffset(0)}
            disabled={offset === 0}
            className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Today
          </button>
          <button
            onClick={() => setOffset((o) => o + 1)}
            aria-label="Next week"
            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-px bg-gray-200 dark:bg-gray-800 sm:grid-cols-4">
        {[
          {
            label: "Total",
            value: total,
            extra: (
              <span className={`inline-flex items-center gap-1 text-xs font-medium ${change >= 0 ? "text-green-600" : "text-red-600"}`}>
                {change >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {Math.abs(change)}% vs last week
              </span>
            ),
          },
          { label: "Completed", value: totals.completed, extra: <span className="text-xs text-gray-500 dark:text-gray-400">{completion}% completion</span> },
          { label: "Pending", value: totals.pending, extra: <span className="text-xs text-gray-500 dark:text-gray-400">Need action</span> },
          {
            label: "Busiest day",
            value: busiest ? busiest.label : "—",
            extra: <span className="text-xs text-gray-500 dark:text-gray-400">{busiest ? `${busiest.total} appointments` : "No data"}</span>,
          },
        ].map((s) => (
          <div key={s.label} className="bg-white px-6 py-4 dark:bg-gray-950">
            <p className="text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">{s.value}</p>
            <div className="mt-1">{s.extra}</div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="px-4 pb-2 pt-6 sm:px-6">
        <div className="relative" onMouseLeave={() => setActive(null)}>
          <svg
            key={`${offset}-${hidden.join()}`}
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`Appointments per day for ${fmtShort(weekStart)} to ${fmtShort(weekEnd)}`}
          >
            {/* grid */}
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={PAD.left}
                  x2={W - PAD.right}
                  y1={y(t)}
                  y2={y(t)}
                  className="stroke-gray-100 dark:stroke-gray-800"
                  strokeWidth="1"
                />
                <text x={PAD.left - 8} y={y(t)} textAnchor="end" dominantBaseline="central" className="fill-gray-400 text-[11px]">
                  {Math.round(t)}
                </text>
              </g>
            ))}

            {/* average line */}
            {avg > 0 && (
              <g>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(avg)} y2={y(avg)} stroke="#8b5cf6" strokeWidth="1.5" strokeDasharray="5 4" />
                <text x={W - PAD.right} y={y(avg) - 6} textAnchor="end" className="fill-violet-500 text-[10px] font-medium">
                  avg {avg.toFixed(1)}/day
                </text>
              </g>
            )}

            {/* bars */}
            {days.map((d, i) => {
              const cx = PAD.left + slot * i + slot / 2;
              const x = cx - barW / 2;
              const isToday = d.date.getTime() === todayStart.getTime();
              const isActive = active === i;
              let acc = 0;
              const segs = visible.filter((s) => d.counts[s.key] > 0);

              return (
                <g
                  key={i}
                  tabIndex={0}
                  role="group"
                  aria-label={`${d.label} ${fmtShort(d.date)}: ${d.total} appointments`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="cursor-pointer outline-none"
                >
                  {/* hover / today backdrop */}
                  <rect
                    x={cx - slot / 2 + 4}
                    y={PAD.top}
                    width={slot - 8}
                    height={PLOT_H}
                    rx="10"
                    className={
                      isActive
                        ? "fill-blue-50 dark:fill-blue-900/20"
                        : isToday
                          ? "fill-gray-50 dark:fill-gray-900"
                          : "fill-transparent"
                    }
                  />

                  {d.total === 0 ? (
                    <rect x={x} y={baseY - 3} width={barW} height="3" rx="1.5" className="fill-gray-200 dark:fill-gray-800" />
                  ) : (
                    <g
                      className="wk-bar"
                      style={{ transformOrigin: `${cx}px ${baseY}px`, animationDelay: `${i * 55}ms` }}
                    >
                      {segs.map((s, si) => {
                        const v = d.counts[s.key];
                        const h = (v / max) * PLOT_H;
                        const top = baseY - ((acc + v) / max) * PLOT_H;
                        acc += v;
                        const isTop = si === segs.length - 1;
                        const gap = si > 0 ? 1 : 0; // thin separator between segments
                        return isTop ? (
                          <path key={s.key} d={topRounded(x, top, barW, h - gap, 7)} fill={s.color} />
                        ) : (
                          <rect key={s.key} x={x} y={top + gap} width={barW} height={Math.max(h - gap, 0)} fill={s.color} />
                        );
                      })}
                    </g>
                  )}

                  {d.total > 0 && (
                    <text x={cx} y={y(d.total) - 7} textAnchor="middle" className="fill-gray-700 text-[11px] font-semibold dark:fill-gray-200">
                      {d.total}
                    </text>
                  )}

                  <text
                    x={cx}
                    y={H - 10}
                    textAnchor="middle"
                    className={`text-[11px] ${isToday ? "fill-blue-600 font-bold" : "fill-gray-500 dark:fill-gray-400"}`}
                  >
                    {d.label} {d.date.getDate()}
                  </text>
                  {isToday && <circle cx={cx} cy={H - 24} r="2.5" fill="#2563eb" />}
                </g>
              );
            })}
          </svg>

          {/* tooltip */}
          {activeDay && (
            <div
              className="pointer-events-none absolute top-2 z-10 w-44 -translate-x-1/2 rounded-xl border border-gray-200 bg-white p-3 text-xs shadow-lg dark:border-gray-700 dark:bg-gray-900"
              style={{ left: `${Math.min(Math.max((activeX / W) * 100, 14), 86)}%` }}
            >
              <p className="font-semibold text-gray-900 dark:text-white">
                {activeDay.date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
              </p>
              <ul className="mt-2 space-y-1.5">
                {STATUSES.map((s) => (
                  <li key={s.key} className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                    <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                    {s.label}
                    <span className="ml-auto font-semibold tabular-nums text-gray-900 dark:text-white">
                      {activeDay.counts[s.key]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Legend (click to filter) */}
      <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 px-6 py-4 dark:border-gray-800">
        {STATUSES.map((s) => {
          const off = hidden.includes(s.key);
          return (
            <button
              key={s.key}
              onClick={() => toggle(s.key)}
              aria-pressed={!off}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition ${
                off
                  ? "border-gray-200 text-gray-400 line-through dark:border-gray-700"
                  : "border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: off ? "#d1d5db" : s.color }} />
              {s.label}
              <span className="tabular-nums text-gray-500 dark:text-gray-400">{totals[s.key]}</span>
            </button>
          );
        })}
        <span className="ml-auto hidden text-xs text-gray-400 sm:block">Click a status to show or hide it</span>
      </div>
    </section>
  );
}

export default WeeklyOverview;