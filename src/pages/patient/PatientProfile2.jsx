import { useEffect, useState } from "react";
import { UserRound, Mail, Phone, MapPin, CalendarDays, Save } from "lucide-react";
import PatientPageLayout from "../../Components/dashboard/PatientPageLayout";
import { apiRequest } from "../../api/api";

function PatientProfile() {

  const [form, setForm] = useState({
  name: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  address: "",
});

const [loading, setLoading] = useState(true);
const [saving, setSaving] = useState(false);
const [error, setError] = useState("");

useEffect(() => {
  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/patients/me");

      const patient = response.data?.patient;

      setForm({
        name: patient?.user?.name || "",
        email: patient?.user?.email || "",
        phone: patient?.phone || "",
        dateOfBirth: patient?.dateOfBirth
          ? patient.dateOfBirth.split("T")[0]
          : "",
        address: patient?.address || "",
      });
    } catch (error) {
      console.error("Profile Error:", error);
      setError(error.message || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  fetchProfile();
}, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
  e.preventDefault();

  try {
    setSaving(true);
    setError("");

    await apiRequest("/patients/me", {
      method: "PUT",
      body: JSON.stringify({
        phone: form.phone,
        dateOfBirth: form.dateOfBirth,
        address: form.address,
      }),
    });

    alert("Profile updated successfully!");
  } catch (error) {
    console.error("Update Profile Error:", error);
    setError(error.message || "Failed to update profile");
  } finally {
    setSaving(false);
  }
};

  return (
    <PatientPageLayout title="Profile">
       {error && (
    <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
      {error}
    </div>
  )}
      {loading ? (
  <div className="py-12 text-center text-gray-500 dark:text-gray-400">
    Loading profile...
  </div>
) : (
 <>

      {/* Header */}
      <div className="mb-8">

        <p className="text-sm font-semibold text-blue-600">
          ACCOUNT
        </p>

        <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
          My Profile
        </h1>

        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Manage your personal and contact information.
        </p>

      </div>

      {/* Profile */}
      <div className="grid gap-6 lg:grid-cols-3">

        {/* Profile Summary */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">

          <div className="text-center">

            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              <UserRound size={42} />
            </div>

            <h2 className="mt-4 text-xl font-semibold text-gray-900 dark:text-white">
              {form.name || "Not available"}
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Patient
            </p>

          </div>

          <div className="mt-8 space-y-4">

            <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
              <Mail size={17} />
              {form.email || "Not available"}
            </div>

            <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
              <Phone size={17} />
              {form.phone || "Not available"}
            </div>

          </div>

        </div>

        {/* Edit Form */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950 lg:col-span-2">

          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Personal Information
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Update your information below.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 grid gap-5 sm:grid-cols-2"
          >

            {/* Name */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Full Name
              </label>

              <input
                type="text"
                name="name"
                value={form.name}
                 readOnly
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Email
              </label>

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                 readOnly
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Phone
              </label>

              <input
                type="text"
                name="phone"
                value={form.phone}
                
                 onChange={(e) =>
    setForm({ ...form, phone: e.target.value })
  }
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            {/* Date */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Date of Birth
              </label>

              <input
                type="date"
                name="dateOfBirth"
                value={form.dateOfBirth}
                onChange={(e) =>
    setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            {/* Address */}
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Address
              </label>

              <input
                type="text"
                name="address"
                value={form.address}
                onChange={(e) =>
    setForm({ ...form, address: e.target.value })}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            {/* Save */}
            <div className="sm:col-span-2">

              <button
                type="submit"
                 disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700"
              >
                <Save size={18} />
                {saving ? "Saving..." : "Save Changes"}
              </button>

            </div>

          </form>

        </div>

      </div>
 </>
)}
    </PatientPageLayout>
  );
}

export default PatientProfile;