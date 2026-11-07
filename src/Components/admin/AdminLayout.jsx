import {
  Activity,
  Building2,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Command,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Stethoscope,
  Sun,
  X,
} from "lucide-react";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import useTheme from "../../hooks/useTheme";

const ROUTES = {
  dashboard: "/admin-dashboard",
  login: "/login",
};

/** Reads the logged-in admin. Change this if you keep the user in a context/store. */
const readAdmin = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    return { name: user?.name || "Admin", email: user?.email || "" };
  } catch {
    return { name: "Admin", email: "" };
  }
};

/** Logs the admin out. Replace with your own auth logout if you have one. */
const clearSession = () => {
  ["token", "accessToken", "user"].forEach((key) => localStorage.removeItem(key));
};

/* ------------------------------------------------------------------ */

const NAV = [
  {
    group: "Overview",
    items: [{ to: ROUTES.dashboard, label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    group: "Management",
    items: [
      { to: "/admin/doctors", label: "Doctors", icon: Stethoscope },
      { to: "/admin/appointments", label: "Appointments", icon: CalendarDays },
      { to: "/admin/medical-records", label: "Medical Records", icon: FileText },
      { to: "/admin/prescriptions", label: "Prescriptions", icon: ClipboardList },
      { to: "/admin/departments", label: "Departments", icon: Building2 },
    ],
  },
];

const ALL_ITEMS = NAV.flatMap((g) => g.items);

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-gray-950";

/* ------------------------------------------------------------------ */
/* Quick jump palette (Ctrl / Cmd + K)                                 */
/* ------------------------------------------------------------------ */

function CommandPalette({ open, onClose, items }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.label.toLowerCase().includes(q)) : items;
  }, [query, items]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  if (!open) return null;

  const run = (item) => {
    onClose();
    item.run();
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && filtered[active]) {
      e.preventDefault();
      run(filtered[active]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-start justify-center bg-gray-950/60 p-4 pt-[15vh] backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick jump"
        onKeyDown={onKeyDown}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950"
      >
        <div className="flex items-center gap-3 border-b border-gray-200 px-4 dark:border-gray-800">
          <Search size={16} className="text-gray-400" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page or run an action"
            aria-label="Search pages and actions"
            className="w-full bg-transparent py-4 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none dark:text-white"
          />
          <kbd className="rounded border border-gray-200 px-1.5 py-0.5 text-[10px] text-gray-500 dark:border-gray-700 dark:text-gray-400">
            Esc
          </kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-2" role="listbox">
          {filtered.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
              Nothing matches “{query}”.
            </li>
          ) : (
            filtered.map((item, i) => {
              const Icon = item.icon;
              return (
                <li key={item.id} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onClick={() => run(item)}
                    onMouseEnter={() => setActive(i)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-gray-900 dark:text-white ${
                      i === active ? "bg-blue-50 dark:bg-blue-900/20" : ""
                    }`}
                  >
                    <span className="rounded-lg bg-gray-100 p-2 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    {item.label}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [theme, toggleTheme] = useTheme();

  const [admin] = useState(readAdmin);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [now, setNow] = useState(new Date());

  const menuRef = useRef(null);
  const mainRef = useRef(null);

  const logout = useCallback(() => {
    clearSession();
    navigate(ROUTES.login, { replace: true });
  }, [navigate]);

  const pageTitle =
    ALL_ITEMS.find((i) => location.pathname.startsWith(i.to))?.label || "Admin";

  // Clock for the status pill.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  // New page: close the mobile menu and scroll back to the top.
  useEffect(() => {
    setSidebarOpen(false);
    setMenuOpen(false);
    mainRef.current?.scrollTo({ top: 0 });
  }, [location.pathname]);

  // Ctrl / Cmd + K and Escape.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (e.key === "Escape") {
        setMenuOpen(false);
        setSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close the user menu when clicking elsewhere.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  const paletteItems = useMemo(
    () => [
      ...ALL_ITEMS.map((i) => ({ id: i.to, label: i.label, icon: i.icon, run: () => navigate(i.to) })),
      {
        id: "theme",
        label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
        icon: theme === "dark" ? Sun : Moon,
        run: toggleTheme,
      },
      { id: "logout", label: "Log out", icon: LogOut, run: logout },
    ],
    [navigate, theme, toggleTheme, logout]
  );

  const initial = admin.name.trim().charAt(0).toUpperCase() || "A";

  return (
    <div className="flex h-dvh overflow-hidden bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <a
        href="#main"
        className="sr-only z-70 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ------------------------------ Sidebar ------------------------------ */}
      <aside
        aria-label="Admin navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform duration-200 motion-reduce:transition-none dark:border-gray-800 dark:bg-gray-950 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-19 shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-5 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-[#102F50] to-[#071629] shadow-md shadow-blue-900/20">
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
</div>
            </div>
            <div>
              <p className="text-base font-bold leading-tight">MediCare</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Admin Console</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setSidebarOpen(false)}
            className={`rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden ${focusRing}`}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
          {NAV.map((section) => (
            <div key={section.group}>
              <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                {section.group}
              </p>
              <ul className="space-y-1">
                {section.items.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      className={({ isActive }) =>
                        `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                          isActive
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                            : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-900"
                        } ${focusRing}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute -left-4 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r bg-blue-600"
                            />
                          )}
                          <Icon size={18} aria-hidden="true" />
                          {label}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-gray-200 p-4 dark:border-gray-800">
          <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
            <div className="relative">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-blue-600 text-sm font-bold text-white">
                {initial}
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-green-500 dark:border-gray-900"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{admin.name}</p>
              <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                {admin.email || "Administrator"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className={`mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 ${focusRing}`}
          >
            <LogOut size={18} aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      {/* ------------------------------ Content ------------------------------ */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-19 shrink-0 items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 dark:border-gray-800 dark:bg-gray-950 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
              className={`rounded-lg border border-gray-200 p-2.5 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900 lg:hidden ${focusRing}`}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                Admin Console <span aria-hidden="true">/</span> {pageTitle}
              </p>
              <h2 className="truncate text-lg font-bold leading-tight">{pageTitle}</h2>
            </div>
          </div>

          {/* Status pill */}
          <div className="hidden items-center divide-x divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-gray-50 dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900 xl:flex">
            <div className="flex items-center gap-3 px-4 py-2">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-white">
                <ShieldCheck size={16} aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight">Hospital Management</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Full admin access</p>
              </div>
            </div>
            <div className="px-4 py-2">
              <p className="text-sm font-semibold leading-tight tabular-nums">
                {now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}
              </p>
              <p className="text-xs tabular-nums text-gray-500 dark:text-gray-400">
                {now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className={`hidden items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-900 md:inline-flex ${focusRing}`}
            >
              <Search size={15} aria-hidden="true" />
              Quick jump
              <kbd className="ml-1 inline-flex items-center gap-0.5 rounded border border-gray-200 px-1.5 py-0.5 text-[10px] dark:border-gray-700">
                <Command size={10} aria-hidden="true" />K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={theme === "dark"}
              className={`rounded-xl border border-gray-200 p-2.5 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900 ${focusRing}`}
            >
              {theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                className={`flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-900 ${focusRing}`}
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-600 text-sm font-bold text-white">
                  {initial}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-sm font-semibold leading-tight">{admin.name}</span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">Administrator</span>
                </span>
                <ChevronDown size={15} className="hidden text-gray-400 sm:block" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-xl dark:border-gray-800 dark:bg-gray-950"
                >
                  <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-800">
                    <p className="truncate text-sm font-semibold">{admin.name}</p>
                    <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                      {admin.email || "Administrator"}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={logout}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                  >
                    <LogOut size={16} aria-hidden="true" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Only this area scrolls, so the sidebar and top bar never move. */}
        <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 overflow-y-auto focus:outline-none">
          <div className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
            <Outlet context={{ admin }} />
          </div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} items={paletteItems} />
    </div>
  );
}

export default AdminLayout;