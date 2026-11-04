
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Menu, LogOut, ShieldCheck } from "lucide-react";
import { apiRequest } from "../../api/api";

const pageTitles = {
  "/admin-dashboard": "Dashboard",
  "/admin/doctors": "Doctor Management",
  "/admin/appointments": "Appointment Management",
  "/admin/medical-records": "Medical Records",
  "/admin/prescriptions": "Prescriptions",
  "/admin/departments": "Department Management",
};

function AdminTopbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const title = pageTitles[location.pathname] || "Administration";

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await apiRequest("/auth/logout", {
        method: "POST",
      });

      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Admin logout failed:", error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8 dark:border-slate-700 dark:bg-slate-900/95">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu size={22} />
        </button>

        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            MediCare / Admin
          </p>
          <h2 className="truncate text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
            {title}
          </h2>
        </div>
      </div>

      <div className="ml-3 flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 sm:flex dark:bg-blue-950/40">
          <ShieldCheck size={18} className="text-blue-600 dark:text-blue-400" />
          <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
            Administrator
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-red-950/30"
        >
          <LogOut size={17} />
          <span className="hidden sm:inline">
            {loggingOut ? "Logging out..." : "Logout"}
          </span>
        </button>
      </div>
    </header>
  );
}

export default AdminTopbar;
