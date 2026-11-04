import { Link } from "react-router-dom";
import { Home, HeartPulse, Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import AuthMedia from "../AuthMedia";

const roundBtn =
  "absolute top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-gray-700 " +
  "shadow-md ring-1 ring-black/5 backdrop-blur transition hover:scale-105 hover:text-blue-600 " +
  "dark:bg-gray-800/90 dark:text-gray-200 dark:ring-white/10 dark:hover:text-blue-400";

function AuthLayout({ children, footer, variant = "login" }) {
  const { darkMode, toggleDarkMode } = useTheme();

  return (
    // Page never shows a scrollbar, but can still scroll (invisibly) on very short screens
    <div className="fixed inset-0 overflow-y-auto bg-slate-200 [scrollbar-width:none] lg:overflow-hidden dark:bg-gray-950 [&::-webkit-scrollbar]:hidden">
      <div className="flex min-h-full items-center justify-center p-5 sm:p-10 lg:h-full lg:p-16 xl:p-20">
        <div className="relative grid w-full max-w-[960px] grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-black/5 lg:h-[min(660px,calc(100vh-100px))] lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)] dark:bg-gray-900 dark:ring-white/10">
          {/* THEME TOGGLE */}
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Toggle theme"
            title={darkMode ? "Light mode" : "Dark mode"}
            className={`${roundBtn} right-16`}
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {/* HOME ICON */}
          <Link to="/" aria-label="Go to home page" title="Home" className={`${roundBtn} right-4`}>
            <Home size={16} />
          </Link>

          {/* LEFT: FORM */}
          <div className="flex min-h-0 min-w-0 flex-col bg-gradient-to-br from-gray-50 via-blue-50/60 to-blue-100/70 px-6 py-7 sm:px-10 sm:py-8 lg:px-12 lg:py-8 dark:from-gray-900 dark:via-gray-900 dark:to-blue-950/60">
            <Link
              to="/"
              className="inline-flex w-fit items-center gap-2 rounded-full border border-gray-300 bg-white/60 px-4 py-1.5 text-xs font-semibold text-gray-800 backdrop-blur dark:border-gray-700 dark:bg-gray-800/60 dark:text-white"
            >
              <HeartPulse size={14} className="text-blue-600 dark:text-blue-400" />
              MediCare
            </Link>

            {/* Centered content; scrolls invisibly only if the screen is too short */}
            <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="flex min-h-full items-center justify-center py-6">
                <div className="w-full max-w-sm">{children}</div>
              </div>
            </div>

            <div className="text-center text-xs text-gray-500 dark:text-gray-400">{footer}</div>
          </div>

          {/* RIGHT: ANIMATED MEDIA (slideshow / optional video) */}
          <AuthMedia variant={variant} />
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;