import {
  CalendarDays,
  FileBarChart,
  LayoutDashboard,
  LogOut,
  Settings,
  Stethoscope,
  Users,
  Bell,
  UserRound,
  X,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
// import { BarChart3 } from "lucide-react";

function DoctorSidebar({ isOpen, setIsOpen }) {
  const location = useLocation();
  const { user, logout } = useAuth();

  const menu = [
    {
      name: "Overview",
      path: "/doctor-dashboard",
      icon: LayoutDashboard,
    },
    {
  name: "Notifications",
  path: "/doctor-notifications",
  icon: Bell,
},
{
  name: "Profile",
  path: "/doctor-profile",
  icon: UserRound,
},
    {
      name: "Appointments",
      path: "/doctor-appointments",
      icon: CalendarDays,
    },
    {
      name: "Patients",
      path: "/doctor-patients",
      icon: Users,
    },
    {
      name: "Reports",
      path: "/doctor-reports",
      icon: FileBarChart,
    },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-63 flex-col border-r border-gray-200 bg-white transition-transform duration-300 dark:border-gray-800 dark:bg-gray-950 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex h-20 items-center justify-between border-b border-gray-200 px-6 dark:border-gray-800">

          <Link to="/" className="flex items-center gap-3">
            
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


            <div>
              <h1 className="font-bold text-gray-900 dark:text-white">
                MediCare
              </h1>

              <p className="text-xs text-gray-500">
                Doctor Portal
              </p>
            </div>
          </Link>

          <button
            onClick={() => setIsOpen(false)}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden"
          >
            <X size={20} />
          </button>

        </div>

        {/* Navigation */}
        <div className="flex-1 px-4 py-6">

          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Workspace
          </p>

          <nav className="space-y-1">

            {menu.map((item) => {
              const Icon = item.icon;

              const active = location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-white"
                  }`}
                >
                  <Icon size={19} />

                  <span>{item.name}</span>
                </Link>
              );
            })}

          </nav>

          <p className="mb-3 mt-8 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Account
          </p>

          <Link
            to="/doctor-profile"
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-900"
          >
            <Settings size={19} />
            Settings
          </Link>

        </div>

        {/* Doctor Mini Profile */}
        <div className="border-t border-gray-200 p-4 dark:border-gray-800">

          <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-900">

           <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600 dark:bg-blue-900/30">
  {user?.name
    ?.split(" ")
    .map((name) => name[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "DR"}
</div>

<div className="min-w-0 flex-1">
  <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
    {user?.name || "Doctor"}
  </p>

  <p className="truncate text-xs text-gray-500">
    {user?.role === "doctor" ? "Doctor" : ""}
  </p>
</div>

           <button
  type="button"
  onClick={logout}
  className="text-gray-400 hover:text-red-500"
  title="Logout"
>
  <LogOut size={17} />
</button>

          </div>

        </div>

      </aside>
    </>
  );
}

export default DoctorSidebar;