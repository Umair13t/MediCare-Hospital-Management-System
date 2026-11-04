import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Bell,
  CalendarDays,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  HeartPulse,
  Phone,
  Settings,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../../api/api";
import { useAuth } from "../../context/AuthContext";

/* -------------------------------------------------------------------------- */
/* Configuration – adjust to match your app                                   */
/* -------------------------------------------------------------------------- */

const ROUTES = {
  dashboard: "/patient-dashboard",
  notifications: "/patient/notifications",
  profile: "/patient/profile",
  settings: "/patient/settings",
  login: "/login",
};

// Hospital identity – edit these to match your hospital
const HOSPITAL = {
  name: "City General Hospital",
  tagline: "Accredited Care",
  emergencyPhone: "+92 42 0000 0000",
  emergencyOpen24x7: true,
  outpatientHours: { open: 8, close: 20 }, // 24h clock
};

const UNREAD_ENDPOINT = "/notifications/unread-count";
const POLL_INTERVAL_MS = 60_000;

// Maps a URL path to the page title shown in the topbar
const PAGE_TITLES = {
  "/patient-dashboard": "Dashboard",
  "/appointments": "Appointments",
  "/patient/appointments": "Appointments",
  "/patient/doctors": "Find a Doctor",
  "/patient/records": "Medical Records",
  "/patient/notifications": "Notifications",
  "/patient/profile": "My Profile",
  "/patient/settings": "Settings",
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

const ICON_BUTTON =
  "relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white";

/* -------------------------------------------------------------------------- */
/* Hooks                                                                      */
/* -------------------------------------------------------------------------- */

/** Polls the unread count; pauses while the tab is hidden. */
function useUnreadCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    let timer = null;

    const load = async () => {
      try {
        const res = await apiRequest(UNREAD_ENDPOINT);
        const value = Number(res?.data?.count ?? res?.count ?? 0);
        if (active) setCount(Number.isFinite(value) ? value : 0);
      } catch (error) {
        console.error("Failed to fetch notification count:", error);
      }
    };

    const start = () => {
      load();
      timer = setInterval(load, POLL_INTERVAL_MS);
    };

    const stop = () => {
      clearInterval(timer);
      timer = null;
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (!timer) start();
    };

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return count;
}

/** Calls `handler` when a click lands outside `ref` or Escape is pressed. */
function useDismiss(ref, handler, enabled) {
  useEffect(() => {
    if (!enabled) return undefined;

    const onPointer = (e) => {
      if (ref.current && !ref.current.contains(e.target)) handler();
    };
    const onKey = (e) => {
      if (e.key === "Escape") handler();
    };

    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, handler, enabled]);
}

/* -------------------------------------------------------------------------- */
/* Isolated components (so the clock tick never re-renders the whole bar)     */
/* -------------------------------------------------------------------------- */

const DateTime = memo(function DateTime() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="hidden items-center gap-2 whitespace-nowrap text-sm text-slate-600 2xl:flex dark:text-slate-300">
      <CalendarDays size={16} className="text-blue-600" aria-hidden="true" />
      <span>{dateFormatter.format(now)}</span>
      <span className="text-slate-300 dark:text-slate-700">|</span>
      <span className="tabular-nums">{timeFormatter.format(now)}</span>
    </div>
  );
});

const NotificationButton = memo(function NotificationButton({ count, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count > 0 ? `${count} unread notifications` : "Notifications"}
      className={ICON_BUTTON}
    >
      <Bell size={19} />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white dark:ring-slate-950">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
});

const ThemeToggle = memo(function ThemeToggle() {
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark")
  );

  const toggle = useCallback(() => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* storage unavailable */
    }
    setIsDark(next);
  }, []);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={ICON_BUTTON}
    >
      {isDark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
});

function getOutpatientStatus(date) {
  const { open, close } = HOSPITAL.outpatientHours;
  const hour = date.getHours() + date.getMinutes() / 60;
  const fmt = (h) => `${h % 12 || 12} ${h < 12 || h === 24 ? "AM" : "PM"}`;
  return hour >= open && hour < close
    ? { isOpen: true, text: `OPD open until ${fmt(close)}` }
    : { isOpen: false, text: `OPD opens at ${fmt(open)}` };
}

const HospitalStatus = memo(function HospitalStatus() {
  const [status, setStatus] = useState(() => getOutpatientStatus(new Date()));

  useEffect(() => {
    const id = setInterval(
      () => setStatus(getOutpatientStatus(new Date())),
      60_000
    );
    return () => clearInterval(id);
  }, []);

  return (
    <div className="hidden min-w-0 flex-1 justify-center lg:flex">
      <div className="flex h-11 max-w-full items-center overflow-hidden whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
        {/* Identity */}
        <div className="flex min-w-0 items-center gap-2.5 px-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <HeartPulse size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
              {HOSPITAL.name}
            </p>
            <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <ShieldCheck size={12} className="shrink-0 text-blue-600" aria-hidden="true" />
              {HOSPITAL.tagline}
            </p>
          </div>
        </div>

        {/* Live status */}
        <div className="hidden shrink-0 items-center gap-2 border-l border-slate-200 px-3.5 xl:flex dark:border-slate-800">
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            {status.isOpen && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                status.isOpen ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
          </span>
          <div className="leading-tight">
            <p className="text-[12px] font-medium text-slate-800 dark:text-slate-200">
              {status.text}
            </p>
            {HOSPITAL.emergencyOpen24x7 && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Emergency 24/7
              </p>
            )}
          </div>
        </div>

        {/* Emergency line */}
        <a
          href={`tel:${HOSPITAL.emergencyPhone.replace(/\s/g, "")}`}
          className="hidden h-full shrink-0 items-center gap-2 border-l border-slate-200 px-3.5 text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-600 xl:flex dark:border-slate-800 dark:text-red-400 dark:hover:bg-red-500/10"
          aria-label={`Call emergency line ${HOSPITAL.emergencyPhone}`}
        >
          <Phone size={15} aria-hidden="true" />
          <span className="leading-tight">
            <span className="block text-[11px] font-medium">Emergency</span>
            <span className="block text-[12px] tabular-nums">
              {HOSPITAL.emergencyPhone}
            </span>
          </span>
        </a>
      </div>
    </div>
  );
});

const ProfileMenu = memo(function ProfileMenu({ user }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, close, open);

  const name = user?.name || "Patient";

  const initials = useMemo(
    () =>
      name
        .split(" ")
        .filter(Boolean)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "PT",
    [name]
  );

  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  const handleLogout = async () => {
    setOpen(false);
    try {
      if (typeof logout === "function") await logout();
    } finally {
      navigate(ROUTES.login, { replace: true });
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:hover:bg-slate-800"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
          {initials}
        </span>

        <span className="hidden max-w-40 text-left sm:block">
          <span className="block truncate text-sm font-medium leading-tight text-slate-900 dark:text-white">
            {name}
          </span>
          <span className="block truncate text-xs leading-tight text-slate-500 dark:text-slate-400">
            Patient
          </span>
        </span>

        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`hidden text-slate-400 transition-transform sm:block ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
              {name}
            </p>
            {user?.email && (
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user.email}
              </p>
            )}
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => go(ROUTES.profile)}
            className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <User size={16} /> My profile
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => go(ROUTES.settings)}
            className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Settings size={16} /> Settings
          </button>

          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
          >
            <LogOut size={16} /> Log out
          </button>
        </div>
      )}
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* Topbar                                                                     */
/* -------------------------------------------------------------------------- */

function PatientTopbar({ setSidebarOpen }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const unreadCount = useUnreadCount();

  const pageTitle = useMemo(() => {
    const match = Object.keys(PAGE_TITLES)
      .sort((a, b) => b.length - a.length)
      .find((path) => pathname.startsWith(path));
    return match ? PAGE_TITLES[match] : "Dashboard";
  }, [pathname]);

  const openSidebar = useCallback(() => setSidebarOpen(true), [setSidebarOpen]);
  const openNotifications = useCallback(
    () => navigate(ROUTES.notifications),
    [navigate]
  );

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: menu + breadcrumb */}
        <div className="flex shrink-0 items-center gap-3 whitespace-nowrap">
          <button
            type="button"
            onClick={openSidebar}
            aria-label="Open sidebar"
            className={`${ICON_BUTTON} lg:hidden`}
          >
            <Menu size={21} />
          </button>

          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">
              <Link
                to={ROUTES.dashboard}
                className="hover:text-blue-600 focus:outline-none focus-visible:underline"
              >
                Patient Portal
              </Link>
              <span className="mx-1.5" aria-hidden="true">/</span>
              <span>{pageTitle}</span>
            </nav>
            <h1 className="truncate text-base font-semibold leading-tight text-slate-900 dark:text-white">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* Center: hospital status */}
        <HospitalStatus />

        {/* Right: actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          <DateTime />

          <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block dark:bg-slate-800" />

          <ThemeToggle />
          <NotificationButton count={unreadCount} onClick={openNotifications} />

          <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block dark:bg-slate-800" />

          <ProfileMenu user={user} />
        </div>
      </div>
    </header>
  );
}

export default memo(PatientTopbar);