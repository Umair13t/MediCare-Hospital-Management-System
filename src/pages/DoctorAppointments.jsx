import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownUp,
  CalendarDays,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileText,
  RefreshCw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/api";
import DoctorSidebar from "../Components/dashboard/DoctorSidebar";
import DoctorTopbar from "../Components/dashboard/DoctorTopbar";

/* ------------------------------ configuration ------------------------------ */

const PAGE_SIZE = 20;
const DAY = 24 * 60 * 60 * 1000;

// ⚠ Adjust to match your backend
const statusEndpoint = (id) => `/appointments/${id}/status`;

const STATUS = {
  pending: {
    label: "Pending",
    icon: Clock3,
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    bar: "bg-amber-500",
  },
  confirmed: {
    label: "Confirmed",
    icon: CheckCircle2,
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    bar: "bg-blue-600",
  },
  completed: {
    label: "Completed",
    icon: CheckCheck,
    badge: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    bar: "bg-green-600",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    badge: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    bar: "bg-red-500",
  },
};

const RANGES = [
  { key: "all", label: "All dates" },
  { key: "today", label: "Today" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
];

/* --------------------------------- helpers --------------------------------- */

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

const fmtTime = (d) =>
  new Date(d).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

const dayLabel = (d) => {
  const diff = Math.round((startOfDay(new Date(d)) - startOfDay(new Date())) / DAY);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return new Date(d).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: new Date(d).getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
};

/** "In 25 min" / "Overdue" for open appointments within a day of now. */
const relative = (date, status, now) => {
  if (status === "completed" || status === "cancelled") return null;
  const mins = Math.round((new Date(date) - now) / 60000);
  if (Math.abs(mins) > 24 * 60) return null;
  if (mins < 0) return { text: "Overdue", late: true };
  if (mins < 60) return { text: `In ${Math.max(mins, 1)} min`, late: false };
  return { text: `In ${Math.floor(mins / 60)}h ${mins % 60}m`, late: false };
};

const norm = (a) => (a.status || "pending").toLowerCase();

const exportCsv = (rows) => {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = ["Patient", "Age", "Date", "Time", "Reason", "Status"];
  const lines = rows.map((a) =>
    [
      a.patient?.user?.name,
      getAge(a.patient?.dateOfBirth),
      a.appointmentDate ? new Date(a.appointmentDate).toLocaleDateString("en-US") : "",
      a.appointmentDate ? fmtTime(a.appointmentDate) : "",
      a.reason,
      norm(a),
    ]
      .map(esc)
      .join(","),
  );
  const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `appointments-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

/* ------------------------------- UI pieces ------------------------------- */

function Toast({ toast }) {
  if (!toast) return null;
  const error = toast.type === "error";
  return (
    <div
      role="status"
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
        error ? "bg-red-600" : "bg-gray-900 dark:bg-gray-700"
      }`}
    >
      {error ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
      {toast.text}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-800" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex animate-pulse items-center gap-5 px-6 py-5">
          <div className="h-8 w-16 rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-800" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-1/4 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-3 w-1/3 rounded bg-gray-100 dark:bg-gray-900" />
          </div>
          <div className="h-6 w-20 rounded-full bg-gray-100 dark:bg-gray-900" />
        </div>
      ))}
    </div>
  );
}

function AppointmentRow({ appointment: a, now, busy, onStatus }) {
  const status = norm(a);
  const cfg = STATUS[status] || STATUS.pending;
  const Icon = cfg.icon;
  const age = getAge(a.patient?.dateOfBirth);
  const rel = relative(a.appointmentDate, status, now);

  const iconBtn =
    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50";

  return (
    <li className="relative flex flex-col gap-4 px-6 py-5 transition hover:bg-gray-50 dark:hover:bg-gray-900/60 lg:flex-row lg:items-center">
      <span className={`absolute inset-y-0 left-0 w-1 ${cfg.bar}`} aria-hidden="true" />

      {/* Time */}
      <div className="w-28 shrink-0">
        <p className="text-lg font-bold tabular-nums text-gray-900 dark:text-white">
          {a.appointmentDate ? fmtTime(a.appointmentDate) : "—"}
        </p>
        {rel && (
          <p className={`text-xs font-medium ${rel.late ? "text-red-600" : "text-blue-600 dark:text-blue-400"}`}>
            {rel.text}
          </p>
        )}
      </div>

      {/* Patient */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
          {initials(a.patient?.user?.name)}
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold text-gray-900 dark:text-white">
            {a.patient?.user?.name || "Unknown patient"}
          </p>
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">
            {age !== null ? `Age ${age}` : "Age unavailable"} • {a.reason || "General consultation"}
          </p>
        </div>
      </div>

      {/* Status */}
      <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${cfg.badge}`}>
        <Icon size={14} />
        {cfg.label}
      </span>

      {/* Actions */}
      <div className="flex flex-wrap gap-2 lg:w-72 lg:justify-end">
        {status === "pending" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => onStatus(a._id, "confirmed")}
              className={`${iconBtn} bg-blue-600 text-white hover:bg-blue-700`}
            >
              <Check size={14} />
              Accept
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onStatus(a._id, "cancelled")}
              className={`${iconBtn} border border-gray-200 text-red-600 hover:bg-red-50 dark:border-gray-700 dark:hover:bg-red-900/20`}
            >
              <X size={14} />
              Decline
            </button>
          </>
        )}

        {status === "confirmed" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatus(a._id, "completed")}
            className={`${iconBtn} bg-green-600 text-white hover:bg-green-700`}
          >
            <CheckCheck size={14} />
            Complete
          </button>
        )}

        {status === "completed" && (
          
<Link
  to={`/prescriptions/${a.patient?._id}?appointmentId=${a._id}`}
  className={`${iconBtn} bg-green-600 text-white hover:bg-green-700`}
>
  <FileText size={14} />
  Prescription
</Link>

        )}

        <Link
          to={`/doctor-appointments/${a._id}`}
          className={`${iconBtn} border border-gray-200 text-gray-700 hover:border-blue-500 hover:text-blue-600 dark:border-gray-700 dark:text-gray-300`}
        >
          <Eye size={14} />
          View
        </Link>
      </div>
    </li>
  );
}

/* --------------------------------- page --------------------------------- */

function DoctorAppointments() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(new Date());
  const [toast, setToast] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [range, setRange] = useState("all");
  const [sort, setSort] = useState("asc");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/appointments/doctor");
      setAppointments(res.data?.appointments || res.appointments || []);
    } catch (err) {
      console.error("Doctor Appointments Error:", err);
      setError(err.message || "Failed to load appointments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => setLimit(PAGE_SIZE), [search, status, range, sort]);

  const updateStatus = async (id, next) => {
    const previous = appointments;
    setBusyId(id);
    setAppointments((list) => list.map((a) => (a._id === id ? { ...a, status: next } : a)));
    try {
      await apiRequest(statusEndpoint(id), { method: "PATCH", body: JSON.stringify({ status: next }) });
      setToast({ type: "success", text: `Appointment marked as ${next}.` });
    } catch (err) {
      console.error(err);
      setAppointments(previous);
      setToast({ type: "error", text: "Couldn't update the appointment. Try again." });
    } finally {
      setBusyId(null);
    }
  };

  const chooseRange = (key) => {
    setRange(key);
    setSort(key === "past" ? "desc" : "asc");
  };

  /* Filter by date + search first (status tab counts reflect this set) */
  const base = useMemo(() => {
    const today = startOfDay(new Date()).getTime();
    const q = search.trim().toLowerCase();

    return appointments.filter((a) => {
      if (!a.appointmentDate) return false;
      const day = startOfDay(new Date(a.appointmentDate)).getTime();
      if (range === "today" && day !== today) return false;
      if (range === "upcoming" && day <= today) return false;
      if (range === "past" && day >= today) return false;

      if (!q) return true;
      return (
        (a.patient?.user?.name || "").toLowerCase().includes(q) ||
        (a.reason || "").toLowerCase().includes(q)
      );
    });
  }, [appointments, range, search]);

  const counts = useMemo(() => {
    const c = { all: base.length, pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
    base.forEach((a) => {
      const s = norm(a);
      if (c[s] !== undefined) c[s] += 1;
    });
    return c;
  }, [base]);

  const filtered = useMemo(() => {
    const list = base.filter((a) => status === "all" || norm(a) === status);
    return list.sort((x, y) =>
      sort === "asc"
        ? new Date(x.appointmentDate) - new Date(y.appointmentDate)
        : new Date(y.appointmentDate) - new Date(x.appointmentDate),
    );
  }, [base, status, sort]);

  const shown = filtered.slice(0, limit);

  const groups = useMemo(() => {
    const map = new Map();
    shown.forEach((a) => {
      const key = startOfDay(new Date(a.appointmentDate)).getTime();
      if (!map.has(key)) map.set(key, { label: dayLabel(a.appointmentDate), items: [] });
      map.get(key).items.push(a);
    });
    return [...map.values()];
  }, [shown]);

  const tabs = [
    { key: "all", label: "All" },
    ...Object.entries(STATUS).map(([key, v]) => ({ key, label: v.label })),
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <DoctorSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <main className="lg:ml-64">
        <DoctorTopbar setSidebarOpen={setSidebarOpen} />

        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          {/* Header */}
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold tracking-wide text-blue-600">SCHEDULE</p>
              <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">Appointments</h1>
              <p className="mt-2 text-gray-500 dark:text-gray-400">
                Review requests, run your day and keep every visit on track.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={fetchAppointments}
                disabled={loading}
                aria-label="Refresh appointments"
                className="rounded-xl border border-gray-200 bg-white p-3 text-gray-600 hover:border-blue-500 hover:text-blue-600 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300"
              >
                <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
              </button>
              <button
                type="button"
                onClick={() => exportCsv(filtered)}
                disabled={filtered.length === 0}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 hover:border-blue-500 hover:text-blue-600 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300"
              >
                <Download size={17} />
                Export CSV
              </button>
            </div>
          </div>

          {/* Controls */}
          <div className="mb-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <label className="relative flex-1">
                <span className="sr-only">Search appointments</span>
                <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by patient or reason"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:bg-gray-950"
                />
              </label>

              <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-gray-900" role="tablist" aria-label="Date range">
                {RANGES.map((r) => (
                  <button
                    key={r.key}
                    role="tab"
                    aria-selected={range === r.key}
                    onClick={() => chooseRange(r.key)}
                    className={`flex-1 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                      range === r.key
                        ? "bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white"
                        : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSort((s) => (s === "asc" ? "desc" : "asc"))}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
              >
                <ArrowDownUp size={16} />
                {sort === "asc" ? "Soonest first" : "Latest first"}
              </button>
            </div>
          </div>

          {/* Status tabs */}
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter by status">
            {tabs.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={status === t.key}
                onClick={() => setStatus(t.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                  status === t.key
                    ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300"
                }`}
              >
                {STATUS[t.key] && (
                  <span className={`h-2 w-2 rounded-full ${STATUS[t.key].bar}`} aria-hidden="true" />
                )}
                {t.label}
                <span
                  className={`rounded-full px-1.5 text-xs tabular-nums ${
                    status === t.key ? "bg-white/20" : "bg-gray-100 text-gray-500 dark:bg-gray-800"
                  }`}
                >
                  {counts[t.key]}
                </span>
              </button>
            ))}
          </div>

          {/* Agenda */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            {loading ? (
              <Skeleton />
            ) : error ? (
              <div className="px-6 py-20 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-500 dark:bg-red-900/20">
                  <XCircle size={24} />
                </div>
                <h2 className="mt-4 font-semibold text-gray-900 dark:text-white">Couldn't load appointments</h2>
                <p className="mt-1 text-sm text-gray-500">{error}</p>
                <button
                  type="button"
                  onClick={fetchAppointments}
                  className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Try again
                </button>
              </div>
            ) : groups.length === 0 ? (
              <div className="px-6 py-20 text-center">
                <CalendarDays size={40} className="mx-auto text-gray-400" />
                <h2 className="mt-4 font-semibold text-gray-900 dark:text-white">No appointments found</h2>
                <p className="mt-1 text-sm text-gray-500">Try changing the search, date range or status.</p>
              </div>
            ) : (
              groups.map((g) => (
                <section key={g.label} aria-label={g.label}>
                  <h2 className="flex items-center justify-between border-b border-t border-gray-200 bg-gray-50 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-gray-500 first:border-t-0 dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-400">
                    <span className={g.label === "Today" ? "text-blue-600 dark:text-blue-400" : ""}>{g.label}</span>
                    <span className="tabular-nums">
                      {g.items.length} appointment{g.items.length > 1 ? "s" : ""}
                    </span>
                  </h2>
                  <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                    {g.items.map((a) => (
                      <AppointmentRow
                        key={a._id}
                        appointment={a}
                        now={now}
                        busy={busyId === a._id}
                        onStatus={updateStatus}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}

            {!loading && !error && filtered.length > limit && (
              <div className="border-t border-gray-200 p-4 text-center dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setLimit((l) => l + PAGE_SIZE)}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:border-blue-500 hover:text-blue-600 dark:border-gray-700 dark:text-gray-300"
                >
                  Show more ({filtered.length - limit} remaining)
                </button>
              </div>
            )}
          </div>

          <div className="mt-6">
            <Link to="/doctor-dashboard" className="text-sm font-medium text-blue-600 hover:text-blue-700">
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </main>

      <Toast toast={toast} />
    </div>
  );
}

export default DoctorAppointments;