
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../api/api";
import DoctorCard from "./DoctorCard";
import LoadingState from "./LoadingState";
import ErrorState from "./ErrorState";
import EmptyState from "./EmptyState";

function Doctors() {
  const [doctors, setDoctors] = useState([]);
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
          setDoctors(doctorList.slice(0, 5));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load doctors.");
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

  return (
    <section
      id="doctors"
      className="bg-white px-6 py-20 dark:bg-gray-900"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="font-semibold text-blue-600">OUR DOCTORS</p>

          <h2 className="mt-2 text-3xl font-bold text-gray-900 dark:text-white md:text-4xl">
            Meet Our Specialists
          </h2>

          <p className="mt-4 text-gray-600 dark:text-gray-300">
            Meet our registered healthcare professionals and explore their
            specializations.
          </p>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} />
        ) : doctors.length === 0 ? (
          <EmptyState message="No doctors are available to display yet." />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {doctors.map((doctor) => {
                const user = doctor.user || {};

                return (
                  <Link
                    key={doctor._id}
                    to={`/doctors/${doctor._id}`}
                    className="block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                    aria-label={`View profile of ${user.name || doctor.name || "doctor"}`}
                  >
                    <DoctorCard
                      name={user.name || doctor.name || "Doctor"}
                      specialization={doctor.specialization}
                      experience={doctor.experience}
                      available={doctor.available}
                      image={doctor.image || doctor.profileImage || doctor.imageUrl || user.profileImage}
                    />
                  </Link>
                );
              })}
            </div>

            <div className="mt-10 text-center">
              <Link
                to="/doctors"
                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                View All Doctors
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default Doctors;
