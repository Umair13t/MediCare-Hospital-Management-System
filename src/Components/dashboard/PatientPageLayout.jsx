import { Menu } from "lucide-react";
import { useState } from "react";
import PatientSidebar from "./PatientSidebar";

function PatientPageLayout({ title, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <PatientSidebar
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      <main className="lg:ml-64">

        {/* Mobile Header */}
        <div className="flex items-center border-b border-gray-200 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-950 lg:hidden">

          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <Menu size={24} />
          </button>

          <span className="ml-4 font-semibold text-gray-900 dark:text-white">
            {title}
          </span>

        </div>

        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </div>

      </main>
    </div>
  );
}

export default PatientPageLayout;