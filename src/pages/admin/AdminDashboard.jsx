import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Download,
  FileText,
  RefreshCw,
  Stethoscope,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { apiRequest } from "../../api/api";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const num = (v) => (typeof v === "number" ? v : 0);
const show = (v) => (typeof v === "number" ? v.toLocaleString() : "—");
const percent = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Whole days from today to a date (negative = past). */
const dayDiff = (value, now) => {
  const d = toDate(value);
  return d ? Math.round((startOfDay(d) - startOfDay(now)) / 86400000) : null;
};

const formatDate = (value) => {
  if (!value) return "Date unavailable";
  const d = toDate(value);
  if (!d) return "Invalid date";
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
};

const formatTime = (value) =>
  toDate(value)?.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) || "—";

const hourLabel = (h) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;

const greeting = (hour) =>
  hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

const initials = (name) =>
  name
    ?.split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "P";

const patientName = (a) => a?.patient?.user?.name || "Patient unavailable";
const doctorName = (a) => a?.doctor?.user?.name || "Doctor unavailable";
const departmentName = (a) => a?.department?.name || a?.doctor?.department?.name || "Unassigned";

const getAppointments = (response) =>
  [response?.data?.appointments, response?.appointments, response?.data].find(Array.isArray) || [];

const isOverdue = (a, now) => {
  const d = toDate(a?.appointmentDate);
  return !!d && d < now && (a.status === "pending" || a.status === "confirmed");
};

/** Prefix risky cells so spreadsheet apps never run them as formulas. */
const csvCell = (value) => {
  let text = String(value ?? "");
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

const downloadCsv = (rows, name) => {
  const blob = new Blob([rows.map((r) => r.map(csvCell).join(",")).join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

/* ------------------------------------------------------------------ */
/* Configuration                                                       */
/* ------------------------------------------------------------------ */

const STATUS = {
  pending: {
    label: "Pending",
    icon: Clock3,
    color: "#d97706",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  confirmed: {
    label: "Confirmed",
    icon: CalendarDays,
    color: "#2563eb",
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    color: "#16a34a",
    badge: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    color: "#dc2626",
    badge: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
};

const STATUS_ORDER = ["pending", "confirmed", "completed", "cancelled"];
const RANGES = [7, 14, 30];

const ALERT_STYLE = {
  warning: {
    icon: AlertTriangle,
    box: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    chip: "bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300",
  },
  danger: {
    icon: XCircle,
    box: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    chip: "bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300",
  },
  success: {
    icon: CheckCircle2,
    box: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    chip: "bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300",
  },
};

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-gray-950";

/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-6 py-5 dark:border-gray-800">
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

function EmptyState({ icon: Icon, title, text }) {
  return (
    <div className="px-6 py-10 text-center">
      <Icon size={32} className="mx-auto text-gray-400 dark:text-gray-600" aria-hidden="true" />
      <p className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">{title}</p>
      {text && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{text}</p>}
    </div>
  );
}

function Skeleton({ className = "" }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800 ${className}`} />
  );
}

function StatusBadge({ status }) {
  const config = STATUS[status];
  if (!config) {
    return (
      <span className="inline-flex w-fit rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
        Unknown
      </span>
    );
  }
  const Icon = config.icon;
  return (
    <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${config.badge}`}>
      <Icon size={12} aria-hidden="true" />
      {config.label}
    </span>
  );
}

function Avatar({ name }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
    >
      {initials(name)}
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, caption, onClick, trend }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:border-blue-500 dark:border-gray-800 dark:bg-gray-950 ${focusRing}`}
    >
      <div className="flex items-start justify-between">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
          <Icon size={22} aria-hidden="true" />
        </div>
        <ArrowUpRight
          size={18}
          aria-hidden="true"
          className="text-gray-400 transition group-hover:text-blue-500"
        />
      </div>
      <p className="mt-5 text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <div className="mt-1 flex items-baseline gap-2">
        <p className="text-3xl font-bold tabular-nums text-gray-900 dark:text-white">{value}</p>
        {trend && (
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold ${
              trend.up ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
            }`}
          >
            {trend.up ? <TrendingUp size={12} aria-hidden="true" /> : <TrendingDown size={12} aria-hidden="true" />}
            {trend.text}
          </span>
        )}
      </div>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{caption}</p>
    </button>
  );
}

/* Stacked bars: one column per day, split by status */
function ActivityChart({ series }) {
  const max = Math.max(...series.map((d) => d.total), 1);
  const labelEvery = series.length > 14 ? 5 : 1;

  return (
    <div>
      <div className="flex h-48 items-end gap-1 sm:gap-1.5" role="group" aria-label="Appointments per day">
        {series.map((day, i) => {
          const isToday = i === series.length - 1;
          const summary = STATUS_ORDER.filter((s) => day.counts[s] > 0)
            .map((s) => `${day.counts[s]} ${STATUS[s].label.toLowerCase()}`)
            .join(", ");
          const label = `${day.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${day.total} appointment${
            day.total === 1 ? "" : "s"
          }${summary ? ` (${summary})` : ""}`;

          return (
            <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={label}>
              <span className="text-[10px] font-medium tabular-nums text-gray-400 opacity-0 transition group-hover:opacity-100">
                {day.total}
              </span>
              <div
                role="img"
                aria-label={label}
                className="flex w-full flex-col-reverse overflow-hidden rounded-t-md bg-gray-100 dark:bg-gray-900"
                style={{ height: `${Math.max((day.total / max) * 85, 3)}%` }}
              >
                {STATUS_ORDER.map((s) =>
                  day.counts[s] > 0 ? (
                    <div
                      key={s}
                      style={{ height: `${(day.counts[s] / day.total) * 100}%`, background: STATUS[s].color }}
                    />
                  ) : null
                )}
              </div>
              <span
                className={`h-4 text-[10px] ${
                  isToday ? "font-bold text-blue-600 dark:text-blue-400" : "text-gray-400"
                }`}
              >
                {i % labelEvery === 0 || isToday
                  ? series.length <= 7
                    ? day.date.toLocaleDateString(undefined, { weekday: "short" })
                    : day.date.getDate()
                  : ""}
              </span>
            </div>
          );
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-600 dark:text-gray-300">
        {STATUS_ORDER.map((s) => {
          const Icon = STATUS[s].icon;
          return (
            <li key={s} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS[s].color }} aria-hidden="true" />
              <Icon size={12} aria-hidden="true" />
              {STATUS[s].label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function StatusDonut({ counts }) {
  const total = STATUS_ORDER.reduce((s, k) => s + num(counts[k]), 0);
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative h-32 w-32 shrink-0">
        <svg
          viewBox="0 0 140 140"
          className="h-full w-full -rotate-90"
          role="img"
          aria-label={`Status: ${STATUS_ORDER.map((k) => `${num(counts[k])} ${STATUS[k].label.toLowerCase()}`).join(", ")}`}
        >
          <circle cx="70" cy="70" r={r} fill="none" strokeWidth="16" className="stroke-gray-100 dark:stroke-gray-800" />
          {total > 0 &&
            STATUS_ORDER.map((key) => {
              const n = num(counts[key]);
              if (n === 0) return null;
              const len = (n / total) * c;
              const el = (
                <circle
                  key={key}
                  cx="70"
                  cy="70"
                  r={r}
                  fill="none"
                  strokeWidth="16"
                  stroke={STATUS[key].color}
                  strokeDasharray={`${len} ${c - len}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-gray-900 dark:text-white">{total.toLocaleString()}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">total</span>
        </div>
      </div>

      <ul className="min-w-[9rem] flex-1 space-y-2 text-sm">
        {STATUS_ORDER.map((key) => {
          const Icon = STATUS[key].icon;
          return (
            <li key={key} className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS[key].color }} aria-hidden="true" />
              <Icon size={14} aria-hidden="true" />
              <span>{STATUS[key].label}</span>
              <span className="ml-auto pl-3 font-semibold tabular-nums text-gray-900 dark:text-white">
                {show(counts[key])}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function RankList({ rows, emptyText }) {
  if (rows.length === 0) {
    return <EmptyState icon={ClipboardList} title="No data yet" text={emptyText} />;
  }
  const max = Math.max(...rows.map((r) => r.total), 1);
  return (
    <ol className="space-y-4 p-6">
      {rows.map((row, i) => (
        <li key={row.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <p className="min-w-0 truncate font-medium text-gray-900 dark:text-white">
              <span className="mr-2 text-xs tabular-nums text-gray-400">{i + 1}</span>
              {row.name}
            </p>
            <p className="shrink-0 tabular-nums text-gray-500 dark:text-gray-400">
              <span className="font-semibold text-gray-900 dark:text-white">{row.total}</span> · {percent(row.completed, row.total)}% done
            </p>
          </div>
          {row.sub && <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">{row.sub}</p>}
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-900">
            <div className="h-full rounded-full bg-blue-600" style={{ width: `${(row.total / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function AdminDashboard() {
  const navigate = useNavigate();
  const adminName = useOutletContext()?.admin?.name || "Admin";

  const [dashboard, setDashboard] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [analyticsFailed, setAnalyticsFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [autoRefresh, setAutoRefresh] = useState(false);
  const [range, setRange] = useState(14);
  const [now, setNow] = useState(new Date());

  const fetchAll = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");

    const [dash, appts] = await Promise.allSettled([
      apiRequest("/dashboard/admin"),
      apiRequest("/appointments"),
    ]);

    if (dash.status === "fulfilled" && dash.value?.success && dash.value?.data) {
      setDashboard(dash.value.data);
      setLastUpdated(new Date());
    } else {
      const reason = dash.status === "rejected" ? dash.reason : null;
      setError(reason?.message || "Unable to load admin dashboard.");
    }

    if (appts.status === "fulfilled" && appts.value?.success !== false) {
      setAppointments(getAppointments(appts.value));
      setAnalyticsFailed(false);
    } else {
      setAnalyticsFailed(true);
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(clock);
  }, []);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => fetchAll(true), 60000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchAll]);

  const overview = dashboard?.overview;

  /* ------------------------- derived numbers ------------------------- */

  const counts = useMemo(() => {
    const fromDashboard = dashboard?.appointments;
    if (fromDashboard) {
      return Object.fromEntries(STATUS_ORDER.map((k) => [k, num(fromDashboard[k])]));
    }
    return Object.fromEntries(
      STATUS_ORDER.map((k) => [k, appointments.filter((a) => a.status === k).length])
    );
  }, [dashboard, appointments]);

  const total = STATUS_ORDER.reduce((s, k) => s + counts[k], 0);
  const closed = counts.completed + counts.cancelled;
  const completionRate = percent(counts.completed, closed);
  const cancellationRate = percent(counts.cancelled, total);

  const analytics = useMemo(() => {
    const today = startOfDay(now);

    const todays = appointments
      .filter((a) => dayDiff(a.appointmentDate, now) === 0)
      .sort((x, y) => toDate(x.appointmentDate) - toDate(y.appointmentDate));

    const overdue = appointments.filter((a) => isOverdue(a, now)).length;
    const upcoming = appointments.filter(
      (a) => toDate(a.appointmentDate) >= now && (a.status === "pending" || a.status === "confirmed")
    ).length;

    const series = Array.from({ length: range }, (_, i) => {
      const date = new Date(today);
      date.setDate(date.getDate() - (range - 1 - i));
      return { date, total: 0, counts: { pending: 0, confirmed: 0, completed: 0, cancelled: 0 } };
    });
    appointments.forEach((a) => {
      const diff = dayDiff(a.appointmentDate, now);
      if (diff === null || diff > 0 || diff < -(range - 1) || !(a.status in series[0].counts)) return;
      const day = series[range - 1 + diff];
      day.counts[a.status] += 1;
      day.total += 1;
    });
    const windowTotal = series.reduce((s, d) => s + d.total, 0);
    const peakDay = series.reduce((best, d) => (d.total > best.total ? d : best), series[0]);

    // Last 7 days vs the 7 before that.
    let last7 = 0;
    let prev7 = 0;
    appointments.forEach((a) => {
      const diff = dayDiff(a.appointmentDate, now);
      if (diff === null || diff > 0) return;
      if (diff >= -6) last7 += 1;
      else if (diff >= -13) prev7 += 1;
    });

    const group = (keyFn, subFn) => {
      const map = new Map();
      appointments.forEach((a) => {
        const key = keyFn(a);
        const row = map.get(key) || { name: key, sub: subFn?.(a) || "", total: 0, completed: 0 };
        row.total += 1;
        if (a.status === "completed") row.completed += 1;
        map.set(key, row);
      });
      return [...map.values()].sort((a, b) => b.total - a.total).slice(0, 5);
    };

    const hourCounts = Array(24).fill(0);
    appointments.forEach((a) => {
      const d = toDate(a.appointmentDate);
      if (d) hourCounts[d.getHours()] += 1;
    });
    const used = hourCounts.map((c, h) => (c > 0 ? h : -1)).filter((h) => h >= 0);
    const hours = used.length
      ? {
          from: Math.min(...used),
          counts: hourCounts.slice(Math.min(...used), Math.max(...used) + 1),
          peak: hourCounts.indexOf(Math.max(...hourCounts)),
        }
      : null;

    const recent = [...appointments]
      .sort((x, y) => (toDate(y.createdAt)?.getTime() ?? 0) - (toDate(x.createdAt)?.getTime() ?? 0))
      .slice(0, 6);

    return {
      todays,
      overdue,
      upcoming,
      series,
      windowTotal,
      peakDay,
      last7,
      prev7,
      doctors: group(doctorName, (a) => a?.doctor?.specialization),
      departments: group(departmentName),
      hours,
      recent,
    };
  }, [appointments, range, now]);

  const recentList = analytics.recent.length
    ? analytics.recent
    : Array.isArray(dashboard?.recentAppointments)
      ? dashboard.recentAppointments
      : [];

  const trend = useMemo(() => {
    const { last7, prev7 } = analytics;
    if (prev7 === 0) return last7 > 0 ? { up: true, text: "New" } : null;
    const change = Math.round(((last7 - prev7) / prev7) * 100);
    return { up: change >= 0, text: `${Math.abs(change)}%` };
  }, [analytics]);

  const alerts = useMemo(() => {
    if (!dashboard) return [];
    const list = [];
    if (counts.pending > 0) {
      list.push({
        id: "pending",
        level: "warning",
        title: `${counts.pending.toLocaleString()} appointment${counts.pending === 1 ? " needs" : "s need"} confirmation`,
        text: "Confirm or decline the bookings waiting for your review.",
        path: "/admin/appointments?status=pending",
        cta: "Review pending",
      });
    }
    if (analytics.overdue > 0) {
      list.push({
        id: "overdue",
        level: "warning",
        title: `${analytics.overdue} appointment${analytics.overdue === 1 ? " is" : "s are"} overdue`,
        text: "Their time has passed but they are not completed or cancelled.",
        path: "/admin/appointments",
        cta: "Open appointments",
      });
    }
    if (total >= 5 && cancellationRate >= 25) {
      list.push({
        id: "cancel",
        level: "danger",
        title: `${cancellationRate}% of appointments were cancelled`,
        text: "That is higher than usual. Check for a pattern.",
        path: "/admin/appointments?status=cancelled",
        cta: "Investigate",
      });
    }
    if (num(overview?.totalDoctors) === 0) {
      list.push({
        id: "doctors",
        level: "danger",
        title: "No doctors are registered",
        text: "Patients cannot book until you add at least one doctor.",
        path: "/admin/doctors",
        cta: "Add doctor",
      });
    }
    if (num(overview?.totalDepartments) === 0) {
      list.push({
        id: "departments",
        level: "warning",
        title: "No departments exist yet",
        text: "Create a department before adding doctors to it.",
        path: "/admin/departments",
        cta: "Add department",
      });
    }
    if (list.length === 0) {
      list.push({
        id: "clear",
        level: "success",
        title: "Everything is on track",
        text: "No pending bookings, overdue visits or setup gaps right now.",
      });
    }
    return list;
  }, [dashboard, counts, analytics.overdue, total, cancellationRate, overview]);

  const exportReport = () => {
    downloadCsv(
      [
        ["Metric", "Value"],
        ["Generated at", new Date().toLocaleString()],
        ["Patients", overview?.totalPatients],
        ["Doctors", overview?.totalDoctors],
        ["Departments", overview?.totalDepartments],
        ["Registered users", overview?.totalUsers],
        ["Prescriptions", overview?.totalPrescriptions],
        ["Medical records", overview?.totalMedicalRecords],
        ["Appointments (total)", total],
        ...STATUS_ORDER.map((k) => [`Appointments ${STATUS[k].label.toLowerCase()}`, counts[k]]),
        ["Completion rate", `${completionRate}%`],
        ["Cancellation rate", `${cancellationRate}%`],
      ],
      "hospital-report"
    );
  };

  const primary = alerts[0];
  const otherAlerts = alerts.slice(1);
  const PrimaryIcon = primary ? ALERT_STYLE[primary.level].icon : Activity;

  /* ------------------------------ render ------------------------------ */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-600 dark:text-blue-400">{greeting(now.getHours())}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Welcome back, {adminName}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Here is a live overview of appointments, doctors and hospital activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lastUpdated && (
            <p className="mr-1 hidden text-xs text-gray-500 dark:text-gray-400 sm:block" aria-live="polite">
              Updated at {lastUpdated.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
            </p>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={autoRefresh}
            onClick={() => setAutoRefresh((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200 dark:hover:bg-gray-900 ${focusRing}`}
          >
            <span
              aria-hidden="true"
              className={`relative h-4 w-7 rounded-full transition ${autoRefresh ? "bg-blue-600" : "bg-gray-300 dark:bg-gray-700"}`}
            >
              <span
                className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${autoRefresh ? "left-3.5" : "left-0.5"}`}
              />
            </span>
            Auto-refresh
          </button>
          <button
            type="button"
            onClick={() => fetchAll(true)}
            disabled={loading || refreshing}
            className={`inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200 dark:hover:bg-gray-900 ${focusRing}`}
          >
            <RefreshCw
              size={15}
              aria-hidden="true"
              className={loading || refreshing ? "animate-spin motion-reduce:animate-none" : ""}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={exportReport}
            disabled={!dashboard}
            className={`inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 ${focusRing}`}
          >
            <Download size={15} aria-hidden="true" />
            Export report
          </button>
        </div>
      </div>

      {/* First load / error */}
      {loading && !dashboard && !error && (
        <div role="status" aria-label="Loading dashboard" className="space-y-6">
          <Skeleton className="h-32" />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-44" />
            ))}
          </div>
          <Skeleton className="h-80" />
          <span className="sr-only">Loading hospital statistics…</span>
        </div>
      )}

      {error && !dashboard && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-white p-6 dark:border-red-900/60 dark:bg-gray-950">
          <div className="flex items-start gap-3">
            <AlertTriangle size={20} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
            <div>
              <h2 className="font-semibold text-red-700 dark:text-red-400">The dashboard could not be loaded</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{error}</p>
              <button
                type="button"
                onClick={() => fetchAll()}
                className={`mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 ${focusRing}`}
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {dashboard && (
        <>
          {error && (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-200">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>Refresh failed: {error} Showing the last data that loaded successfully.</p>
            </div>
          )}

          {/* Attention banner */}
          {primary && (
            <section
              aria-label="Needs attention"
              className="rounded-2xl border border-dashed border-gray-300 p-5 dark:border-gray-700"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className={`rounded-xl p-3 ${ALERT_STYLE[primary.level].box}`}>
                    <PrimaryIcon size={22} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-gray-900 dark:text-white">{primary.title}</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{primary.text}</p>
                  </div>
                </div>
                {primary.path && (
                  <button
                    type="button"
                    onClick={() => navigate(primary.path)}
                    className={`inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 ${focusRing}`}
                  >
                    {primary.cta}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                )}
              </div>

              {otherAlerts.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2 border-t border-dashed border-gray-300 pt-4 dark:border-gray-700">
                  {otherAlerts.map((alert) => {
                    const style = ALERT_STYLE[alert.level];
                    const Icon = style.icon;
                    return (
                      <li key={alert.id}>
                        <button
                          type="button"
                          onClick={() => alert.path && navigate(alert.path)}
                          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium ${style.chip} ${focusRing}`}
                        >
                          <Icon size={13} aria-hidden="true" />
                          {alert.title}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {/* KPI cards */}
          <section aria-label="Key numbers" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={Users}
              label="Total patients"
              value={show(overview?.totalPatients)}
              caption={`${show(overview?.totalUsers)} registered users`}
              onClick={() => navigate("/admin/medical-records")}
            />
            <KpiCard
              icon={Stethoscope}
              label="Doctors"
              value={show(overview?.totalDoctors)}
              caption={`Across ${show(overview?.totalDepartments)} departments`}
              onClick={() => navigate("/admin/doctors")}
            />
            <KpiCard
              icon={CalendarDays}
              label="Appointments"
              value={total.toLocaleString()}
              trend={analytics.last7 + analytics.prev7 > 0 ? trend : null}
              caption={
                analyticsFailed
                  ? `${completionRate}% completion rate`
                  : `${analytics.todays.length} today · ${analytics.upcoming} upcoming`
              }
              onClick={() => navigate("/admin/appointments")}
            />
            <KpiCard
              icon={Clock3}
              label="Pending requests"
              value={counts.pending.toLocaleString()}
              caption={counts.pending > 0 ? "Awaiting confirmation" : "Nothing waiting"}
              onClick={() => navigate("/admin/appointments?status=pending")}
            />
          </section>

          <section aria-label="Records and operations" className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Departments", value: overview?.totalDepartments, icon: Building2, path: "/admin/departments" },
              { label: "Prescriptions", value: overview?.totalPrescriptions, icon: ClipboardList, path: "/admin/prescriptions" },
              { label: "Medical records", value: overview?.totalMedicalRecords, icon: FileText, path: "/admin/medical-records" },
            ].map(({ label, value, icon: Icon, path }) => (
              <button
                key={label}
                type="button"
                onClick={() => navigate(path)}
                className={`group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 text-left transition hover:border-blue-500 dark:border-gray-800 dark:bg-gray-950 ${focusRing}`}
              >
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
                  <p className="text-xl font-bold tabular-nums text-gray-900 dark:text-white">{show(value)}</p>
                </div>
                <ArrowRight size={16} className="text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-blue-500" aria-hidden="true" />
              </button>
            ))}
          </section>

          {/* Analytics */}
          <div className="grid gap-6 xl:grid-cols-3">
            <div className="space-y-6 xl:col-span-2">
              <Panel
                title="Appointment activity"
                subtitle={
                  analyticsFailed
                    ? "Detailed analytics are unavailable right now"
                    : `${analytics.windowTotal.toLocaleString()} appointments in the last ${range} days${
                        analytics.peakDay?.total ? ` · busiest ${analytics.peakDay.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })} (${analytics.peakDay.total})` : ""
                      }`
                }
                action={
                  <div role="group" aria-label="Chart range" className="flex rounded-xl bg-gray-100 p-1 dark:bg-gray-900">
                    {RANGES.map((r) => (
                      <button
                        key={r}
                        type="button"
                        aria-pressed={range === r}
                        onClick={() => setRange(r)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          range === r
                            ? "bg-white text-blue-600 shadow-sm dark:bg-gray-800 dark:text-blue-400"
                            : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                        }`}
                      >
                        {r} days
                      </button>
                    ))}
                  </div>
                }
              >
                <div className="p-6">
                  {analyticsFailed ? (
                    <div className="flex flex-col items-center gap-3 py-8 text-center">
                      <AlertTriangle size={28} className="text-amber-500" aria-hidden="true" />
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        The appointment list could not be loaded, so charts are hidden.
                      </p>
                      <button
                        type="button"
                        onClick={() => fetchAll(true)}
                        className={`rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 ${focusRing}`}
                      >
                        Try again
                      </button>
                    </div>
                  ) : (
                    <ActivityChart series={analytics.series} />
                  )}
                </div>
              </Panel>

              <Panel
                title="Today's schedule"
                subtitle={`${analytics.todays.length} appointment${analytics.todays.length === 1 ? "" : "s"} today`}
                action={
                  <button
                    type="button"
                    onClick={() => navigate("/admin/appointments")}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-gray-900 ${focusRing}`}
                  >
                    View all <ArrowRight size={14} aria-hidden="true" />
                  </button>
                }
              >
                {analytics.todays.length === 0 ? (
                  <EmptyState icon={CalendarDays} title="No appointments today" text="Today's bookings will be listed here." />
                ) : (
                  <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                    {analytics.todays.slice(0, 6).map((a) => {
                      const late = isOverdue(a, now);
                      return (
                        <li key={a._id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                          <p className={`w-16 shrink-0 text-sm font-semibold tabular-nums ${late ? "text-amber-600 dark:text-amber-400" : "text-gray-900 dark:text-white"}`}>
                            {formatTime(a.appointmentDate)}
                          </p>
                          <Avatar name={patientName(a)} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-gray-900 dark:text-white">{patientName(a)}</p>
                            <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                              with {doctorName(a)} • {departmentName(a)}
                            </p>
                          </div>
                          {late && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                              <AlertTriangle size={12} aria-hidden="true" />
                              Overdue
                            </span>
                          )}
                          <StatusBadge status={a.status} />
                        </li>
                      );
                    })}
                  </ul>
                )}
                {analytics.todays.length > 6 && (
                  <p className="border-t border-gray-200 px-6 py-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                    and {analytics.todays.length - 6} more today
                  </p>
                )}
              </Panel>
            </div>

            <div className="space-y-6">
              <Panel title="Status overview" subtitle="All appointments">
                <div className="p-6">
                  <StatusDonut counts={counts} />
                  <dl className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
                      <dt className="text-xs text-gray-500 dark:text-gray-400">Completion rate</dt>
                      <dd className="mt-1 text-xl font-bold tabular-nums text-gray-900 dark:text-white">
                        {closed > 0 ? `${completionRate}%` : "—"}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
                      <dt className="text-xs text-gray-500 dark:text-gray-400">Cancellation rate</dt>
                      <dd className="mt-1 text-xl font-bold tabular-nums text-gray-900 dark:text-white">
                        {total > 0 ? `${cancellationRate}%` : "—"}
                      </dd>
                    </div>
                  </dl>
                </div>
              </Panel>

              <Panel title="Top doctors" subtitle="By number of appointments">
                <RankList rows={analytics.doctors} emptyText="Doctors appear once they have appointments." />
              </Panel>

              <Panel title="Peak hours" subtitle="When appointments are scheduled">
                {analytics.hours ? (
                  <div className="p-6">
                    <div className="flex h-24 items-end gap-1" role="group" aria-label="Appointments by hour">
                      {analytics.hours.counts.map((c, i) => {
                        const hour = analytics.hours.from + i;
                        const isPeak = hour === analytics.hours.peak;
                        return (
                          <div
                            key={hour}
                            role="img"
                            aria-label={`${hourLabel(hour)}: ${c} appointment${c === 1 ? "" : "s"}`}
                            title={`${hourLabel(hour)}: ${c}`}
                            className={`flex-1 rounded-t ${isPeak ? "bg-blue-600" : "bg-blue-200 dark:bg-blue-900/50"}`}
                            style={{ height: `${Math.max((c / Math.max(...analytics.hours.counts)) * 100, 6)}%` }}
                          />
                        );
                      })}
                    </div>
                    <div className="mt-2 flex justify-between text-[10px] text-gray-400">
                      <span>{hourLabel(analytics.hours.from)}</span>
                      <span>{hourLabel(analytics.hours.from + analytics.hours.counts.length - 1)}</span>
                    </div>
                    <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
                      Busiest hour is <span className="font-semibold text-gray-900 dark:text-white">{hourLabel(analytics.hours.peak)}</span>.
                    </p>
                  </div>
                ) : (
                  <EmptyState icon={Clock3} title="No data yet" text="Peak hours appear once appointments exist." />
                )}
              </Panel>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Panel
              className="xl:col-span-2"
              title="Recent bookings"
              subtitle="Most recently created appointments"
              action={
                <button
                  type="button"
                  onClick={() => navigate("/admin/appointments")}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-gray-900 ${focusRing}`}
                >
                  Manage <ArrowRight size={14} aria-hidden="true" />
                </button>
              }
            >
              {recentList.length === 0 ? (
                <EmptyState icon={CalendarDays} title="No appointments yet" text="New bookings will appear here." />
              ) : (
                <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                  {recentList.map((a) => (
                    <li key={a._id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                      <Avatar name={patientName(a)} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-gray-900 dark:text-white">{patientName(a)}</p>
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                          with {doctorName(a)} • {departmentName(a)}
                        </p>
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-300">
                        <p className="tabular-nums">{formatDate(a.appointmentDate)}</p>
                        <p className="text-xs tabular-nums text-gray-400 dark:text-gray-500">Booked {formatDate(a.createdAt)}</p>
                      </div>
                      <StatusBadge status={a.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <div className="space-y-6">
              <Panel title="Busiest departments" subtitle="By number of appointments">
                <RankList rows={analytics.departments} emptyText="Departments appear once they have appointments." />
              </Panel>

              <Panel title="Quick actions" subtitle="Common admin tasks">
                <ul className="space-y-2 p-4">
                  {[
                    { label: "Register a doctor", icon: UserPlus, path: "/admin/doctors" },
                    { label: "Add a department", icon: Building2, path: "/admin/departments" },
                    { label: "Review pending bookings", icon: Clock3, path: "/admin/appointments?status=pending" },
                    { label: "Check prescriptions", icon: FileText, path: "/admin/prescriptions" },
                  ].map(({ label, icon: Icon, path }) => (
                    <li key={label}>
                      <button
                        type="button"
                        onClick={() => navigate(path)}
                        className={`group flex w-full items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 text-left text-sm font-medium text-gray-900 transition hover:border-blue-500 hover:bg-blue-50 dark:border-gray-800 dark:text-white dark:hover:bg-blue-900/10 ${focusRing}`}
                      >
                        <Icon size={17} className="text-blue-600 dark:text-blue-400" aria-hidden="true" />
                        <span className="flex-1">{label}</span>
                        <ArrowRight size={15} className="text-gray-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default AdminDashboard;