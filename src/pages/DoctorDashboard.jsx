import {
  CalendarDays,
  Clock3,
  FileText,
  Users,
  UserRound,
  CheckCircle2,
  XCircle,
  Activity,
  Stethoscope,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Search,
  Check,
  X,
  Timer,
  ChevronRight,
  Inbox,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api/api";
import DoctorSidebar from "../Components/dashboard/DoctorSidebar";
import DoctorTopbar from "../Components/dashboard/DoctorTopbar";
import WeeklyOverview from "../Components/dashboard/WeeklyOverview";
import LoadingState from "../Components/common/LoadingState";
import ErrorState from "../Components/common/ErrorState";

/* ----------------------------- helpers ----------------------------- */

const DAY = 24 * 60 * 60 * 1000;

const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const getAge = (dob) => {
  if (!dob) return null;
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
};

const initials = (name) =>
  name
    ?.split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "P";

const fmtTime = (date) =>
  date
    ? new Date(date).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const greeting = (hour) =>
  hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

const countdown = (target, now) => {
  const mins = Math.round((target - now) / 60000);
  if (mins <= 0) return "Starting now";
  if (mins < 60) return `In ${mins} min`;
  const h = Math.floor(mins / 60);
  return `In ${h}h ${mins % 60}m`;
};

const STATUS = {
  completed: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  confirmed: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
};

const STATUS_COLORS = {
  completed: "#16a34a",
  confirmed: "#2563eb",
  pending: "#d97706",
  cancelled: "#dc2626",
};

/** Count of appointments per day for the last `days` days (oldest → newest). */
const dailySeries = (appointments, days, predicate = () => true) => {
  const today = startOfDay(new Date());
  const series = Array(days).fill(0);
  appointments.forEach((a) => {
    if (!a.appointmentDate || !predicate(a)) return;
    const diff = Math.round((today - startOfDay(new Date(a.appointmentDate))) / DAY);
    if (diff >= 0 && diff < days) series[days - 1 - diff] += 1;
  });
  return series;
};

/** Distinct patients seen/booked per day for the last `days` days. */
const dailyPatientSeries = (appointments, days) => {
  const today = startOfDay(new Date());
  const sets = Array.from({ length: days }, () => new Set());
  appointments.forEach((a) => {
    if (!a.appointmentDate || !a.patient?._id) return;
    const diff = Math.round((today - startOfDay(new Date(a.appointmentDate))) / DAY);
    if (diff >= 0 && diff < days) sets[days - 1 - diff].add(a.patient._id);
  });
  return sets.map((s) => s.size);
};

const percentChange = (series) => {
  const half = Math.floor(series.length / 2);
  const prev = series.slice(0, half).reduce((s, n) => s + n, 0);
  const curr = series.slice(half).reduce((s, n) => s + n, 0);
  if (prev === 0) return curr === 0 ? 0 : 100;
  return Math.round(((curr - prev) / prev) * 100);
};

/* ------------------------- small UI pieces ------------------------- */

function Sparkline({ data, color }) {
  const max = Math.max(...data, 1);
  const w = 96;
  const h = 32;
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * w},${h - 3 - (v / max) * (h - 8)}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-8 w-24" aria-hidden="true">
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function KpiCard({ title, value, description, icon: Icon, iconBg, iconColor, series, color }) {
  const change = percentChange(series);
  const up = change >= 0;
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex items-start justify-between">
        <div className={`rounded-xl p-2.5 ${iconBg}`}>
          <Icon size={20} className={iconColor} />
        </div>
        <Sparkline data={series} color={color} />
      </div>
      <p className="mt-4 text-3xl font-bold tabular-nums text-gray-900 dark:text-white">{value}</p>
      <p className="mt-1 text-sm font-medium text-gray-700 dark:text-gray-300">{title}</p>
      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="text-gray-500 dark:text-gray-400">{description}</span>
        <span
          className={`inline-flex items-center gap-1 font-medium ${
            up ? "text-green-600" : "text-red-600"
          }`}
        >
          {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {Math.abs(change)}%
        </span>
      </div>
    </div>
  );
}

function StatusDonut({ counts }) {
  const entries = Object.entries(counts);
  const total = entries.reduce((s, [, n]) => s + n, 0);
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label="Appointment status breakdown">
          <circle cx="70" cy="70" r={r} fill="none" strokeWidth="16" className="stroke-gray-100 dark:stroke-gray-800" />
          {total > 0 &&
            entries.map(([status, n]) => {
              const len = (n / total) * c;
              const el = (
                <circle
                  key={status}
                  cx="70"
                  cy="70"
                  r={r}
                  fill="none"
                  strokeWidth="16"
                  stroke={STATUS_COLORS[status]}
                  strokeDasharray={`${len} ${c - len}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-gray-900 dark:text-white">{total}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">total</span>
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {entries.map(([status, n]) => (
          <li key={status} className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[status] }} />
            <span className="capitalize">{status}</span>
            <span className="ml-auto pl-4 font-semibold tabular-nums text-gray-900 dark:text-white">{n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActivityBars({ series }) {
  const max = Math.max(...series, 1);
  const today = startOfDay(new Date());
  return (
    <div className="flex h-40 items-end gap-1.5">
      {series.map((v, i) => {
        const d = new Date(today - (series.length - 1 - i) * DAY);
        const isToday = i === series.length - 1;
        return (
          <div key={i} className="group flex flex-1 flex-col items-center gap-1.5">
            <span className="text-[10px] font-medium tabular-nums text-gray-400 opacity-0 transition group-hover:opacity-100">
              {v}
            </span>
            <div
              className={`w-full rounded-t-md ${isToday ? "bg-blue-600" : "bg-blue-200 dark:bg-blue-900/50"}`}
              style={{ height: `${Math.max((v / max) * 100, 4)}%` }}
              title={`${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}: ${v}`}
            />
            <span className="text-[10px] text-gray-400">{d.getDate()}</span>
          </div>
        );
      })}
    </div>
  );
}

function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950 ${className}`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-6 py-5 dark:border-gray-800">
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

/* ---------------------------- main component ---------------------------- */

const TABS = ["all", "pending", "confirmed", "completed", "cancelled"];

function DoctorDashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [now, setNow] = useState(new Date());
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);

  const fetchDashboardData = useCallback(async (silent = false) => {
    try {
      silent ? setRefreshing(true) : setLoading(true);
      setError(false);

      const [doctorResponse, appointmentsResponse] = await Promise.all([
        apiRequest("/doctors/me"),
        apiRequest("/appointments/doctor"),
      ]);

      setDoctor(doctorResponse.data?.doctor || doctorResponse.doctor || null);
      setAppointments(
        appointmentsResponse.data?.appointments || appointmentsResponse.appointments || [],
      );
    } catch (err) {
      console.error("Failed to load doctor dashboard:", err);
      if (!silent) setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    const refresh = setInterval(() => fetchDashboardData(true), 60000); // auto-refresh
    const clock = setInterval(() => setNow(new Date()), 30000); // live countdown
    return () => {
      clearInterval(refresh);
      clearInterval(clock);
    };
  }, [fetchDashboardData]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  /* Change appointment status (optimistic update, rolls back on failure).
     ⚠ Adjust the endpoint / payload to match your backend. */
  const updateStatus = async (id, status) => {
    const previous = appointments;
    setBusyId(id);
    setAppointments((list) => list.map((a) => (a._id === id ? { ...a, status } : a)));
    try {
      await apiRequest(`/appointments/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setToast({ type: "success", text: `Appointment marked as ${status}.` });
    } catch (err) {
      console.error(err);
      setAppointments(previous);
      setToast({ type: "error", text: "Couldn't update the appointment. Try again." });
    } finally {
      setBusyId(null);
    }
  };

  /* ------------------------------ derived data ------------------------------ */

  const data = useMemo(() => {
    const today = new Date();
    const todays = appointments
      .filter((a) => a.appointmentDate && isSameDay(new Date(a.appointmentDate), today))
      .sort((x, y) => new Date(x.appointmentDate) - new Date(y.appointmentDate));

    const count = (s) => appointments.filter((a) => a.status === s).length;
    const counts = {
      completed: count("completed"),
      confirmed: count("confirmed"),
      pending: count("pending"),
      cancelled: count("cancelled"),
    };

    const patientIds = new Set(appointments.map((a) => a.patient?._id).filter(Boolean));
    const todaysDone = todays.filter((a) => a.status === "completed").length;

    const pendingList = appointments
      .filter((a) => a.status === "pending")
      .sort((x, y) => new Date(x.appointmentDate) - new Date(y.appointmentDate));

    const finished = counts.completed + counts.cancelled;
    const completionRate = finished ? Math.round((counts.completed / finished) * 100) : 0;

    return {
      todays,
      counts,
      patients: patientIds.size,
      todaysDone,
      pendingList,
      completionRate,
      next: todays.find(
        (a) => new Date(a.appointmentDate) >= now && ["pending", "confirmed"].includes(a.status),
      ),
      series14: dailySeries(appointments, 14),
      seriesToday: dailySeries(appointments, 14),
      seriesCompleted: dailySeries(appointments, 14, (a) => a.status === "completed"),
      seriesPending: dailySeries(appointments, 14, (a) => a.status === "pending"),
      seriesPatients: dailyPatientSeries(appointments, 14),
      recentPatients: [
        ...new Map(
          [...appointments]
            .filter((a) => a.patient?._id && a.status === "completed")
            .sort((x, y) => new Date(y.appointmentDate) - new Date(x.appointmentDate))
            .map((a) => [a.patient._id, a]),
        ).values(),
      ].slice(0, 5),
    };
  }, [appointments, now]);

  const visibleToday = data.todays.filter((a) => {
    const matchesTab = tab === "all" || a.status === tab;
    const name = a.patient?.user?.name?.toLowerCase() || "";
    const reason = a.reason?.toLowerCase() || "";
    const q = query.trim().toLowerCase();
    return matchesTab && (!q || name.includes(q) || reason.includes(q));
  });

  const kpis = [
    {
      title: "Total patients",
      value: data.patients,
      description: "Across all appointments",
      icon: Users,
      iconBg: "bg-blue-100 dark:bg-blue-900/30",
      iconColor: "text-blue-600 dark:text-blue-400",
      color: "#2563eb",
      series: data.seriesPatients,
    },
    {
      title: "Today's appointments",
      value: data.todays.length,
      description: `${data.todaysDone} completed`,
      icon: CalendarDays,
      iconBg: "bg-purple-100 dark:bg-purple-900/30",
      iconColor: "text-purple-600 dark:text-purple-400",
      color: "#9333ea",
      series: data.seriesToday,
    },
    {
      title: "Completed visits",
      value: data.counts.completed,
      description: `${data.completionRate}% completion rate`,
      icon: CheckCircle2,
      iconBg: "bg-green-100 dark:bg-green-900/30",
      iconColor: "text-green-600 dark:text-green-400",
      color: "#16a34a",
      series: data.seriesCompleted,
    },
    {
      title: "Pending requests",
      value: data.counts.pending,
      description: "Awaiting your action",
      icon: Clock3,
      iconBg: "bg-orange-100 dark:bg-orange-900/30",
      iconColor: "text-orange-600 dark:text-orange-400",
      color: "#d97706",
      series: data.seriesPending,
    },
  ];

  const progress = data.todays.length ? Math.round((data.todaysDone / data.todays.length) * 100) : 0;
  const doctorName = doctor?.user?.name || "Doctor";

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {loading && <LoadingState message="Loading doctor dashboard..." />}

      {error && !loading && (
        <ErrorState
          title="Unable to load dashboard"
          message="We couldn't load your dashboard data."
          onRetry={() => fetchDashboardData()}
        />
      )}

      <DoctorSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <main className="lg:ml-64">
        <DoctorTopbar
          setSidebarOpen={setSidebarOpen}
          todayCount={data.todays.length}
          nextAppointment={data.next?.appointmentDate}
        />

        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          {/* ------------------------------ Hero ------------------------------ */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-blue-700 via-blue-600 to-indigo-700 p-7 text-white shadow-lg lg:col-span-2">
              <Stethoscope
                size={180}
                className="pointer-events-none absolute -right-8 -top-8 text-white/10"
                aria-hidden="true"
              />
              <p className="text-sm text-blue-100">
                {now.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <h1 className="mt-1 text-3xl font-bold">
                {greeting(now.getHours())}, {doctorName.startsWith("Dr") ? doctorName : `Dr. ${doctorName}`}
              </h1>
              <p className="mt-2 max-w-md text-blue-100">
                {data.todays.length === 0
                  ? "Your schedule is clear today."
                  : `You have ${data.todays.length} appointment${data.todays.length > 1 ? "s" : ""} today${
                      data.counts.pending ? ` and ${data.counts.pending} request${data.counts.pending > 1 ? "s" : ""} waiting for you` : ""
                    }.`}
              </p>

              <div className="mt-6 max-w-md">
                <div className="mb-1.5 flex justify-between text-xs text-blue-100">
                  <span>Today's progress</span>
                  <span className="tabular-nums">
                    {data.todaysDone}/{data.todays.length} seen
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-700"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/doctor-appointments"
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-700"
                >
                  <CalendarDays size={16} />
                  Open schedule
                </Link>
                <Link
                  to="/doctor-profile"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2.5 text-sm font-medium hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <UserRound size={16} />
                  My profile
                </Link>
                <button
                  onClick={() => fetchDashboardData(true)}
                  disabled={refreshing}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2.5 text-sm font-medium hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"
                >
                  <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
                  Refresh
                </button>
              </div>
            </div>

            {/* Next patient */}
            <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400">
                <Timer size={16} className="text-blue-600" />
                Up next
              </div>
              {data.next ? (
                <>
                  <div className="mt-5 flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                      {initials(data.next.patient?.user?.name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-semibold text-gray-900 dark:text-white">
                        {data.next.patient?.user?.name || "Unknown patient"}
                      </h3>
                      <p className="truncate text-sm text-gray-500 dark:text-gray-400">
                        {data.next.reason || "Reason not recorded"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Time</p>
                      <p className="mt-0.5 font-semibold text-gray-900 dark:text-white">
                        {fmtTime(data.next.appointmentDate)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Starts</p>
                      <p className="mt-0.5 font-semibold text-blue-600">
                        {countdown(new Date(data.next.appointmentDate), now)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-auto flex gap-2 pt-5">
                    {data.next.status === "pending" && (
                      <button
                        onClick={() => updateStatus(data.next._id, "confirmed")}
                        disabled={busyId === data.next._id}
                        className="flex-1 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                      >
                        Confirm
                      </button>
                    )}
                    <button
                      onClick={() => updateStatus(data.next._id, "completed")}
                      disabled={busyId === data.next._id}
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      Mark completed
                    </button>
                  </div>
                </>
              ) : (
                <div className="my-auto py-8 text-center">
                  <CheckCircle2 size={36} className="mx-auto text-green-500" />
                  <p className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
                    No more patients today
                  </p>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Upcoming appointments will show up here.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ------------------------------ KPIs ------------------------------ */}
          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((k) => (
              <KpiCard key={k.title} {...k} />
            ))}
          </div>

          {/* --------------------- Schedule + side column --------------------- */}
          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <Panel
              className="xl:col-span-2"
              title="Today's schedule"
              subtitle={`${data.todays.length} appointment${data.todays.length === 1 ? "" : "s"} scheduled`}
              action={
                <Link to="/doctor-appointments" className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700">
                  View all <ChevronRight size={14} />
                </Link>
              }
            >
              {/* filters */}
              <div className="flex flex-col gap-3 border-b border-gray-200 px-6 py-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1.5" role="tablist">
                  {TABS.map((t) => (
                    <button
                      key={t}
                      role="tab"
                      aria-selected={tab === t}
                      onClick={() => setTab(t)}
                      className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
                        tab === t
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <label className="relative block">
                  <span className="sr-only">Search today's patients</span>
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search patient or reason"
                    className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-8 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white sm:w-56"
                  />
                </label>
              </div>

              <div className="divide-y divide-gray-200 dark:divide-gray-800">
                {visibleToday.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <CalendarDays size={40} className="mx-auto text-gray-400 dark:text-gray-600" />
                    <h3 className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
                      {data.todays.length === 0 ? "No appointments today" : "No matching appointments"}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {data.todays.length === 0
                        ? "Your schedule is clear for today."
                        : "Clear the search or pick another status."}
                    </p>
                  </div>
                ) : (
                  visibleToday.map((a) => {
                    const age = getAge(a.patient?.dateOfBirth);
                    const past = new Date(a.appointmentDate) < now;
                    const open = a.status === "pending" || a.status === "confirmed";
                    return (
                      <div
                        key={a._id}
                        className="flex flex-col gap-4 px-6 py-5 transition hover:bg-gray-50 dark:hover:bg-gray-900 lg:flex-row lg:items-center"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                            {initials(a.patient?.user?.name)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate font-semibold text-gray-900 dark:text-white">
                              {a.patient?.user?.name || "Unknown patient"}
                            </h3>
                            <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">
                              {age !== null ? `${age} years` : "Age not recorded"} • {a.reason || "Reason not recorded"}
                            </p>
                          </div>
                        </div>

                        <div className={`flex items-center gap-2 text-sm ${past && open ? "text-red-600" : "text-gray-600 dark:text-gray-300"}`}>
                          <Clock3 size={16} className={past && open ? "text-red-600" : "text-blue-600"} />
                          {fmtTime(a.appointmentDate)}
                          {past && open && <span className="text-xs">(overdue)</span>}
                        </div>

                        <span className={`w-fit rounded-full px-3 py-1 text-xs font-medium capitalize ${STATUS[a.status] || STATUS.pending}`}>
                          {a.status || "unknown"}
                        </span>

                        {open && (
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => updateStatus(a._id, "completed")}
                              disabled={busyId === a._id}
                              aria-label="Mark completed"
                              title="Mark completed"
                              className="rounded-lg border border-gray-200 p-2 text-green-600 hover:bg-green-50 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-green-900/20"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              onClick={() => updateStatus(a._id, "cancelled")}
                              disabled={busyId === a._id}
                              aria-label="Cancel appointment"
                              title="Cancel appointment"
                              className="rounded-lg border border-gray-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-red-900/20"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </Panel>

            <div className="space-y-6">
              {/* Pending inbox */}
              <Panel
                title="Requests inbox"
                subtitle={`${data.counts.pending} awaiting action`}
              >
                {data.pendingList.length === 0 ? (
                  <div className="px-6 py-10 text-center">
                    <Inbox size={32} className="mx-auto text-gray-400 dark:text-gray-600" />
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">You're all caught up.</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                    {data.pendingList.slice(0, 4).map((a) => (
                      <li key={a._id} className="px-6 py-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                              {a.patient?.user?.name || "Unknown patient"}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                              {a.appointmentDate
                                ? new Date(a.appointmentDate).toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                  })
                                : "No date"}{" "}
                              • {fmtTime(a.appointmentDate)}
                            </p>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => updateStatus(a._id, "confirmed")}
                              disabled={busyId === a._id}
                              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => updateStatus(a._id, "cancelled")}
                              disabled={busyId === a._id}
                              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>

              {/* Quick actions */}
              <Panel title="Quick actions" subtitle="Frequently used">
                <div className="space-y-3 p-6">
                  {[
                    { to: "/doctor-patients", icon: Users, label: "View patients", sub: "Manage your patients", tone: "blue" },
                    { to: "/doctor-appointments", icon: CalendarDays, label: "Manage schedule", sub: "View your calendar", tone: "purple" },
                    { to: "/doctor-appointments", icon: FileText, label: "Create prescription", sub: "Add a new prescription", tone: "green" },
                  ].map(({ to, icon: Icon, label, sub, tone }) => (
                    <Link
                      key={label}
                      to={to}
                      className={`flex items-center gap-4 rounded-xl border border-gray-200 p-4 transition dark:border-gray-800 ${
                        tone === "blue"
                          ? "hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/10"
                          : tone === "purple"
                            ? "hover:border-purple-500 hover:bg-purple-50 dark:hover:bg-purple-900/10"
                            : "hover:border-green-500 hover:bg-green-50 dark:hover:bg-green-900/10"
                      }`}
                    >
                      <div
                        className={`rounded-lg p-2.5 ${
                          tone === "blue"
                            ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30"
                            : tone === "purple"
                              ? "bg-purple-100 text-purple-600 dark:bg-purple-900/30"
                              : "bg-green-100 text-green-600 dark:bg-green-900/30"
                        }`}
                      >
                        <Icon size={20} />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{label}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{sub}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </Panel>
            </div>
          </div>

          {/* ------------------------------ Analytics ------------------------------ */}
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Panel title="Appointment activity" subtitle="Last 14 days" className="lg:col-span-2">
              <div className="p-6">
                <ActivityBars series={data.series14} />
              </div>
            </Panel>

            <Panel title="Status breakdown" subtitle="All appointments">
              <div className="p-6">
                <StatusDonut counts={data.counts} />
                <div className="mt-6 flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3 text-sm dark:bg-gray-900">
                  <span className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                    <Activity size={16} className="text-green-600" />
                    Completion rate
                  </span>
                  <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                    {data.completionRate}%
                  </span>
                </div>
              </div>
            </Panel>
          </div>

          {/* ------------------------------ Weekly chart ------------------------------ */}
          <div className="mt-6">
            <WeeklyOverview appointments={appointments} />
          </div>

          {/* ------------------------------ Recent patients ------------------------------ */}
          <div className="mt-6">
            <Panel
              title="Recent patients"
              subtitle="Last completed visits"
              action={
                <Link to="/doctor-patients" className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700">
                  All patients <ChevronRight size={14} />
                </Link>
              }
            >
              {data.recentPatients.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  Completed visits will appear here.
                </p>
              ) : (
                <ul className="grid divide-y divide-gray-200 dark:divide-gray-800 md:grid-cols-2 md:divide-y-0">
                  {data.recentPatients.map((a) => (
                    <li key={a.patient._id} className="flex items-center gap-3 px-6 py-3.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
                        {initials(a.patient?.user?.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                          {a.patient?.user?.name || "Unknown patient"}
                        </p>
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                          {new Date(a.appointmentDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}{" "}
                          • {a.reason || "Reason not recorded"}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.type === "error" ? "bg-red-600" : "bg-gray-900 dark:bg-gray-700"
          }`}
        >
          {toast.type === "error" ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default DoctorDashboard;