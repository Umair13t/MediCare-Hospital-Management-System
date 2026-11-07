import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { Link, NavLink } from "react-router-dom";
import {
  Hospital,
  Menu,
  X,
  Sun,
  Moon,
  PhoneCall,
  LogIn,
  CalendarCheck,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";


const dashboardRoutes = {
  patient: "/patient-dashboard",
  doctor: "/doctor-dashboard",
  admin: "/admin-dashboard",
};
const navLinks = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About" },
  { to: "/services", label: "Services" },
  { to: "/doctors", label: "Doctors" },
];

function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { darkMode, toggleDarkMode } = useTheme();
  const { user, logout, loading } = useAuth();

  return (
    <header className="nav-body sticky top-0 z-50">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        .nav-body { font-family: 'Inter', sans-serif; }
      `}</style>

      {/* ---------- Utility strip ---------- */}
      <div className="hidden bg-slate-900 px-6 py-2 dark:bg-black md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <PhoneCall size={13} className="text-blue-400" />
            <span>
              24/7 Emergency:{" "}
              <span className="font-semibold text-white">1122</span>
            </span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Mon–Sun · All departments open</span>
            <Link to="/login" className="text-slate-200 hover:text-white">
              Patient Portal
            </Link>
          </div>
        </div>
      </div>

      {/* ---------- Main nav ---------- */}
      <nav className="border-b border-gray-200 bg-white/90 px-6 py-3.5 backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5">
           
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
              <span className="block text-lg font-extrabold tracking-tight text-gray-900 dark:text-slate-50">
                MediCare
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Health System
              </span>
            </span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"
                      : "text-gray-700 hover:bg-gray-100 hover:text-blue-600 dark:text-slate-200 dark:hover:bg-gray-800"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </div>

          {/* Right-side controls */}
          <div className="hidden items-center gap-2 md:flex">
            <button
              onClick={toggleDarkMode}
              aria-label="Toggle theme"
              className="rounded-lg p-2.5 text-gray-500 transition hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-gray-800"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {!loading && user ? (
  <div className="flex items-center gap-2">
<Link
  to={dashboardRoutes[user.role] || "/"}
  className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
>
  Dashboard
</Link>

<div className="text-right">
  <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">
        {user.name}
      </p>
      <p className="text-xs capitalize text-slate-500 dark:text-slate-400">
        {user.role}
      </p>
    </div>

    <button
      onClick={logout}
      className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-gray-800"
    >
      Logout
    </button>
  </div>
) : (
  <Link
    to="/login"
    className="flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-gray-800"
  >
    <LogIn size={16} />
    Login
  </Link>
)}

            <Link
              to="/appointments"
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
            >
              <CalendarCheck size={16} />
              Book Appointment
            </Link>
          </div>

          {/* Mobile controls */}
          <div className="flex items-center gap-1 md:hidden">
            <button
              onClick={toggleDarkMode}
              aria-label="Toggle theme"
              className="rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-gray-800"
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="rounded-lg p-2 text-gray-900 transition hover:bg-gray-100 dark:text-white dark:hover:bg-gray-800"
            >
              {isMenuOpen ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>

        {/* ---------- Mobile menu ---------- */}
        {isMenuOpen && (
          <div className="mt-4 space-y-1 border-t border-gray-100 pt-4 md:hidden dark:border-gray-800">
            {navLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-4 py-3 text-sm font-medium ${
                    isActive
                      ? "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"
                      : "text-gray-700 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}

            <div className="flex items-center gap-2 px-4 pt-1 text-xs text-slate-500 dark:text-slate-400">
              <PhoneCall size={13} className="text-blue-600 dark:text-blue-400" />
              24/7 Emergency: <span className="font-semibold text-gray-800 dark:text-slate-100">1122</span>
            </div>

            <div className="grid grid-cols-2 gap-2 px-4 pt-3">
     {!loading && user ? (
  <>
    <Link
      to={dashboardRoutes[user.role] || "/"}
      onClick={() => setIsMenuOpen(false)}
      className="rounded-lg bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-blue-700"
    >
      Dashboard
    </Link>

    <button
      onClick={async () => {
        await logout();
        setIsMenuOpen(false);
      }}
      className="rounded-lg border border-gray-200 px-4 py-3 text-center text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-gray-800"
    >
      Logout
    </button>
  </>
) : (
  <Link
    to="/login"
    onClick={() => setIsMenuOpen(false)}
    className="rounded-lg border border-gray-200 px-4 py-3 text-center text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-gray-800"
  >
    Login
  </Link>
)}
              <Link
                to="/appointments"
                onClick={() => setIsMenuOpen(false)}
                className="rounded-lg bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-blue-700"
              >
                Book Now
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}

export default Navbar;