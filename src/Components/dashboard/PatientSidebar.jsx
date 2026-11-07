import { memo, useEffect, useMemo, useState } from "react";
import {
  Bell,
  CalendarDays,
  HeartPulse,
  LayoutDashboard,
  Loader2,
  LogOut,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const BRAND = { name: "MediCare", tagline: "Patient Portal", home: "/" };
const LOGIN_ROUTE = "/login";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { name: "Dashboard", path: "/patient-dashboard", icon: LayoutDashboard },
      { name: "Appointments", path: "/appointments", icon: CalendarDays },
      { name: "Notifications", path: "/patient/notifications", icon: Bell },
    ],
  },
  {
    label: "Account",
    items: [
      { name: "Profile", path: "/patient/profile", icon: UserRound },
      { name: "Settings", path: "/patient/settings", icon: Settings },
    ],
  },
];

const isActivePath = (pathname, path) =>
  pathname === path || pathname.startsWith(`${path}/`);

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "PT";

/* -------------------------------------------------------------------------- */
/* Components                                                                 */
/* -------------------------------------------------------------------------- */

const NavItem = memo(function NavItem({ item, active, onNavigate }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
        active
          ? "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white"
      }`}
    >
      {/* Active indicator */}
      <span
        aria-hidden="true"
        className={`absolute -left-4 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-blue-600 transition-opacity ${
          active ? "opacity-100" : "opacity-0"
        }`}
      />
      <Icon
        size={19}
        aria-hidden="true"
        className={
          active
            ? "text-blue-600 dark:text-blue-400"
            : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
        }
      />
      {item.name}
    </Link>
  );
});

/* -------------------------------------------------------------------------- */
/* Sidebar                                                                    */
/* -------------------------------------------------------------------------- */

function PatientSidebar({ isOpen, setIsOpen }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const name = user?.name || "Patient";
  const initials = useMemo(() => getInitials(name), [name]);

  const close = () => setIsOpen(false);

  // Close on Escape and lock page scroll while the mobile drawer is open
  useEffect(() => {
    if (!isOpen) return undefined;

    const onKey = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", onKey);

    const previousOverflow = document.body.style.overflow;
    if (window.matchMedia("(max-width: 1023px)").matches) {
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, setIsOpen]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      if (typeof logout === "function") await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setLoggingOut(false);
      setIsOpen(false);
      navigate(LOGIN_ROUTE, { replace: true });
    }
  };

  return (
    <>
      {/* Mobile overlay */}
      <div
        onClick={close}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        aria-label="Patient navigation"
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-slate-200 bg-white transition-[transform,visibility] duration-300 dark:border-slate-800 dark:bg-slate-950 ${
          isOpen ? "translate-x-0" : "invisible -translate-x-full lg:visible"
        } lg:translate-x-0`}
      >
        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <Link
            to={BRAND.home}
            onClick={close}
            className="flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            
<span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-linear-to-br from-[#102F50] to-[#071629] shadow-md shadow-blue-900/20">
  <svg
    viewBox="0 0 64 64"
    className="h-8 w-8"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M9 48V19H17L32 36L47 19H55V48H46V32L32 47L18 32V48H9Z"
      fill="white"
    />
    <path
      d="M44 7H51V14H58V21H51V28H44V21H37V14H44V7Z"
      fill="#36D6C5"
    />
  </svg>
</span>

            <span className="leading-tight">
              <span className="block text-base font-semibold text-slate-900 dark:text-white">
                {BRAND.name}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                {BRAND.tagline}
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={close}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-xs font-medium text-slate-400 dark:text-slate-500">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavItem
                    key={item.path}
                    item={item}
                    active={isActivePath(pathname, item.path)}
                    onNavigate={close}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* User + logout */}
        <div className="shrink-0 border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-900/60">
            <span className="relative shrink-0">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                {initials}
              </span>
              <span
                title="Signed in"
                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-slate-50 dark:ring-slate-900"
              />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{name}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user?.email || "Patient"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-3 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-500/10"
          >
            {loggingOut ? (
              <Loader2 size={19} className="animate-spin" aria-hidden="true" />
            ) : (
              <LogOut size={19} aria-hidden="true" />
            )}
            {loggingOut ? "Signing out" : "Logout"}
          </button>
        </div>
      </aside>
    </>
  );
}

export default PatientSidebar;