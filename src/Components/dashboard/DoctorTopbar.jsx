import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../../api/api";
import { useAuth } from "../../context/AuthContext";
/* ------------------------------ configuration ------------------------------ */
// const [doctorImage, setDoctorImage] = useState("");

const ROUTES = {
  notifications: "/doctor-notifications",
  profile: "/doctor-profile",
  settings: "/doctor-profile",
  login: "/login",
};

// Page title shown in the topbar (matched by pathname prefix)
const PAGE_TITLES = {
  "/doctor-dashboard": "Overview",
  "/doctor-appointments": "Appointments",
  "/doctor-patients": "Patients",
  "/doctor-notifications": "Notifications",
  "/doctor-profile": "Profile",
  "/doctor-reports": "Reports",
  "/doctor-settings": "Settings",
};

const UNREAD_ENDPOINT = "/notifications/unread-count";
const POLL_INTERVAL_MS = 60_000;

// Optional: set to your endpoint (e.g. "/doctors/me/status") to save availability
// on the server. When null, the choice is remembered in this browser only.
const STATUS_ENDPOINT = "/doctors/me/availability";

const AVAILABILITY = [
  { key: "available", label: "Available", hint: "Accepting appointments", dot: "bg-emerald-500" },
  // { key: "consulting", label: "In consultation", hint: "With a patient", dot: "bg-sky-500" },
  // { key: "break", label: "On break", hint: "Back shortly", dot: "bg-amber-500" },
  { key: "away", label: "Unavailable", hint: "Not taking patients", dot: "bg-slate-400" },
];

/* --------------------------------- helpers --------------------------------- */

const fmtTime = (d) =>
  new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(d));

function useClickOutside(ref, handler, active) {
  useEffect(() => {
    if (!active) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) handler();
    };
    const onKey = (e) => e.key === "Escape" && handler();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, handler, active]);
}


const menuItem =
  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 focus:outline-none focus-visible:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:bg-slate-800";

const iconButton =
  "relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 dark:text-slate-300 dark:hover:bg-slate-800";

/* -------------------------------- component -------------------------------- */

/**
 * Props
 *  - setSidebarOpen  (required) opens the mobile sidebar
 *  - todayCount      (optional) number of appointments today
 *  - nextAppointment (optional) date/ISO string of the next appointment
 */
function DoctorTopbar({ setSidebarOpen, todayCount, nextAppointment }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
const [doctorImage, setDoctorImage] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const [now, setNow] = useState(new Date());
  const [menuOpen, setMenuOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [status, setStatus] = useState(() => {
    try {
      return localStorage.getItem("doctor-status") || "available";
    } catch {
      return "available";
    }
  });
  useEffect(() => {
  let cancelled = false;

  const loadAvailability = async () => {
    try {
      const response = await apiRequest("/doctors/me");
      const doctor = response?.data?.doctor;

      if (!cancelled && doctor) {
  setDoctorImage(doctor.image || "");

  const nextStatus = doctor.available ? "available" : "away";
  setStatus(nextStatus);

        try {
          localStorage.setItem("doctor-status", nextStatus);
        } catch {
          // Storage unavailable.
        }
      }
    } catch (error) {
      console.error("Failed to load doctor availability:", error);
    }
  };

  loadAvailability();

  return () => {
    cancelled = true;
  };
}, []);
  const [isDark, setIsDark] = useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("dark"),
  );

  const menuRef = useRef(null);
  const statusRef = useRef(null);

  useClickOutside(menuRef, () => setMenuOpen(false), menuOpen);
  useClickOutside(statusRef, () => setStatusOpen(false), statusOpen);

  /* Unread notifications: poll, pause while the tab is hidden, keep last value on errors */
  useEffect(() => {
    let active = true;

    const fetchUnread = async () => {
      if (document.hidden) return;
      try {
        const response = await apiRequest(UNREAD_ENDPOINT);
        const count = response.data?.count ?? response.count ?? 0;
        if (active) setUnreadCount(Number(count) || 0);
      } catch (error) {
        console.error("Failed to fetch notification count:", error);
      }
    };

    fetchUnread();
    const id = setInterval(fetchUnread, POLL_INTERVAL_MS);
    document.addEventListener("visibilitychange", fetchUnread);
    return () => {
      active = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", fetchUnread);
    };
  }, []);

  /* Clock */
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  /* Derived */
  const doctorName = user?.name || "Doctor";
  const displayName = /^dr\.?\s/i.test(doctorName) ? doctorName : `Dr. ${doctorName}`;

  const initials = useMemo(
    () =>
      doctorName
        .replace(/^dr\.?\s+/i, "")
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "DR",
    [doctorName],
  );

  const pageTitle =
    Object.entries(PAGE_TITLES).find(([path]) => pathname.startsWith(path))?.[1] || "Dashboard";

  const dateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(now);
  const timeLabel = fmtTime(now);

  const currentStatus = AVAILABILITY.find((s) => s.key === status) || AVAILABILITY[0];
  const subtitle = user?.specialization || "Doctor Portal";

  /* Handlers */
  const toggleTheme = () => {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* storage unavailable */
    }
    setIsDark(next);
  };


const changeStatus = async (key) => {
  const previous = status;
  const isAvailable = key === "available";

  setStatus(key);
  setStatusOpen(false);

  try {
    await apiRequest(STATUS_ENDPOINT, {
      method: "PATCH",
      body: JSON.stringify({ available: isAvailable }),
    });

    try {
      localStorage.setItem("doctor-status", key);
    } catch {
      // Storage may be unavailable.
    }
  } catch (error) {
    console.error("Failed to update doctor availability:", error);
    setStatus(previous);
  }
};

  const handleLogout = async () => {
    setMenuOpen(false);
    try {
      if (typeof logout === "function") await logout();
    } finally {
      navigate(ROUTES.login);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="h-0.5 bg-linear-to-r from-teal-500 via-sky-500 to-indigo-500" />

      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        {/* ---------- Left: menu + page context ---------- */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
            className={`${iconButton} lg:hidden`}
          >
            <Menu size={22} />
          </button>

          <div className="min-w-0">
            <p className="hidden text-[11px] font-semibold uppercase tracking-wider text-slate-400 sm:block">
              Doctor Portal
            </p>
            <h1 className="truncate text-lg font-semibold leading-tight text-slate-900 dark:text-white">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* ---------- Right ---------- */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Today at a glance (only when the page provides data) */}
          {(todayCount !== undefined || nextAppointment) && (
            <div className="hidden items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-800 xl:flex">
              {todayCount !== undefined && (
                <span className="text-slate-600 dark:text-slate-300">
                  Today{" "}
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                    {todayCount}
                  </span>
                </span>
              )}
              {todayCount !== undefined && nextAppointment && (
                <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
              )}
              {nextAppointment && (
                <span className="text-slate-600 dark:text-slate-300">
                  Next{" "}
                  <span className="font-semibold tabular-nums text-teal-600 dark:text-teal-400">
                    {fmtTime(nextAppointment)}
                  </span>
                </span>
              )}
            </div>
          )}

          {/* Date & time */}
          <div className="hidden items-center gap-3 rounded-xl bg-slate-50 px-3.5 py-2 text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-300 lg:flex">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={16} className="text-teal-600 dark:text-teal-400" />
              {dateLabel}
            </span>
            <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <span className="flex items-center gap-1.5 tabular-nums">
              <Clock size={16} className="text-sky-600 dark:text-sky-400" />
              {timeLabel}
            </span>
          </div>

          {/* Availability */}
          <div ref={statusRef} className="relative">
            <button
              type="button"
              onClick={() => setStatusOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={statusOpen}
              aria-label={`Availability: ${currentStatus.label}`}
              className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${currentStatus.dot}`} />
              <span className="hidden md:inline">{currentStatus.label}</span>
              <ChevronDown
                size={14}
                className={`hidden text-slate-400 transition-transform md:block ${statusOpen ? "rotate-180" : ""}`}
              />
            </button>

            {statusOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Set availability
                </p>
                {AVAILABILITY.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    role="menuitemradio"
                    aria-checked={s.key === status}
                    onClick={() => changeStatus(s.key)}
                    className={menuItem}
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${s.dot}`} />
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block font-medium">{s.label}</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">{s.hint}</span>
                    </span>
                    {s.key === status && <Check size={16} className="text-teal-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Theme */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className={iconButton}
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {/* Notifications */}
          <button
            type="button"
            onClick={() => navigate(ROUTES.notifications)}
            aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
            className={iconButton}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* Profile */}
          <div
            ref={menuRef}
            className="relative ml-1 border-l border-slate-200 pl-2 dark:border-slate-800 sm:pl-3"
          >
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="flex items-center gap-2.5 rounded-xl p-1.5 pr-2 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 dark:hover:bg-slate-800"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-teal-100 to-sky-100 font-semibold text-teal-700 dark:from-teal-900/40 dark:to-sky-900/40 dark:text-teal-300">
  {doctorImage ? (
    <img
      src={doctorImage}
      alt="Doctor profile"
      className="h-full w-full object-cover"
      onError={() => setDoctorImage("")}
    />
  ) : (
    initials
  )}
</span>

              <span className="hidden max-w-44 text-left md:block">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {displayName}
                </span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                  {subtitle}
                </span>
              </span>

              <ChevronDown
                size={16}
                className={`hidden text-slate-400 transition-transform md:block ${menuOpen ? "rotate-180" : ""}`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="px-3 py-2.5">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {displayName}
                  </p>
                  {user?.email && (
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                  )}
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <span className={`h-2 w-2 rounded-full ${currentStatus.dot}`} />
                    {currentStatus.label}
                  </p>
                </div>

                <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />

                {[
                  { label: "My profile", icon: User, to: ROUTES.profile },
                  { label: "Settings", icon: Settings, to: ROUTES.settings },
                ].map(({ label, icon: Icon, to }) => (
                  <button
                    key={label}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate(to);
                    }}
                    className={menuItem}
                  >
                    <Icon size={17} />
                    {label}
                  </button>
                ))}

                <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-600 transition hover:bg-rose-50 focus:outline-none focus-visible:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                >
                  <LogOut size={17} />
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default DoctorTopbar;