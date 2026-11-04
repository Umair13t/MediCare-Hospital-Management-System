import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CalendarCheck2,
  CalendarDays,
  CalendarPlus,
  Clock3,
  FileText,
  Mail,
  Phone,
  Pill,
  RefreshCw,
  Settings,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../api/api";
import PatientTopbar from "../Components/dashboard/PatientTopbar";
import PatientSidebar from "../Components/dashboard/PatientSidebar";

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const ROUTES = {
  book: "/appointments",
  appointments: "/patient/appointments",
  prescriptions: "/patient/prescriptions",
  records: "/patient/records",
  notifications: "/patient/notifications",
  profile: "/patient/profile",
  settings: "/patient/settings",
};

const LIST_LIMIT = 5;

const shortDate = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short" });
const fullDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit" });

const STATUS_STYLES = {
  confirmed:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-400/20",
  pending:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-400/20",
  completed:
    "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-400/20",
  cancelled:
    "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-400/20",
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const getInitials = (name = "") =>
  name
    .replace(/^dr\.?\s+/i, "")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "DR";

/** "Today", "Tomorrow", "In 5 days" */
function relativeDay(date) {
  const start = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(date) - start(new Date())) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

/**
 * Line shown under the doctor's name.
 * Prefers the doctor's specialization, falls back to the department name,
 * and shows nothing when the backend sends neither (no fake placeholder text).
 */
function getDoctorSubtitle(appointment) {
  return (
    appointment.doctor?.specialization ||
    appointment.doctor?.speciality ||
    appointment.department?.name ||
    ""
  );
}

const getDoctorName = (appointment) =>
  appointment.doctor?.user?.name || appointment.doctor?.name || "Doctor";

/** Reads a settled Promise.allSettled result safely. */
const unwrap = (result) => (result.status === "fulfilled" ? result.value : null);

/* -------------------------------------------------------------------------- */
/* Small components                                                           */
/* -------------------------------------------------------------------------- */

const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800 ${className}`} />
);

const StatusBadge = memo(function StatusBadge({ status }) {
  const key = status?.toLowerCase();
  const style = STATUS_STYLES[key] || STATUS_STYLES.pending;
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${style}`}
    >
      {status || "pending"}
    </span>
  );
});

const StatCard = memo(function StatCard({ icon: Icon, label, value, hint, to, loading }) {
  return (
    <Link
      to={to}
      className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-blue-600/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-800 dark:bg-slate-950"
    >
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <Icon size={20} aria-hidden="true" />
        </span>
        <ArrowRight
          size={17}
          aria-hidden="true"
          className="text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-blue-600 dark:text-slate-600"
        />
      </div>

      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{label}</p>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-14" />
      ) : (
        <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {value}
        </p>
      )}
      <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{hint}</p>
    </Link>
  );
});

const NextAppointment = memo(function NextAppointment({ appointment, loading }) {
  if (loading) return <Skeleton className="h-44 w-full rounded-2xl" />;

  if (!appointment) {
    return (
      <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-dashed border-slate-300 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-950">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <CalendarCheck2 size={24} aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">No upcoming appointment</p>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Book a visit with one of our doctors whenever you need care.
            </p>
          </div>
        </div>
        <Link
          to={ROUTES.book}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          <CalendarPlus size={16} aria-hidden="true" /> Book appointment
        </Link>
      </div>
    );
  }

  const date = new Date(appointment.appointmentDate);
  const doctorName = getDoctorName(appointment);
  const subtitle = getDoctorSubtitle(appointment);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-blue-600 p-6 text-white shadow-sm sm:p-7">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 right-24 h-52 w-52 rounded-full bg-white/5" aria-hidden="true" />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-medium text-blue-100">
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-white">
              {relativeDay(date)}
            </span>
            Your next appointment
          </p>

          <div className="mt-4 flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-lg font-semibold text-blue-600">
              {getInitials(doctorName)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xl font-semibold">{doctorName}</p>
              {subtitle && <p className="truncate text-sm text-blue-100">{subtitle}</p>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg bg-white/15 px-3.5 py-2.5 text-sm">
            <CalendarDays size={17} aria-hidden="true" />
            {fullDate.format(date)}
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-white/15 px-3.5 py-2.5 text-sm">
            <Clock3 size={17} aria-hidden="true" />
            {timeFormat.format(date)}
          </div>
          <Link
            to={ROUTES.appointments}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-600"
          >
            View details <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
});

const AppointmentRow = memo(function AppointmentRow({ appointment }) {
  const date = new Date(appointment.appointmentDate);
  const doctorName = getDoctorName(appointment);
  const subtitle = getDoctorSubtitle(appointment);

  return (
    <li className="flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-slate-900/60">
      <div className="flex min-w-0 items-center gap-4">
        {/* Date tile */}
        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <span className="text-[10px] font-semibold uppercase leading-none">
            {date.toLocaleDateString("en-GB", { month: "short" })}
          </span>
          <span className="mt-0.5 text-lg font-semibold leading-none">{date.getDate()}</span>
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{doctorName}</p>
          {subtitle && (
            <p className="truncate text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
            <Clock3 size={13} aria-hidden="true" />
            {timeFormat.format(date)}
          </p>
        </div>
      </div>

      <StatusBadge status={appointment.status} />
    </li>
  );
});

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

function PatientDashboard() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [appointmentsFailed, setAppointmentsFailed] = useState(false);
  const [tab, setTab] = useState("upcoming");

  const [appointments, setAppointments] = useState([]);
  const [prescriptionCount, setPrescriptionCount] = useState(0);
  const [recordCount, setRecordCount] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [patientProfile, setPatientProfile] = useState(null);

  /* ---------- Data (all requests in parallel; one failure doesn't break the page) ---------- */
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setAppointmentsFailed(false);

    const results = await Promise.allSettled([
      apiRequest("/appointments/my"),
      apiRequest("/prescriptions/my"),
      apiRequest("/medical-records/my"),
      apiRequest("/notifications/unread-count"),
      apiRequest("/patients/me"),
    ]);

    const [appointmentsRes, prescriptionsRes, recordsRes, notificationsRes, patientRes] =
      results.map(unwrap);

    results.forEach((r) => {
      if (r.status === "rejected") console.error("Dashboard request failed:", r.reason);
    });

    if (appointmentsRes) {
      setAppointments(appointmentsRes.data?.appointments || appointmentsRes.appointments || []);
    } else {
      setAppointmentsFailed(true);
    }

    setPrescriptionCount(
      prescriptionsRes?.data?.prescriptions?.length ?? prescriptionsRes?.count ?? 0
    );
    setRecordCount(recordsRes?.data?.records?.length ?? recordsRes?.count ?? 0);
    setUnreadNotifications(
      Number(
        notificationsRes?.data?.unreadCount ??
          notificationsRes?.unreadCount ??
          notificationsRes?.data?.count ??
          notificationsRes?.count ??
          0
      ) || 0
    );
    setPatientProfile(patientRes?.data?.patient || patientRes?.patient || null);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  /* ---------- Derived lists ---------- */
  const { upcoming, past } = useMemo(() => {
    const now = new Date();
    const isUpcoming = (a) =>
      a.status !== "cancelled" &&
      a.status !== "completed" &&
      new Date(a.appointmentDate) >= now;

    const sorted = [...appointments].sort(
      (a, b) => new Date(a.appointmentDate) - new Date(b.appointmentDate)
    );

    return {
      upcoming: sorted.filter(isUpcoming),
      past: sorted.filter((a) => !isUpcoming(a)).reverse(),
    };
  }, [appointments]);

  const visibleList = (tab === "upcoming" ? upcoming : past).slice(0, LIST_LIMIT);

  const displayName = patientProfile?.user?.name || user?.name || "Patient";
  const email = patientProfile?.user?.email || user?.email;
  const phone = patientProfile?.phone;

  const TABS = [
    { id: "upcoming", label: "Upcoming", count: upcoming.length },
    { id: "past", label: "Past", count: past.length },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <PatientSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <main className="lg:ml-64">
        <PatientTopbar setSidebarOpen={setSidebarOpen} />

        <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          {/* Header */}
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                {getGreeting()}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Welcome back, {displayName}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Here is an overview of your appointments and health information.
              </p>
            </div>

            
          </header>

          {/* Next appointment */}
          <NextAppointment appointment={upcoming[0]} loading={loading} />

          {/* Stats */}
          <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={CalendarDays}
              label="Upcoming appointments"
              value={upcoming.length}
              hint={upcoming.length === 1 ? "1 visit scheduled" : "Visits scheduled"}
              to={ROUTES.appointments}
              loading={loading}
            />
            <StatCard
              icon={Pill}
              label="Prescriptions"
              value={prescriptionCount}
              hint="Available prescriptions"
              to={ROUTES.prescriptions}
              loading={loading}
            />
            <StatCard
              icon={FileText}
              label="Medical records"
              value={recordCount}
              hint="Available records"
              to={ROUTES.records}
              loading={loading}
            />
            <StatCard
              icon={Bell}
              label="Notifications"
              value={unreadNotifications}
              hint={unreadNotifications > 0 ? "Unread messages" : "You're all caught up"}
              to={ROUTES.notifications}
              loading={loading}
            />
          </section>

          {/* Main grid */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Appointments list */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Appointments
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                    Your scheduled and previous doctor visits
                  </p>
                </div>

                <div role="tablist" aria-label="Appointment filter" className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
                  {TABS.map(({ id, label, count }) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={tab === id}
                      onClick={() => setTab(id)}
                      className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        tab === id
                          ? "bg-white text-blue-600 shadow-sm dark:bg-slate-800 dark:text-blue-400"
                          : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                      }`}
                    >
                      {label}
                      <span className="ml-1.5 text-xs opacity-70">{count}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Body */}
              {loading ? (
                <div className="space-y-4 p-6">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-12 w-12" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-3 w-1/4" />
                      </div>
                      <Skeleton className="h-6 w-20 rounded-full" />
                    </div>
                  ))}
                </div>
              ) : appointmentsFailed ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400">
                    <AlertCircle size={24} aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-medium text-slate-900 dark:text-white">
                    We couldn&apos;t load your appointments
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Please check your connection and try again.
                  </p>
                  <button
                    type="button"
                    onClick={loadDashboard}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
                  >
                    <RefreshCw size={15} aria-hidden="true" /> Try again
                  </button>
                </div>
              ) : visibleList.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-900 dark:text-slate-500">
                    <CalendarDays size={24} aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-medium text-slate-900 dark:text-white">
                    {tab === "upcoming" ? "No upcoming appointments" : "No past appointments"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {tab === "upcoming"
                      ? "When you book a visit, it will appear here."
                      : "Completed and cancelled visits will appear here."}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleList.map((appointment) => (
                    <AppointmentRow key={appointment._id} appointment={appointment} />
                  ))}
                </ul>
              )}

              {!loading && !appointmentsFailed && appointments.length > 0 && (
                <div className="border-t border-slate-100 bg-slate-50 px-6 py-3.5 text-right dark:border-slate-800 dark:bg-slate-900/50">
                  <Link
                    to={ROUTES.appointments}
                    className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400"
                  >
                    View all appointments <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>

            {/* Right column */}
            <div className="space-y-6">
              {/* Profile */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-600 text-lg font-semibold text-white">
                    {getInitials(displayName).slice(0, 2)}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold text-slate-900 dark:text-white">
                      {displayName}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Patient</p>
                  </div>
                </div>

                <dl className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <Mail size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
                    <dt className="sr-only">Email</dt>
                    <dd className="truncate text-slate-700 dark:text-slate-300">
                      {email || "Not available"}
                    </dd>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
                    <dt className="sr-only">Phone</dt>
                    <dd className="text-slate-700 dark:text-slate-300">
                      {phone || "Not available"}
                    </dd>
                  </div>
                </dl>

                <Link
                  to={ROUTES.profile}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-blue-600 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-700 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:bg-blue-500/10"
                >
                  <UserRound size={16} aria-hidden="true" /> View profile
                </Link>
              </section>

              {/* Quick actions */}
              <section className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-950">
                <h2 className="px-4 pb-1 pt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  Quick actions
                </h2>
                <ul>
                  {[
                    { label: "Book an appointment", icon: CalendarPlus, to: ROUTES.book },
                    { label: "View prescriptions", icon: Pill, to: ROUTES.prescriptions },
                    { label: "Medical records", icon: Stethoscope, to: ROUTES.records },
                    { label: "Account settings", icon: Settings, to: ROUTES.settings },
                  ].map(({ label, icon: Icon, to }) => (
                    <li key={label}>
                      <Link
                        to={to}
                        className="group flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
                      >
                        <Icon size={17} className="text-blue-600 dark:text-blue-400" aria-hidden="true" />
                        <span className="flex-1">{label}</span>
                        <ArrowRight
                          size={15}
                          aria-hidden="true"
                          className="text-slate-300 transition-transform group-hover:translate-x-0.5 dark:text-slate-600"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default PatientDashboard;