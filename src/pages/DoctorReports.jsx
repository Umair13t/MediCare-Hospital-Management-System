import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  ClipboardList,
  Download,
  FileText,
  Lightbulb,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { apiRequest } from "../api/api";
import ErrorState from "../Components/common/ErrorState";
import DoctorSidebar from "../Components/dashboard/DoctorSidebar";
import DoctorTopbar from "../Components/dashboard/DoctorTopbar";

/* ------------------------------ configuration ------------------------------ */

const PERIODS = [
  { key: "3", label: "3 months" },
  { key: "6", label: "6 months" },
  { key: "12", label: "12 months" },
  { key: "ytd", label: "This year" },
];

const STATUSES = [
  { key: "completed", label: "Completed", color: "#16a34a" },
  { key: "confirmed", label: "Confirmed", color: "#2563eb" },
  { key: "pending", label: "Pending", color: "#f59e0b" },
  { key: "cancelled", label: "Cancelled", color: "#ef4444" },
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/* --------------------------------- helpers --------------------------------- */

const status = (a) => (a?.status || "pending").toLowerCase();

const getRange = (key) => {
  const now = new Date();
  const isYtd = key === "ytd";
  const months = isYtd ? now.getMonth() + 1 : Number(key);

  const start = isYtd
    ? new Date(now.getFullYear(), 0, 1)
    : new Date(now.getFullYear(), now.getMonth() - months + 1, 1);

  const prevStart = isYtd
    ? new Date(now.getFullYear() - 1, 0, 1)
    : new Date(now.getFullYear(), now.getMonth() - 2 * months + 1, 1);

  return {
    months,
    start,
    prevStart,
    end: new Date(now.getFullYear(), now.getMonth() + 1, 1),
  };
};

const within = (value, from, to) => {
  if (!value) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime()) && d >= from && d < to;
};

const pctChange = (curr, prev) => {
  if (prev === 0) return curr === 0 ? null : 100;
  return Math.round(((curr - prev) / prev) * 100);
};

const rate = (num, den) => (den ? Math.round((num / den) * 100) : 0);

const hourLabel = (h) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`;

const relTime = (date) => {
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const summarize = (appts, rx, recs, from, to) => {
  const a = appts.filter((x) => within(x.appointmentDate, from, to));
  const completed = a.filter((x) => status(x) === "completed").length;
  const cancelled = a.filter((x) => status(x) === "cancelled").length;
  return {
    appointments: a.length,
    patients: new Set(a.map((x) => x.patient?._id).filter(Boolean)).size,
    prescriptions: rx.filter((x) => within(x.createdAt || x.updatedAt, from, to)).length,
    records: recs.filter((x) => within(x.createdAt || x.updatedAt, from, to)).length,
    completed,
    cancelled,
    completionRate: rate(completed, completed + cancelled),
  };
};

/* ------------------------------- UI pieces ------------------------------- */

function Card({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950 ${className}`}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Delta({ value, invert = false }) {
  if (value === null) return <span className="text-xs text-gray-400">No prior data</span>;
  const good = invert ? value <= 0 : value >= 0;
  const Icon = value >= 0 ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${good ? "text-green-600" : "text-red-600"}`}>
      <Icon size={13} />
      {Math.abs(value)}% vs previous
    </span>
  );
}

function MonthlyChart({ months }) {
  const [active, setActive] = useState(null);
  const W = 720;
  const H = 280;
  const pad = { top: 16, right: 8, bottom: 30, left: 32 };
  const pw = W - pad.left - pad.right;
  const ph = H - pad.top - pad.bottom;
  const maxVal = Math.max(4, Math.ceil(Math.max(...months.map((m) => m.total), 0) / 4) * 4);
  const slot = pw / months.length;
  const barW = Math.min(46, slot * 0.58);
  const baseY = pad.top + ph;
  const y = (v) => pad.top + ph - (v / maxVal) * ph;
  const cur = active !== null ? months[active] : null;

  return (
    <div className="relative" onMouseLeave={() => setActive(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Appointments per month by status">
        {[0, 1, 2, 3, 4].map((i) => {
          const v = (maxVal / 4) * i;
          return (
            <g key={i}>
              <line x1={pad.left} x2={W - pad.right} y1={y(v)} y2={y(v)} className="stroke-gray-100 dark:stroke-gray-800" />
              <text x={pad.left - 8} y={y(v)} textAnchor="end" dominantBaseline="central" className="fill-gray-400 text-[11px]">
                {Math.round(v)}
              </text>
            </g>
          );
        })}

        {months.map((m, i) => {
          const cx = pad.left + slot * i + slot / 2;
          let acc = 0;
          return (
            <g
              key={m.key}
              tabIndex={0}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="cursor-pointer outline-none"
              aria-label={`${m.label}: ${m.total} appointments`}
            >
              <rect
                x={cx - slot / 2 + 3}
                y={pad.top}
                width={slot - 6}
                height={ph}
                rx="8"
                className={active === i ? "fill-blue-50 dark:fill-blue-900/20" : "fill-transparent"}
              />
              {m.total === 0 ? (
                <rect x={cx - barW / 2} y={baseY - 3} width={barW} height="3" rx="1.5" className="fill-gray-200 dark:fill-gray-800" />
              ) : (
                STATUSES.map((s) => {
                  const v = m.counts[s.key];
                  if (!v) return null;
                  const h = (v / maxVal) * ph;
                  const top = baseY - ((acc + v) / maxVal) * ph;
                  acc += v;
                  return <rect key={s.key} x={cx - barW / 2} y={top + 0.5} width={barW} height={Math.max(h - 1, 0)} fill={s.color} rx="2" />;
                })
              )}
              {m.total > 0 && (
                <text x={cx} y={y(m.total) - 6} textAnchor="middle" className="fill-gray-700 text-[11px] font-semibold dark:fill-gray-200">
                  {m.total}
                </text>
              )}
              <text x={cx} y={H - 9} textAnchor="middle" className="fill-gray-500 text-[11px] dark:fill-gray-400">
                {m.short}
              </text>
            </g>
          );
        })}
      </svg>

      {cur && (
        <div
          className="pointer-events-none absolute top-0 z-10 w-44 -translate-x-1/2 rounded-xl border border-gray-200 bg-white p-3 text-xs shadow-lg dark:border-gray-700 dark:bg-gray-900"
          style={{ left: `${Math.min(Math.max(((pad.left + slot * active + slot / 2) / W) * 100, 14), 86)}%` }}
        >
          <p className="font-semibold text-gray-900 dark:text-white">{cur.label}</p>
          <ul className="mt-2 space-y-1.5">
            {STATUSES.map((s) => (
              <li key={s.key} className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                {s.label}
                <span className="ml-auto font-semibold tabular-nums text-gray-900 dark:text-white">{cur.counts[s.key]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function HBar({ label, value, max, suffix = "", color = "bg-blue-600" }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between gap-3 text-sm">
        <span className="truncate text-gray-600 dark:text-gray-300">{label}</span>
        <span className="shrink-0 font-semibold tabular-nums text-gray-900 dark:text-white">
          {value}
          {suffix}
        </span>
      </div>
      <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800">
        <div className={`h-2 rounded-full ${color} transition-all duration-500`} style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
      </div>
    </div>
  );
}

/* --------------------------------- page --------------------------------- */

function DoctorReports() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [records, setRecords] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("6");

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError("");
    setWarnings([]);

    // allSettled: a failing prescriptions / records endpoint no longer breaks the whole page
    const [apptRes, rxRes, recRes] = await Promise.allSettled([
      apiRequest("/appointments/doctor"),
      apiRequest("/prescriptions/doctor"),
      apiRequest("/medical-records/doctor"),
    ]);

    if (apptRes.status === "rejected") {
      console.error("Doctor reports error:", apptRes.reason);
      setError(apptRes.reason?.message || "Unable to load reports. Please try again.");
      setLoading(false);
      return;
    }

    const pick = (res, ...keys) => {
      for (const k of keys) {
        const v = res?.data?.[k] ?? res?.[k];
        if (Array.isArray(v)) return v;
      }
      return [];
    };

    const warn = [];
    setAppointments(pick(apptRes.value, "appointments"));

    if (rxRes.status === "fulfilled") setPrescriptions(pick(rxRes.value, "prescriptions"));
    else {
      setPrescriptions([]);
      warn.push("prescriptions");
    }

    if (recRes.status === "fulfilled") setRecords(pick(recRes.value, "records", "medicalRecords"));
    else {
      setRecords([]);
      warn.push("medical records");
    }

    setWarnings(warn);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  /* ------------------------------ analytics ------------------------------ */

  const data = useMemo(() => {
    const { months: count, start, prevStart, end } = getRange(period);

    const current = summarize(appointments, prescriptions, records, start, end);
    const previous = summarize(appointments, prescriptions, records, prevStart, start);

    const inPeriod = appointments.filter((a) => within(a.appointmentDate, start, end));

    // monthly buckets, stacked by status
    const months = Array.from({ length: count }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      return {
        key: `${d.getFullYear()}-${d.getMonth()}`,
        year: d.getFullYear(),
        month: d.getMonth(),
        short: d.toLocaleDateString("en-US", { month: "short" }),
        label: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
        counts: { completed: 0, confirmed: 0, pending: 0, cancelled: 0 },
        total: 0,
      };
    });
    inPeriod.forEach((a) => {
      const d = new Date(a.appointmentDate);
      const m = months.find((x) => x.year === d.getFullYear() && x.month === d.getMonth());
      const s = status(a);
      if (m && m.counts[s] !== undefined) {
        m.counts[s] += 1;
        m.total += 1;
      }
    });

    // weekday + hour distribution (cancelled visits excluded)
    const live = inPeriod.filter((a) => status(a) !== "cancelled");
    const weekdays = Array(7).fill(0);
    const hours = Array(24).fill(0);
    live.forEach((a) => {
      const d = new Date(a.appointmentDate);
      weekdays[(d.getDay() + 6) % 7] += 1;
      hours[d.getHours()] += 1;
    });
    const busiestIdx = weekdays.indexOf(Math.max(...weekdays));
    const peakHour = Math.max(...hours) > 0 ? hours.indexOf(Math.max(...hours)) : null;

    // top reasons
    const reasonMap = new Map();
    live.forEach((a) => {
      const raw = (a.reason || "General consultation").trim();
      const key = raw.toLowerCase();
      const e = reasonMap.get(key) || { label: raw, count: 0 };
      e.count += 1;
      reasonMap.set(key, e);
    });
    const reasons = [...reasonMap.values()].sort((a, b) => b.count - a.count).slice(0, 5);

    // new vs returning (first non-cancelled appointment ever)
    const firstSeen = new Map();
    appointments
      .filter((a) => a.patient?._id && a.appointmentDate && status(a) !== "cancelled")
      .forEach((a) => {
        const d = new Date(a.appointmentDate);
        const prev = firstSeen.get(a.patient._id);
        if (!prev || d < prev) firstSeen.set(a.patient._id, d);
      });
   const periodPatients = new Set(
  inPeriod
    .filter((a) => status(a) !== "cancelled")
    .map((a) => a.patient?._id)
    .filter(Boolean)
);
    let fresh = 0;
    periodPatients.forEach((id) => {
      const f = firstSeen.get(id);
      if (f && f >= start && f < end) fresh += 1;
    });
    const returning = periodPatients.size - fresh;

    // recent activity
    const activity = [
      ...appointments.map((a) => {
        const s = status(a);
        const titles = { completed: "Appointment completed", confirmed: "Appointment confirmed", cancelled: "Appointment cancelled", pending: "New appointment request" };
        return { id: `a-${a._id}`, icon: CalendarDays, title: titles[s] || "Appointment updated", text: a.patient?.user?.name || "Patient not recorded", date: new Date(a.updatedAt || a.createdAt || a.appointmentDate) };
      }),
      ...prescriptions.map((p) => ({ id: `p-${p._id}`, icon: FileText, title: "Prescription created", text: `For ${p.patient?.user?.name || "patient not recorded"}`, date: new Date(p.createdAt || p.updatedAt) })),
      ...records.map((r) => ({ id: `r-${r._id}`, icon: ClipboardList, title: "Medical record created", text: `For ${r.patient?.user?.name || "patient not recorded"}`, date: new Date(r.createdAt || r.updatedAt) })),
    ]
      .filter((x) => !Number.isNaN(x.date.getTime()) && x.date <= new Date())
      .sort((a, b) => b.date - a.date)
      .slice(0, 6);

    return {
      current,
      previous,
      months,
      weekdays,
      busiest: weekdays[busiestIdx] ? WEEKDAYS[busiestIdx] : null,
      peakHour,
      reasons,
      fresh,
      returning,
      periodPatients: periodPatients.size,
      cancelRate: rate(current.cancelled, current.appointments),
      activity,
    };
  }, [appointments, prescriptions, records, period]);

  const { current: cur, previous: prev } = data;

  const kpis = [
    { title: "Patients", value: cur.patients, change: pctChange(cur.patients, prev.patients), icon: Users, note: `${data.returning} returning` },
    { title: "Appointments", value: cur.appointments, change: pctChange(cur.appointments, prev.appointments), icon: CalendarDays, note: `${cur.completed} completed` },
    { title: "Prescriptions", value: cur.prescriptions, change: pctChange(cur.prescriptions, prev.prescriptions), icon: FileText, note: `${cur.records} medical records` },
    { title: "Completion rate", value: `${cur.completionRate}%`, change: pctChange(cur.completionRate, prev.completionRate), icon: Activity, note: "Completed vs cancelled" },
  ];

  const insights = [
    data.busiest && `${data.busiest} is your busiest day.`,
    data.peakHour !== null && `Most visits start around ${hourLabel(data.peakHour)}.`,
    cur.appointments > 0 && `${data.cancelRate}% of appointments were cancelled.`,
    data.fresh > 0 && `${data.fresh} new patient${data.fresh > 1 ? "s" : ""} joined this period.`,
  ].filter(Boolean);

  const exportReport = () => {
    const rows = [
      ["MediCare Doctor Report"],
      ["Period", PERIODS.find((p) => p.key === period)?.label],
      ["Generated", new Date().toLocaleString()],
      [],
      ["Metric", "Value"],
      ["Patients", cur.patients],
      ["New patients", data.fresh],
      ["Returning patients", data.returning],
      ["Appointments", cur.appointments],
      ["Completed", cur.completed],
      ["Cancelled", cur.cancelled],
      ["Completion rate (%)", cur.completionRate],
      ["Prescriptions", cur.prescriptions],
      ["Medical records", cur.records],
      [],
      ["Month", "Completed", "Confirmed", "Pending", "Cancelled", "Total"],
      ...data.months.map((m) => [m.label, m.counts.completed, m.counts.confirmed, m.counts.pending, m.counts.cancelled, m.total]),
      [],
      ["Weekday", "Appointments"],
      ...WEEKDAYS.map((d, i) => [d, data.weekdays[i]]),
      [],
      ["Top reasons", "Visits"],
      ...data.reasons.map((r) => [r.label, r.count]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `medicare-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const maxWeekday = Math.max(...data.weekdays, 1);
  const patientTotal = data.fresh + data.returning;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <DoctorSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <main className="lg:ml-64">
        <DoctorTopbar setSidebarOpen={setSidebarOpen} />

        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          {/* Header */}
          <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-sm font-semibold tracking-wide text-blue-600">ANALYTICS</p>
              <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">Reports & Analytics</h1>
              <p className="mt-2 text-gray-500 dark:text-gray-400">
                Practice performance, patient trends and workload insights.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl bg-gray-200/70 p-1 dark:bg-gray-800" role="tablist" aria-label="Report period">
                {PERIODS.map((p) => (
                  <button
                    key={p.key}
                    role="tab"
                    aria-selected={period === p.key}
                    onClick={() => setPeriod(p.key)}
                    className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                      period === p.key
                        ? "bg-white text-gray-900 shadow-sm dark:bg-gray-950 dark:text-white"
                        : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={fetchReports}
                disabled={loading}
                aria-label="Refresh reports"
                className="rounded-xl border border-gray-200 bg-white p-3 text-gray-600 hover:border-blue-500 hover:text-blue-600 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300"
              >
                <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
              </button>
              <button
                type="button"
                onClick={exportReport}
                disabled={loading || !!error}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Download size={17} />
                Export report
              </button>
            </div>
          </div>

          {error ? (
            <ErrorState title="Unable to load reports" message={error} onRetry={fetchReports} />
          ) : (
            <>
              {warnings.length > 0 && (
                <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-900/10 dark:text-amber-300">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                  <p>
                    Couldn't load {warnings.join(" and ")}. Related numbers show 0 until this works.{" "}
                    <button type="button" onClick={fetchReports} className="font-semibold underline">
                      Retry
                    </button>
                  </p>
                </div>
              )}

              {/* KPIs */}
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {kpis.map(({ title, value, change, icon: Icon, note }) => (
                  <div key={title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
                    <div className="flex items-center justify-between">
                      <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                        <Icon size={21} />
                      </div>
                      {!loading && <Delta value={change} />}
                    </div>
                    <p className="mt-5 text-sm text-gray-500 dark:text-gray-400">{title}</p>
                    <p className="mt-1 text-3xl font-bold tabular-nums text-gray-900 dark:text-white">{loading ? "–" : value}</p>
                    <p className="mt-1 text-xs text-gray-400">{note}</p>
                  </div>
                ))}
              </div>

              {/* Chart + insights */}
              <div className="mt-6 grid gap-6 xl:grid-cols-3">
                <Card
                  className="xl:col-span-2"
                  title="Appointments by month"
                  subtitle="Stacked by status"
                  action={
                    <div className="hidden flex-wrap justify-end gap-x-4 gap-y-1 sm:flex">
                      {STATUSES.map((s) => (
                        <span key={s.key} className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                          {s.label}
                        </span>
                      ))}
                    </div>
                  }
                >
                  {loading ? <div className="h-64 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-900" /> : <MonthlyChart months={data.months} />}
                </Card>

                <Card title="Insights" subtitle="Auto-generated from your data">
                  {insights.length === 0 ? (
                    <p className="py-6 text-center text-sm text-gray-500">Not enough data in this period yet.</p>
                  ) : (
                    <ul className="space-y-3">
                      {insights.map((text) => (
                        <li key={text} className="flex gap-3 rounded-xl bg-gray-50 p-3.5 text-sm text-gray-700 dark:bg-gray-900 dark:text-gray-300">
                          <Lightbulb size={17} className="mt-0.5 shrink-0 text-amber-500" />
                          {text}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>

              {/* Distribution row */}
              <div className="mt-6 grid gap-6 lg:grid-cols-3">
                <Card title="Busiest days" subtitle="Non-cancelled appointments">
                  <div className="flex h-44 items-end gap-2">
                    {data.weekdays.map((v, i) => (
                      <div key={WEEKDAYS[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                        <span className="text-xs font-medium tabular-nums text-gray-500">{v}</span>
                        <div
                          className={`w-full rounded-t-md transition-all duration-500 ${WEEKDAYS[i] === data.busiest ? "bg-blue-600" : "bg-blue-200 dark:bg-blue-900/50"}`}
                          style={{ height: `${Math.max((v / maxWeekday) * 100, 4)}%` }}
                        />
                        <span className="text-xs text-gray-500">{WEEKDAYS[i]}</span>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card title="Patient mix" subtitle="New vs returning this period">
                  {patientTotal === 0 ? (
                    <p className="py-10 text-center text-sm text-gray-500">No patients in this period.</p>
                  ) : (
                    <>
                      <div className="flex h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                        <div className="bg-green-500 transition-all duration-500" style={{ width: `${rate(data.fresh, patientTotal)}%` }} />
                        <div className="bg-blue-600 transition-all duration-500" style={{ width: `${rate(data.returning, patientTotal)}%` }} />
                      </div>
                      <div className="mt-6 space-y-4">
                        {[
                          { label: "New patients", value: data.fresh, dot: "bg-green-500" },
                          { label: "Returning patients", value: data.returning, dot: "bg-blue-600" },
                        ].map((r) => (
                          <div key={r.label} className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                              <span className={`h-2.5 w-2.5 rounded-full ${r.dot}`} />
                              {r.label}
                            </span>
                            <span className="text-sm font-semibold tabular-nums text-gray-900 dark:text-white">
                              {r.value} <span className="font-normal text-gray-400">({rate(r.value, patientTotal)}%)</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </Card>

                <Card title="Top reasons for visit" subtitle="Most common this period">
                  {data.reasons.length === 0 ? (
                    <p className="py-10 text-center text-sm text-gray-500">No visits in this period.</p>
                  ) : (
                    <div className="space-y-4">
                      {data.reasons.map((r) => (
                        <HBar key={r.label} label={r.label} value={r.count} max={data.reasons[0].count} />
                      ))}
                    </div>
                  )}
                </Card>
              </div>

              {/* Activity */}
              <Card className="mt-6" title="Recent activity" subtitle="Latest updates across appointments, prescriptions and records">
                {data.activity.length === 0 ? (
                  <p className="py-8 text-center text-sm text-gray-500">No recent activity recorded.</p>
                ) : (
                  <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                    {data.activity.map(({ id, icon: Icon, title, text, date }) => (
                      <li key={id} className="flex items-center gap-4 py-3.5">
                        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                          <Icon size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">{title}</p>
                          <p className="truncate text-sm text-gray-500 dark:text-gray-400">{text}</p>
                        </div>
                        <span className="shrink-0 text-xs text-gray-400">{relTime(date)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default DoctorReports;