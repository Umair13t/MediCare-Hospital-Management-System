import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownUp,
  CalendarClock,
  CalendarDays,
  Download,
  Eye,
  FileText,
  LayoutGrid,
  List,
  Mail,
  Phone,
  RefreshCw,
  Search,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/api";
import DoctorSidebar from "../Components/dashboard/DoctorSidebar";
import DoctorTopbar from "../Components/dashboard/DoctorTopbar";

/* ------------------------------ configuration ------------------------------ */

const PAGE_SIZE = 12;
const DAY = 24 * 60 * 60 * 1000;
const NEW_PATIENT_DAYS = 30;
const INACTIVE_DAYS = 90;

const AVATAR_TONES = [
  "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
  "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
  "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
  "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
  "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400",
  "bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400",
];

const TABS = [
  { key: "all", label: "All patients" },
  { key: "upcoming", label: "Upcoming visit" },
  { key: "new", label: "New" },
  { key: "returning", label: "Returning" },
  { key: "inactive", label: "Inactive" },
];

/* --------------------------------- helpers --------------------------------- */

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
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "P";

const tone = (id) => AVATAR_TONES[[...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_TONES.length];

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const ago = (d) => {
  if (!d) return "No visits yet";
  const days = Math.floor((Date.now() - new Date(d).getTime()) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)}y ago`;
};

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "");

/** Groups appointments by patient and derives visit history, last / next visit, etc. */
function buildPatients(appointments) {
  const now = new Date();
  const map = new Map();

  appointments.forEach((a) => {
    const p = a.patient;
    if (!p?._id) return;
    if (!map.has(p._id)) {
      map.set(p._id, {
        id: p._id,
        name: p.user?.name || "Patient",
        age: getAge(p.dateOfBirth),
        gender: p.gender,
        phone: p.user?.phone || p.phone,
        email: p.user?.email || p.email,
        appts: [],
      });
    }
    if (a.appointmentDate) {
      map.get(p._id).appts.push({
        date: new Date(a.appointmentDate),
        status: (a.status || "pending").toLowerCase(),
        reason: a.reason,
      });
    }
  });

  return [...map.values()].map((p) => {
    const active = p.appts.filter((x) => x.status !== "cancelled");
    const past = active.filter((x) => x.date <= now).sort((x, y) => y.date - x.date);
    const upcoming = active
      .filter((x) => x.date > now && x.status !== "completed")
      .sort((x, y) => x.date - y.date);
    const firstSeen = active.length ? new Date(Math.min(...active.map((x) => x.date))) : null;

    // visits per month for the last 6 months (oldest → newest)
    const months = Array(6).fill(0);
    active.forEach((x) => {
      const diff = (now.getFullYear() - x.date.getFullYear()) * 12 + now.getMonth() - x.date.getMonth();
      if (diff >= 0 && diff < 6) months[5 - diff] += 1;
    });

    const lastVisit = past[0]?.date || null;
    const nextVisit = upcoming[0]?.date || null;

    return {
      ...p,
      visits: past.length,
      lastVisit,
      nextVisit,
      condition: past[0]?.reason || upcoming[0]?.reason || "General checkup",
      months,
      isNew: Boolean(firstSeen && now - firstSeen <= NEW_PATIENT_DAYS * DAY),
      isReturning: past.length >= 2,
      isInactive: Boolean(!nextVisit && (!lastVisit || now - lastVisit > INACTIVE_DAYS * DAY)),
    };
  });
}

const exportCsv = (rows) => {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = ["Name", "Age", "Gender", "Phone", "Email", "Visits", "Last visit", "Next visit", "Last reason"];
  const lines = rows.map((p) =>
    [p.name, p.age, p.gender, p.phone, p.email, p.visits, fmtDate(p.lastVisit), fmtDate(p.nextVisit), p.condition]
      .map(esc)
      .join(","),
  );
  const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `patients-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

/* ------------------------------- UI pieces ------------------------------- */

function VisitBars({ months }) {
  const max = Math.max(...months, 1);
  const now = new Date();
  return (
    <div className="flex h-8 items-end gap-1" role="img" aria-label="Visits in the last 6 months">
      {months.map((v, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
        return (
          <div
            key={i}
            title={`${d.toLocaleDateString("en-US", { month: "short" })}: ${v} visit${v === 1 ? "" : "s"}`}
            className={`w-2.5 rounded-sm ${v ? "bg-blue-600" : "bg-gray-200 dark:bg-gray-800"}`}
            style={{ height: `${v ? Math.max((v / max) * 100, 30) : 12}%` }}
          />
        );
      })}
    </div>
  );
}

function Badge({ patient }) {
  if (patient.isNew)
    return <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">New</span>;
  if (patient.isInactive)
    return <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">Inactive</span>;
  if (patient.isReturning)
    return <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">Returning</span>;
  return null;
}

function PatientCard({ patient: p }) {
  return (
    <article className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-gray-800 dark:bg-gray-950">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-semibold ${tone(p.id)}`}>
            {initials(p.name)}
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-semibold text-gray-900 dark:text-white">{p.name}</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {p.age !== null ? `${p.age} years` : "Age N/A"} • {cap(p.gender) || "Gender N/A"}
            </p>
          </div>
        </div>
        <Badge patient={p} />
      </div>

      <div className="mt-5 flex items-end justify-between gap-4 rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
        <div className="min-w-0">
          <p className="text-xs text-gray-500 dark:text-gray-400">Last reason for visit</p>
          <p className="mt-1 truncate text-sm font-semibold text-gray-900 dark:text-white">{p.condition}</p>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            <span className="font-semibold tabular-nums text-gray-900 dark:text-white">{p.visits}</span>{" "}
            {p.visits === 1 ? "visit" : "visits"}
          </p>
        </div>
        <VisitBars months={p.months} />
      </div>

      <dl className="mt-5 space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
            <CalendarDays size={15} className="text-gray-400" />
            Last visit
          </dt>
          <dd className="font-medium text-gray-900 dark:text-white" title={fmtDate(p.lastVisit)}>
            {ago(p.lastVisit)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
            <CalendarClock size={15} className="text-gray-400" />
            Next visit
          </dt>
          <dd className={`font-medium ${p.nextVisit ? "text-blue-600 dark:text-blue-400" : "text-gray-400"}`}>
            {p.nextVisit ? fmtDate(p.nextVisit) : "Not scheduled"}
          </dd>
        </div>
      </dl>

      <div className="mt-4 space-y-2 border-t border-gray-200 pt-4 text-sm dark:border-gray-800">
        <a
          href={p.phone ? `tel:${p.phone}` : undefined}
          className="flex items-center gap-3 text-gray-600 hover:text-blue-600 dark:text-gray-300"
        >
          <Phone size={15} className="shrink-0 text-gray-400" />
          <span className="truncate">{p.phone || "Phone not available"}</span>
        </a>
        <a
          href={p.email ? `mailto:${p.email}` : undefined}
          className="flex items-center gap-3 text-gray-600 hover:text-blue-600 dark:text-gray-300"
        >
          <Mail size={15} className="shrink-0 text-gray-400" />
          <span className="truncate">{p.email || "Email not available"}</span>
        </a>
      </div>

      <div className="mt-5 flex gap-2">
        <Link
          to={`/doctor-patients/${p.id}`}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-700 transition hover:border-blue-500 hover:text-blue-600 dark:border-gray-700 dark:text-gray-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
        >
          <Eye size={16} />
          View patient
        </Link>
        <Link
          to={`/prescriptions/${p.id}`}
          aria-label={`Write prescription for ${p.name}`}
          title="Write prescription"
          className="rounded-xl bg-green-600 px-3.5 py-2.5 text-white transition hover:bg-green-700"
        >
          <FileText size={17} />
        </Link>
      </div>
    </article>
  );
}

function PatientRow({ patient: p }) {
  return (
    <li className="flex flex-col gap-3 px-6 py-4 transition hover:bg-gray-50 dark:hover:bg-gray-900/60 lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${tone(p.id)}`}>
          {initials(p.name)}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate font-semibold text-gray-900 dark:text-white">{p.name}</p>
            <Badge patient={p} />
          </div>
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">
            {p.age !== null ? `${p.age} yrs` : "Age N/A"} • {cap(p.gender) || "Gender N/A"} • {p.condition}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 text-sm lg:w-96">
        <div>
          <p className="text-xs text-gray-400">Visits</p>
          <p className="font-semibold tabular-nums text-gray-900 dark:text-white">{p.visits}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Last visit</p>
          <p className="font-medium text-gray-900 dark:text-white">{ago(p.lastVisit)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Next visit</p>
          <p className={`font-medium ${p.nextVisit ? "text-blue-600 dark:text-blue-400" : "text-gray-400"}`}>
            {p.nextVisit ? fmtDate(p.nextVisit) : "—"}
          </p>
        </div>
      </div>

      <div className="flex gap-2 lg:justify-end">
        <Link
          to={`/doctor-patients/${p.id}`}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:border-blue-500 hover:text-blue-600 dark:border-gray-700 dark:text-gray-300"
        >
          <Eye size={15} />
          View
        </Link>
        <Link
          to={`/prescription/${p.id}`}
          className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700"
        >
          <FileText size={15} />
          Prescribe
        </Link>
      </div>
    </li>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-gray-200 dark:bg-gray-800" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/2 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-3 w-1/3 rounded bg-gray-100 dark:bg-gray-900" />
            </div>
          </div>
          <div className="mt-5 h-20 rounded-xl bg-gray-100 dark:bg-gray-900" />
          <div className="mt-5 space-y-2.5">
            <div className="h-3 rounded bg-gray-100 dark:bg-gray-900" />
            <div className="h-3 w-3/4 rounded bg-gray-100 dark:bg-gray-900" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- page --------------------------------- */

function DoctorPatients() {
  const [searchParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [tab, setTab] = useState("all");
  const [sort, setSort] = useState("recent");
  const [view, setView] = useState("grid");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const fetchPatients = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/appointments/doctor");
      setAppointments(res.data?.appointments || res.appointments || []);
    } catch (err) {
      console.error("Failed to fetch doctor patients:", err);
      setError(err.message || "We couldn't load your patients.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  useEffect(() => setLimit(PAGE_SIZE), [search, tab, sort]);

  const patients = useMemo(() => buildPatients(appointments), [appointments]);

  const stats = useMemo(() => {
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    return {
      total: patients.length,
      seenThisMonth: patients.filter((p) => p.lastVisit && p.lastVisit >= monthStart).length,
      upcoming: patients.filter((p) => p.nextVisit).length,
      fresh: patients.filter((p) => p.isNew).length,
    };
  }, [patients]);

  const searched = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) =>
      `${p.name} ${p.email || ""} ${p.phone || ""} ${p.condition}`.toLowerCase().includes(q),
    );
  }, [patients, search]);

  const counts = useMemo(
    () => ({
      all: searched.length,
      upcoming: searched.filter((p) => p.nextVisit).length,
      new: searched.filter((p) => p.isNew).length,
      returning: searched.filter((p) => p.isReturning).length,
      inactive: searched.filter((p) => p.isInactive).length,
    }),
    [searched],
  );

  const filtered = useMemo(() => {
    const keep = {
      all: () => true,
      upcoming: (p) => p.nextVisit,
      new: (p) => p.isNew,
      returning: (p) => p.isReturning,
      inactive: (p) => p.isInactive,
    }[tab];

    return searched.filter(keep).sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "visits") return b.visits - a.visits;
      return (b.lastVisit?.getTime() || 0) - (a.lastVisit?.getTime() || 0);
    });
  }, [searched, tab, sort]);

  const shown = filtered.slice(0, limit);
  const SORTS = { recent: "Recent visit", name: "Name A–Z", visits: "Most visits" };
  const nextSort = () => {
    const keys = Object.keys(SORTS);
    setSort(keys[(keys.indexOf(sort) + 1) % keys.length]);
  };

  const summary = [
    { label: "Total patients", value: stats.total, icon: Users, tone: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" },
    { label: "Seen this month", value: stats.seenThisMonth, icon: UserCheck, tone: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" },
    { label: "Upcoming visits", value: stats.upcoming, icon: CalendarClock, tone: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" },
    { label: `New (${NEW_PATIENT_DAYS}d)`, value: stats.fresh, icon: UserPlus, tone: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" },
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
              <p className="text-sm font-semibold tracking-wide text-blue-600">PATIENT DIRECTORY</p>
              <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">My Patients</h1>
              <p className="mt-2 text-gray-500 dark:text-gray-400">
                Everyone you've treated, with visit history at a glance.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={fetchPatients}
                disabled={loading}
                aria-label="Refresh patients"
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

          {/* Summary */}
          <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {summary.map(({ label, value, icon: Icon, tone: t }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950"
              >
                <div className={`rounded-xl p-2.5 ${t}`}>
                  <Icon size={19} />
                </div>
                <div>
                  <p className="text-2xl font-bold tabular-nums text-gray-900 dark:text-white">{loading ? "–" : value}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Controls */}
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 lg:flex-row lg:items-center">
            <label className="relative flex-1">
              <span className="sr-only">Search patients</span>
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, phone, email or condition"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:bg-gray-950"
              />
            </label>

            <button
              type="button"
              onClick={nextSort}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
            >
              <ArrowDownUp size={16} />
              {SORTS[sort]}
            </button>

            <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-gray-900" role="group" aria-label="Layout">
              {[
                { key: "grid", icon: LayoutGrid, label: "Grid view" },
                { key: "list", icon: List, label: "List view" },
              ].map(({ key, icon: Icon, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-label={label}
                  aria-pressed={view === key}
                  onClick={() => setView(key)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    view === key
                      ? "bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white"
                      : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                  }`}
                >
                  <Icon size={17} />
                </button>
              ))}
            </div>
          </div>

          {/* Segments */}
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Patient segments">
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                  tab === t.key
                    ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300"
                }`}
              >
                {t.label}
                <span
                  className={`rounded-full px-1.5 text-xs tabular-nums ${
                    tab === t.key ? "bg-white/20" : "bg-gray-100 text-gray-500 dark:bg-gray-800"
                  }`}
                >
                  {counts[t.key]}
                </span>
              </button>
            ))}
          </div>

          {/* Content */}
          {loading ? (
            <SkeletonGrid />
          ) : error ? (
            <div className="rounded-2xl border border-gray-200 bg-white px-6 py-20 text-center shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-500 dark:bg-red-900/20">
                <XCircle size={24} />
              </div>
              <h2 className="mt-4 font-semibold text-gray-900 dark:text-white">Unable to load patients</h2>
              <p className="mt-1 text-sm text-gray-500">{error}</p>
              <button
                type="button"
                onClick={fetchPatients}
                className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Try again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white px-6 py-20 text-center shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <Users size={40} className="mx-auto text-gray-400" />
              <h2 className="mt-4 font-semibold text-gray-900 dark:text-white">
                {patients.length === 0 ? "No patients yet" : "No patients found"}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {patients.length === 0
                  ? "Patients from your appointments will appear here."
                  : "Try a different search or segment."}
              </p>
            </div>
          ) : view === "grid" ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((p) => (
                <PatientCard key={p.id} patient={p} />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-950">
              {shown.map((p) => (
                <PatientRow key={p.id} patient={p} />
              ))}
            </ul>
          )}

          {!loading && !error && filtered.length > limit && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setLimit((l) => l + PAGE_SIZE)}
                className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:border-blue-500 hover:text-blue-600 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300"
              >
                Show more ({filtered.length - limit} remaining)
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default DoctorPatients;