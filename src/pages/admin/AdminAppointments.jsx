import {
  AlertTriangle,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Download,
  Eye,
  LoaderCircle,
  RefreshCw,
  Search,
  X,
  XCircle,
} from "lucide-react";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiRequest } from "../../api/api";

/* ------------------------------------------------------------------ */
/* Settings you may want to change                                     */
/* ------------------------------------------------------------------ */

const PAGE_SIZE = 10;

/* ------------------------------------------------------------------ */
/* Configuration                                                       */
/* ------------------------------------------------------------------ */

const STATUS = {
  pending: {
    label: "Pending",
    icon: Clock3,
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    iconBg: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
  },
  confirmed: {
    label: "Confirmed",
    icon: CalendarDays,
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    iconBg: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    badge: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    iconBg: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    badge: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    iconBg: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
  },
};

const STATUS_ORDER = ["pending", "confirmed", "completed", "cancelled"];

// Which status can an appointment move to from its current one.
const TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
};

const ACTIONS = {
  confirmed: { label: "Confirm", icon: CheckCircle2 },
  completed: { label: "Complete", icon: CheckCheck },
  cancelled: { label: "Cancel", icon: XCircle },
};

const RANGES = [
  { value: "all", label: "All dates" },
  { value: "today", label: "Today" },
  { value: "next7", label: "Next 7 days" },
  { value: "past", label: "Past" },
];

const SORTS = [
  { value: "soonest", label: "Soonest first" },
  { value: "latest", label: "Latest first" },
  { value: "booked", label: "Recently booked" },
  { value: "patient", label: "Patient A–Z" },
];

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-gray-950";

const fieldClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const getMessage = (error, fallback) => (error instanceof Error ? error.message : fallback);

const getAppointments = (response) =>
  [response?.data?.appointments, response?.appointments, response?.data].find(Array.isArray) || [];

const patientName = (a) => a?.patient?.user?.name || "Unknown patient";
const doctorName = (a) => a?.doctor?.user?.name || "Unknown doctor";
const departmentName = (a) => a?.department?.name || a?.doctor?.department?.name || "—";

const initials = (name) =>
  name
    ?.split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "P";

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatDate = (value) => {
  const d = toDate(value);
  if (!value) return "Date unavailable";
  if (!d) return "Invalid date";
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
};

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Whole days from today to the appointment (negative = in the past). */
const dayDiff = (value, now) => {
  const d = toDate(value);
  if (!d) return null;
  return Math.round((startOfDay(d) - startOfDay(now)) / 86400000);
};

const relativeDay = (value, now) => {
  const diff = dayDiff(value, now);
  if (diff === null) return "";
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return diff > 1 ? `In ${diff} days` : `${Math.abs(diff)} days ago`;
};

const isOverdue = (a, now) => {
  const d = toDate(a?.appointmentDate);
  return !!d && d < now && (a.status === "pending" || a.status === "confirmed");
};

const matchesRange = (a, range, now) => {
  if (range === "all") return true;
  const diff = dayDiff(a?.appointmentDate, now);
  if (diff === null) return false;
  if (range === "today") return diff === 0;
  if (range === "next7") return diff >= 0 && diff <= 7;
  if (range === "past") return diff < 0;
  return true;
};

const timeValue = (value, fallback) => toDate(value)?.getTime() ?? fallback;

const sorters = {
  soonest: (x, y) =>
    timeValue(x.appointmentDate, Infinity) - timeValue(y.appointmentDate, Infinity),
  latest: (x, y) =>
    timeValue(y.appointmentDate, -Infinity) - timeValue(x.appointmentDate, -Infinity),
  booked: (x, y) => timeValue(y.createdAt, -Infinity) - timeValue(x.createdAt, -Infinity),
  patient: (x, y) => patientName(x).localeCompare(patientName(y)),
};

/** Prefix risky cells so spreadsheet apps never run them as formulas. */
const csvCell = (value) => {
  let text = String(value ?? "");
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

const exportCsv = (rows) => {
  const lines = [
    ["Patient", "Patient email", "Doctor", "Department", "Scheduled", "Status", "Reason"],
    ...rows.map((a) => [
      patientName(a),
      a?.patient?.user?.email,
      doctorName(a),
      departmentName(a),
      formatDate(a.appointmentDate),
      a.status,
      a.reason,
    ]),
  ].map((row) => row.map(csvCell).join(","));

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `appointments-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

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
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${config.badge}`}
    >
      <Icon size={12} aria-hidden="true" />
      {config.label}
    </span>
  );
}

function Avatar({ name, className = "h-10 w-10 text-sm" }) {
  return (
    <div
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 ${className}`}
    >
      {initials(name)}
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-white">
        {value || "—"}
      </dd>
    </div>
  );
}

/* Pending → Confirmed → Completed progress, with a separate cancelled state */
function Stepper({ status }) {
  if (status === "cancelled") {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-900/20 dark:text-red-300">
        <XCircle size={16} aria-hidden="true" />
        This appointment was cancelled.
      </div>
    );
  }

  const steps = ["pending", "confirmed", "completed"];
  const current = steps.indexOf(status);

  return (
    <ol className="flex items-center" aria-label="Appointment progress">
      {steps.map((step, i) => {
        const done = i < current || status === "completed";
        const active = i === current && status !== "completed";
        return (
          <li key={step} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <span
                aria-current={active ? "step" : undefined}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                  done
                    ? "bg-blue-600 text-white"
                    : active
                      ? "bg-blue-100 text-blue-700 ring-2 ring-blue-600 dark:bg-blue-900/40 dark:text-blue-300"
                      : "bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500"
                }`}
              >
                {done ? <CheckCircle2 size={16} aria-hidden="true" /> : i + 1}
              </span>
              <span
                className={`text-xs font-medium ${
                  done || active
                    ? "text-gray-900 dark:text-white"
                    : "text-gray-400 dark:text-gray-500"
                }`}
              >
                {STATUS[step].label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`mx-2 mb-5 h-0.5 flex-1 rounded ${
                  i < current || status === "completed"
                    ? "bg-blue-600"
                    : "bg-gray-200 dark:bg-gray-800"
                }`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function AdminAppointments() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [now, setNow] = useState(new Date());

  const [search, setSearch] = useState("");
  const [range, setRange] = useState("all");
  const [department, setDepartment] = useState("all");
  const [sort, setSort] = useState("soonest");
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState(() => new Set());
  const [selectedId, setSelectedId] = useState(null);
  const [confirm, setConfirm] = useState(null); // { targets, status }
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const closeRef = useRef(null);

  // The status filter lives in the URL so dashboard links like
  // /admin/appointments?status=pending open already filtered.
  const urlStatus = searchParams.get("status");
  const statusFilter = STATUS_ORDER.includes(urlStatus) ? urlStatus : "all";
  const setStatusFilter = (value) =>
    setSearchParams(value === "all" ? {} : { status: value }, { replace: true });

  /* ------------------------------ data ------------------------------ */

  const fetchAppointments = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const response = await apiRequest("/appointments");
      if (response?.success === false) {
        throw new Error(response.message || "Unable to load appointments.");
      }
      setAppointments(getAppointments(response));
      setLastUpdated(new Date());
    } catch (err) {
      setError(getMessage(err, "Unable to load appointments."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  // Any filter change goes back to page 1 and clears the selection.
  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [search, statusFilter, range, department, sort]);

  const selectedAppointment = useMemo(
    () => appointments.find((a) => a._id === selectedId) || null,
    [appointments, selectedId]
  );

  // Esc closes the confirm dialog first, then the drawer.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" || busy) return;
      if (confirm) setConfirm(null);
      else if (selectedId) setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirm, selectedId, busy]);

  useEffect(() => {
    if (selectedId) closeRef.current?.focus();
  }, [selectedId]);

  /* ------------------------- derived data ------------------------- */

  const counts = useMemo(() => {
    const result = { all: appointments.length, pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
    appointments.forEach((a) => {
      if (a?.status in result) result[a.status] += 1;
    });
    return result;
  }, [appointments]);

  const highlights = useMemo(
    () => ({
      today: appointments.filter(
        (a) => a.status !== "cancelled" && dayDiff(a.appointmentDate, now) === 0
      ).length,
      overdue: appointments.filter((a) => isOverdue(a, now)).length,
    }),
    [appointments, now]
  );

  const departments = useMemo(
    () =>
      [...new Set(appointments.map(departmentName).filter((n) => n !== "—"))].sort((a, b) =>
        a.localeCompare(b)
      ),
    [appointments]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments
      .filter((a) => {
        const text = [
          patientName(a),
          a?.patient?.user?.email,
          doctorName(a),
          a?.doctor?.user?.email,
          departmentName(a),
          a?.reason,
        ]
          .join(" ")
          .toLowerCase();

        return (
          (!q || text.includes(q)) &&
          (statusFilter === "all" || a.status === statusFilter) &&
          (department === "all" || departmentName(a) === department) &&
          matchesRange(a, range, now)
        );
      })
      .sort(sorters[sort]);
  }, [appointments, search, statusFilter, department, range, sort, now]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filtered.length);

  const pageIds = pageRows.map((a) => a._id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const someOnPage = pageIds.some((id) => selected.has(id));

  const bulk = useMemo(() => {
    const picked = appointments.filter((a) => selected.has(a._id));
    return {
      count: picked.length,
      confirmed: picked.filter((a) => a.status === "pending"),
      completed: picked.filter((a) => a.status === "confirmed"),
      cancelled: picked.filter((a) => TRANSITIONS[a.status]?.includes("cancelled")),
    };
  }, [appointments, selected]);

  const hasFilters =
    search.trim() !== "" || statusFilter !== "all" || range !== "all" || department !== "all";

  const clearFilters = () => {
    setSearch("");
    setRange("all");
    setDepartment("all");
    setStatusFilter("all");
  };

  /* ----------------------------- actions ----------------------------- */

  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPage) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });

  const toggleOne = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const applyStatus = async (targets, nextStatus) => {
    const valid = targets.filter((a) => a?._id && TRANSITIONS[a.status]?.includes(nextStatus));
    if (valid.length === 0 || busy) {
      setConfirm(null);
      return;
    }

    setBusy(true);
    try {
      const results = await Promise.allSettled(
        valid.map((a) =>
          apiRequest(`/appointments/${a._id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: nextStatus }),
          }).then((res) => {
            if (res?.success === false) throw new Error(res.message || "Update failed.");
            return res;
          })
        )
      );

      const failed = results.filter((r) => r.status === "rejected");
      const succeeded = results.length - failed.length;
      const word = STATUS[nextStatus].label.toLowerCase();

      if (failed.length === 0) {
        setToast({
          type: "success",
          text: `${succeeded} appointment${succeeded === 1 ? "" : "s"} marked as ${word}.`,
        });
      } else {
        setToast({
          type: "error",
          text: `${succeeded} updated, ${failed.length} failed. ${getMessage(failed[0].reason, "")}`.trim(),
        });
      }

      setSelected(new Set());
      await fetchAppointments(true);
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  // Cancelling, or changing more than one at once, always asks first.
  const requestAction = (targets, status) => {
    const valid = targets.filter((a) => TRANSITIONS[a.status]?.includes(status));
    if (valid.length === 0) return;
    if (status === "cancelled" || valid.length > 1) setConfirm({ targets: valid, status });
    else applyStatus(valid, status);
  };

  const handleExport = () => {
    if (filtered.length === 0) {
      setToast({ type: "error", text: "There are no appointments to export." });
      return;
    }
    exportCsv(filtered);
    setToast({ type: "success", text: `Exported ${filtered.length} appointments.` });
  };

  /* ------------------------------ render ------------------------------ */

  const statCards = [
    { key: "all", label: "All", icon: ClipboardList, iconBg: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" },
    ...STATUS_ORDER.map((key) => ({
      key,
      label: STATUS[key].label,
      icon: STATUS[key].icon,
      iconBg: STATUS[key].iconBg,
    })),
  ];

  return (
    <div>
      <main className="space-y-6">
        {/* -------------------------------- Header -------------------------------- */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Schedule management</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              Appointments
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Review bookings, confirm or cancel them, and keep the patient schedule moving.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!loading && (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                  <CalendarDays size={13} aria-hidden="true" />
                  {highlights.today} today
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    highlights.overdue > 0
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-900 dark:text-gray-300"
                  }`}
                >
                  <AlertTriangle size={13} aria-hidden="true" />
                  {highlights.overdue} overdue
                </span>
              </>
            )}
            {lastUpdated && (
              <span className="hidden text-xs text-gray-500 dark:text-gray-400 sm:inline" aria-live="polite">
                Updated at {lastUpdated.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchAppointments(true)}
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
          </div>
        </div>

        {/* ---------------------- Status cards (act as filters) ---------------------- */}
        <section aria-label="Filter by status" className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {statCards.map((card) => {
            const Icon = card.icon;
            const active = statusFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(card.key)}
                className={`rounded-2xl border bg-white p-4 text-left shadow-sm transition dark:bg-gray-950 ${
                  active
                    ? "border-blue-500 ring-2 ring-blue-500/30"
                    : "border-gray-200 hover:border-blue-400 dark:border-gray-800"
                } ${focusRing}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    {card.label}
                  </span>
                  <span className={`rounded-lg p-1.5 ${card.iconBg}`}>
                    <Icon size={16} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-3xl font-bold tabular-nums text-gray-900 dark:text-white">
                  {loading ? "—" : counts[card.key].toLocaleString()}
                </p>
              </button>
            );
          })}
        </section>

        {/* ------------------------------ Directory ------------------------------ */}
        <section
          aria-labelledby="directory-title"
          className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
        >
          <div className="border-b border-gray-200 px-6 py-5 dark:border-gray-800">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 id="directory-title" className="text-lg font-semibold text-gray-900 dark:text-white">
                  Appointment directory
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {loading
                    ? "Loading appointment records…"
                    : `${filtered.length.toLocaleString()} of ${appointments.length.toLocaleString()} appointments`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleExport}
                disabled={loading}
                className={`inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 ${focusRing}`}
              >
                <Download size={15} aria-hidden="true" />
                Export CSV
              </button>
            </div>

            {/* Filters */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="relative block sm:col-span-2 lg:col-span-1">
                <span className="sr-only">Search appointments</span>
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  aria-hidden="true"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Patient, doctor, reason…"
                  className={`${fieldClass} pl-9`}
                />
              </label>

              <label className="block">
                <span className="sr-only">Filter by date</span>
                <select value={range} onChange={(e) => setRange(e.target.value)} className={fieldClass}>
                  {RANGES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="sr-only">Filter by department</span>
                <select value={department} onChange={(e) => setDepartment(e.target.value)} className={fieldClass}>
                  <option value="all">All departments</option>
                  {departments.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="sr-only">Sort appointments</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)} className={fieldClass}>
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-gray-800 ${focusRing}`}
              >
                <X size={13} aria-hidden="true" />
                Clear all filters
              </button>
            )}
          </div>

          {/* Bulk action bar */}
          {bulk.count > 0 && (
            <div
              role="region"
              aria-label="Bulk actions"
              className="flex flex-wrap items-center gap-3 border-b border-blue-200 bg-blue-50 px-6 py-3 dark:border-blue-900/50 dark:bg-blue-900/20"
            >
              <p className="text-sm font-semibold text-blue-800 dark:text-blue-200">
                {bulk.count} selected
              </p>
              <div className="flex flex-wrap gap-2">
                {["confirmed", "completed", "cancelled"].map((status) => {
                  const list = bulk[status];
                  if (list.length === 0) return null;
                  const { label, icon: Icon } = ACTIONS[status];
                  return (
                    <button
                      key={status}
                      type="button"
                      disabled={busy}
                      onClick={() => requestAction(list, status)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60 ${
                        status === "cancelled" ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"
                      } ${focusRing}`}
                    >
                      <Icon size={14} aria-hidden="true" />
                      {label} ({list.length})
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setSelected(new Set())}
                className="ml-auto text-xs font-semibold text-blue-700 hover:underline dark:text-blue-300"
              >
                Clear selection
              </button>
            </div>
          )}

          {/* Body */}
          {loading ? (
            <div role="status" aria-label="Loading appointments" className="divide-y divide-gray-200 dark:divide-gray-800">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-6 py-5">
                  <div className="h-10 w-10 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                    <div className="h-3 w-1/4 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                  </div>
                </div>
              ))}
              <span className="sr-only">Loading appointment records…</span>
            </div>
          ) : error && appointments.length === 0 ? (
            <div role="alert" className="px-6 py-12 text-center">
              <AlertTriangle size={30} className="mx-auto text-red-500" aria-hidden="true" />
              <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
              <button
                type="button"
                onClick={() => fetchAppointments()}
                className={`mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 ${focusRing}`}
              >
                Try again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <ClipboardList size={36} className="mx-auto text-gray-400 dark:text-gray-600" aria-hidden="true" />
              <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">No appointments found</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {hasFilters ? "Try different filters or clear them." : "Bookings will appear here once patients make them."}
              </p>
            </div>
          ) : (
            <>
              {error && (
                <p role="alert" className="border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-200">
                  Refresh failed: {error} Showing the last data that loaded.
                </p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                    <tr>
                      <th scope="col" className="w-12 px-5 py-3.5">
                        <input
                          type="checkbox"
                          aria-label="Select all appointments on this page"
                          checked={allOnPage}
                          ref={(el) => {
                            if (el) el.indeterminate = someOnPage && !allOnPage;
                          }}
                          onChange={toggleAll}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800"
                        />
                      </th>
                      <th scope="col" className="px-3 py-3.5 font-semibold">Patient</th>
                      <th scope="col" className="px-3 py-3.5 font-semibold">Doctor</th>
                                            <th scope="col" className="px-3 py-3.5 font-semibold">Schedule</th>
                      <th scope="col" className="px-3 py-3.5 font-semibold">Status</th>
                      <th scope="col" className="px-5 py-3.5 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {pageRows.map((a) => {
                      const overdue = isOverdue(a, now);
                      const isSelected = selected.has(a._id);
                      const nextStatuses = TRANSITIONS[a.status] || [];
                      return (
                        <tr
                          key={a._id}
                          className={`transition ${
                            isSelected ? "bg-blue-50/70 dark:bg-blue-900/10" : "hover:bg-gray-50 dark:hover:bg-gray-900"
                          }`}
                        >
                          <td className="px-5 py-4">
                            <input
                              type="checkbox"
                              aria-label={`Select appointment for ${patientName(a)}`}
                              checked={isSelected}
                              onChange={() => toggleOne(a._id)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800"
                            />
                          </td>

                          <td className="px-3 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar name={patientName(a)} />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-gray-900 dark:text-white">
                                  {patientName(a)}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
                                  {a?.patient?.user?.email || "Email unavailable"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-3 py-4">
                            <p className="font-medium text-gray-900 dark:text-white">{doctorName(a)}</p>
                            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                              {[a?.doctor?.specialization, departmentName(a)].filter((x) => x && x !== "—").join(" • ") || "—"}
                            </p>
                          </td>

                                                    <td className="px-3 py-4">
                            <p className="tabular-nums text-gray-900 dark:text-white">
                              {formatDate(a.appointmentDate)}
                            </p>
                            <p className="mt-0.5 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                              {relativeDay(a.appointmentDate, now)}
                              {overdue && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                                  <AlertTriangle size={11} aria-hidden="true" />
                                  Overdue
                                </span>
                              )}
                            </p>
                          </td>

                          <td className="px-3 py-4">
                            <StatusBadge status={a.status} />
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-1.5">
                              {nextStatuses.map((status) => {
                                const { label, icon: Icon } = ACTIONS[status];
                                const danger = status === "cancelled";
                                return (
                                  <button
                                    key={status}
                                    type="button"
                                    disabled={busy}
                                    title={label}
                                    aria-label={`${label} appointment for ${patientName(a)}`}
                                    onClick={() => requestAction([a], status)}
                                    className={`rounded-lg border border-gray-200 p-2 disabled:opacity-50 dark:border-gray-700 ${
                                      danger
                                        ? "text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                                        : "text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
                                    } ${focusRing}`}
                                  >
                                    <Icon size={16} aria-hidden="true" />
                                  </button>
                                );
                              })}
                              <button
                                type="button"
                                title="View details"
                                aria-label={`View appointment for ${patientName(a)}`}
                                onClick={() => setSelectedId(a._id)}
                                className={`rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-700 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-blue-900/20 ${focusRing}`}
                              >
                                <Eye size={16} aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-6 py-4 text-sm dark:border-gray-800">
                <p className="text-gray-500 dark:text-gray-400">
                  Showing <span className="font-medium tabular-nums text-gray-900 dark:text-white">{rangeStart}–{rangeEnd}</span> of{" "}
                  <span className="font-medium tabular-nums text-gray-900 dark:text-white">{filtered.length}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage(safePage - 1)}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    className={`rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 ${focusRing}`}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <span className="px-2 tabular-nums text-gray-600 dark:text-gray-300">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage(safePage + 1)}
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    className={`rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 ${focusRing}`}
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {/* ---------------------------- Details drawer ---------------------------- */}
      {selectedAppointment && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-gray-950/60 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setSelectedId(null);
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950"
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-200 p-6 dark:border-gray-800">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={patientName(selectedAppointment)} className="h-12 w-12 text-base" />
                <div className="min-w-0">
                  <h2 id="drawer-title" className="truncate text-lg font-semibold text-gray-900 dark:text-white">
                    {patientName(selectedAppointment)}
                  </h2>
                  <div className="mt-1.5">
                    <StatusBadge status={selectedAppointment.status} />
                  </div>
                </div>
              </div>
              <button
                ref={closeRef}
                type="button"
                aria-label="Close details"
                disabled={busy}
                onClick={() => setSelectedId(null)}
                className={`rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800 ${focusRing}`}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-6 p-6">
              <Stepper status={selectedAppointment.status} />

              {isOverdue(selectedAppointment, now) && (
                <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 p-3.5 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <p>The scheduled time has passed and this appointment is still {selectedAppointment.status}.</p>
                </div>
              )}

              <section aria-labelledby="d-appt">
                <h3 id="d-appt" className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Appointment
                </h3>
                <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Scheduled" value={formatDate(selectedAppointment.appointmentDate)} />
                  <Field label="When" value={relativeDay(selectedAppointment.appointmentDate, now)} />
                  <Field label="Department" value={departmentName(selectedAppointment)} />
                  <Field label="Booked on" value={selectedAppointment.createdAt ? formatDate(selectedAppointment.createdAt) : ""} />
                  <div className="sm:col-span-2">
                    <Field label="Reason" value={selectedAppointment.reason} />
                  </div>
                </dl>
              </section>

              <section aria-labelledby="d-patient" className="border-t border-gray-200 pt-5 dark:border-gray-800">
                <h3 id="d-patient" className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Patient
                </h3>
                <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Name" value={patientName(selectedAppointment)} />
                  <Field label="Email" value={selectedAppointment?.patient?.user?.email} />
                </dl>
              </section>

              <section aria-labelledby="d-doctor" className="border-t border-gray-200 pt-5 dark:border-gray-800">
                <h3 id="d-doctor" className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Doctor
                </h3>
                <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Name" value={doctorName(selectedAppointment)} />
                  <Field label="Specialisation" value={selectedAppointment?.doctor?.specialization} />
                  <div className="sm:col-span-2">
                    <Field label="Email" value={selectedAppointment?.doctor?.user?.email} />
                  </div>
                </dl>
              </section>

              <p className="break-all text-xs text-gray-400 dark:text-gray-500">
                ID: {selectedAppointment._id}
              </p>
            </div>

            <div className="border-t border-gray-200 p-6 dark:border-gray-800">
              {(TRANSITIONS[selectedAppointment.status] || []).length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  This appointment is finished, so its status can no longer be changed.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {TRANSITIONS[selectedAppointment.status].map((status) => {
                    const { label, icon: Icon } = ACTIONS[status];
                    return (
                      <button
                        key={status}
                        type="button"
                        disabled={busy}
                        onClick={() => requestAction([selectedAppointment], status)}
                        className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
                          status === "cancelled" ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"
                        } ${focusRing}`}
                      >
                        {busy ? (
                          <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                        ) : (
                          <Icon size={16} aria-hidden="true" />
                        )}
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* --------------------------- Confirm dialog --------------------------- */}
      {confirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setConfirm(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-desc"
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-950"
          >
            <div className="flex items-start gap-3">
              <div
                className={`rounded-xl p-2.5 ${
                  confirm.status === "cancelled"
                    ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                    : "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                }`}
              >
                {confirm.status === "cancelled" ? (
                  <AlertTriangle size={20} aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={20} aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <h2 id="confirm-title" className="text-lg font-semibold text-gray-900 dark:text-white">
                  {ACTIONS[confirm.status].label} {confirm.targets.length} appointment
                  {confirm.targets.length === 1 ? "" : "s"}?
                </h2>
                <p id="confirm-desc" className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {confirm.status === "cancelled"
                    ? "Cancelled appointments cannot be changed afterwards."
                    : `Each appointment will be marked as ${STATUS[confirm.status].label.toLowerCase()}.`}
                </p>

                <ul className="mt-3 space-y-1 text-sm text-gray-700 dark:text-gray-300">
                  {confirm.targets.slice(0, 5).map((a) => (
                    <li key={a._id} className="truncate">
                      {patientName(a)} <span className="text-gray-400">with</span> {doctorName(a)}
                    </li>
                  ))}
                  {confirm.targets.length > 5 && (
                    <li className="text-gray-500 dark:text-gray-400">
                      and {confirm.targets.length - 5} more
                    </li>
                  )}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirm(null)}
                className={`rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 ${focusRing}`}
              >
                {confirm.status === "cancelled" ? "Keep appointments" : "Go back"}
              </button>
              <button
                type="button"
                disabled={busy}
                autoFocus
                onClick={() => applyStatus(confirm.targets, confirm.status)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
                  confirm.status === "cancelled" ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"
                } ${focusRing}`}
              >
                {busy && <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                {ACTIONS[confirm.status].label}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------- Toast -------------------------------- */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-[70] flex max-w-sm items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.type === "error" ? "bg-red-600" : "bg-gray-900 dark:bg-gray-700"
          }`}
        >
          {toast.type === "error" ? (
            <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <p className="flex-1">{toast.text}</p>
          <button type="button" aria-label="Dismiss message" onClick={() => setToast(null)}>
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default AdminAppointments;