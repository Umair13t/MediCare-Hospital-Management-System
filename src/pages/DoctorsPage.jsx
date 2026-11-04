
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/api";
import DoctorCard from "../Components/common/DoctorCard";

function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchDoctors = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await apiRequest("/doctors/public");

        const doctorList = Array.isArray(response?.data?.doctors)
          ? response.data.doctors
          : Array.isArray(response?.doctors)
            ? response.doctors
            : [];

        if (!cancelled) {
          setDoctors(doctorList);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load doctors.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchDoctors();

    return () => {
      cancelled = true;
    };
  }, []);

  const departments = [
    ...new Set(
      doctors
        .map((doctor) => doctor.specialization?.trim())
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b));

  const normalizedSearch = search.trim().toLowerCase();

  const filteredDoctors = doctors.filter((doctor) => {
    const name = doctor.user?.name || doctor.name || "";
    const specialization = doctor.specialization || "";

    const matchesSearch =
      name.toLowerCase().includes(normalizedSearch) ||
      specialization.toLowerCase().includes(normalizedSearch);

    const matchesDepartment =
      department === "All" || specialization === department;

    return matchesSearch && matchesDepartment;
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-10 text-center">
          <p className="font-semibold text-blue-600">OUR DOCTORS</p>

          <h1 className="mt-2 text-4xl font-bold text-gray-900 dark:text-white">
            Find a Doctor
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-gray-600 dark:text-gray-300">
            Search our registered doctors by name or specialization.
          </p>
        </div>

        <div className="mx-auto mb-10 grid max-w-2xl gap-4 sm:grid-cols-2">
          <input
            type="search"
            aria-label="Search doctors"
            placeholder="Search doctor or specialty..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-blue-900"
          />

          <select
            aria-label="Filter by specialization"
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-blue-900"
          >
            <option value="All">All Specializations</option>
            {departments.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="py-16 text-center" role="status">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Loading doctors...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center dark:border-red-900 dark:bg-red-950/30">
            <p className="font-medium text-red-700 dark:text-red-300">
              Unable to load doctors
            </p>
            <p className="mt-2 text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        ) : doctors.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-700 dark:text-gray-200">
              No doctors are registered yet.
            </p>
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-700 dark:text-gray-200">
              No doctors match your search.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDepartment("All");
              }}
              className="mt-3 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-gray-500 dark:text-gray-400">
              Showing {filteredDoctors.length} of {doctors.length} doctors
            </p>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredDoctors.map((doctor) => {
                const user = doctor.user || {};
                const name = user.name || doctor.name || "Doctor";

                const image =
                  doctor.image ||
                  doctor.profileImage ||
                  doctor.imageUrl ||
                  user.profileImage ||
                  "";

                return (
                  <Link
                    key={doctor._id}
                    to={`/doctors/${doctor._id}`}
                    aria-label={`View profile of ${name}`}
                    className="block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                  >
                    <DoctorCard
                      name={name}
                      specialization={doctor.specialization}
                      experience={doctor.experience}
                      available={doctor.available}
                      image={image}
                    />
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default DoctorsPage;
