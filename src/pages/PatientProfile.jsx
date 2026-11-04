import { UserRound, Mail, Phone, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
// import PatientSidebar from "../Components/dashboard/PatientSidebar";
function PatientProfile() {
  return (
    <div className="min-h-screen bg-gray-50 px-6 py-10 dark:bg-gray-900">
      
        {/* <PatientSidebar/> */}

      <div className="mx-auto max-w-4xl">

        <div className="mb-8">
          <Link
  to="/patient-dashboard"
  className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
>
  ← Back to Dashboard
</Link>
          <p className="text-sm font-semibold text-blue-600">
            PATIENT PROFILE
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            My Profile
          </h1>

          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Manage your personal information.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-700 dark:bg-gray-800">

          {/* Profile Header */}
          <div className="flex flex-col items-center gap-4 border-b border-gray-200 pb-8 sm:flex-row dark:border-gray-700">

            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30">
              <UserRound size={38} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Umair
              </h2>

              <p className="text-gray-500 dark:text-gray-400">
                Patient
              </p>
            </div>

          </div>

          {/* Information */}
          <div className="mt-8 grid gap-6 md:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Full Name
              </label>

              <div className="flex items-center gap-3 rounded-lg border border-gray-300 px-4 py-3 dark:border-gray-600">
                <UserRound size={18} className="text-gray-400" />

                <span className="text-gray-900 dark:text-white">
                  Umair
                </span>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Email
              </label>

              <div className="flex items-center gap-3 rounded-lg border border-gray-300 px-4 py-3 dark:border-gray-600">
                <Mail size={18} className="text-gray-400" />

                <span className="text-gray-900 dark:text-white">
                  umair@example.com
                </span>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Phone
              </label>

              <div className="flex items-center gap-3 rounded-lg border border-gray-300 px-4 py-3 dark:border-gray-600">
                <Phone size={18} className="text-gray-400" />

                <span className="text-gray-900 dark:text-white">
                  03XX-XXXXXXX
                </span>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Address
              </label>

              <div className="flex items-center gap-3 rounded-lg border border-gray-300 px-4 py-3 dark:border-gray-600">
                <MapPin size={18} className="text-gray-400" />

                <span className="text-gray-900 dark:text-white">
                  Pakistan
                </span>
              </div>
            </div>

          </div>

          <button className="mt-8 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700">
            Edit Profile
          </button>

        </div>

      </div>

    </div>
  );
}

export default PatientProfile;