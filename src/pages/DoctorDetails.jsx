
import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Stethoscope, ArrowLeft, CalendarDays } from "lucide-react";
import { apiRequest } from "../api/api";

function DoctorDetails() {
  const { id } = useParams();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchDoctor = async () => {
      try {
        setLoading(true);
        setError("");
        setDoctor(null);
        setImageError(false);

        const response = await apiRequest(`/doctors/public/${id}`);
        const doctorData =
          response?.data?.doctor || response?.doctor || null;

        if (!cancelled) {
          setDoctor(doctorData);

          if (!doctorData) {
            setError("Doctor profile could not be found.");
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load doctor profile.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchDoctor();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
        <p className="mt-4 text-gray-600 dark:text-gray-300">
          Loading doctor profile...
        </p>
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gray-50 px-6 text-center dark:bg-gray-900">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Doctor Profile Unavailable
        </h1>
        <p className="mt-3 max-w-md text-gray-600 dark:text-gray-300">
          {error || "This doctor profile could not be found."}
        </p>
        <Link
          to="/doctors"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
        >
          <ArrowLeft size={18} />
          Back to Doctors
        </Link>
      </div>
    );
  }

  const user = doctor.user || {};
  const name = user.name || doctor.name || "Doctor";
  const image =
    doctor.image ||
    doctor.profileImage ||
    doctor.imageUrl ||
    user.profileImage ||
    "";

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6 sm:py-16 dark:bg-gray-900">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/doctors"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
          <ArrowLeft size={17} />
          All Doctors
        </Link>

        <section className="mt-7 overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="grid md:grid-cols-2">
            <div className="flex min-h-[340px] items-center justify-center overflow-hidden bg-gradient-to-br from-blue-50 to-slate-100 dark:from-gray-700 dark:to-gray-800 md:min-h-[520px]">
              {image && !imageError ? (
                <img
                  src={image}
                  alt={`Portrait of ${name}`}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="h-full min-h-[340px] max-h-[620px] w-full object-cover object-center md:min-h-[520px]"
                />
              ) : (
                <div className="flex flex-col items-center gap-4 p-8 text-blue-600 dark:text-blue-300">
                  <div className="flex h-28 w-28 items-center justify-center rounded-full bg-white shadow-sm dark:bg-gray-700">
                    <Stethoscope size={54} strokeWidth={1.4} />
                  </div>
                  <p className="text-sm font-medium">Doctor profile</p>
                </div>
              )}
            </div>

            <div className="p-6 sm:p-9 lg:p-10">
              <p className="text-sm font-bold tracking-widest text-blue-600 dark:text-blue-400">
                DOCTOR PROFILE
              </p>

              <h1 className="mt-3 break-words text-3xl font-bold text-gray-900 sm:text-4xl dark:text-white">
                {name}
              </h1>

              <p className="mt-3 text-lg font-medium text-blue-600 dark:text-blue-400">
                {doctor.specialization || "Specialist"}
              </p>

              <div className="mt-7 flex flex-wrap gap-2">
                <span
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                    doctor.available
                      ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                      : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                  }`}
                >
                  {doctor.available ? "Available" : "Unavailable"}
                </span>

                {doctor.experience != null && (
                  <span className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                    {doctor.experience} years experience
                  </span>
                )}
              </div>

              <div className="mt-8 divide-y divide-gray-100 dark:divide-gray-700">
                <div className="py-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Department
                  </p>
                  <p className="mt-1 font-medium text-gray-900 dark:text-white">
                    {doctor.department?.name || "Not specified"}
                  </p>
                </div>

                <div className="py-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Qualification
                  </p>
                  <p className="mt-1 font-medium text-gray-900 dark:text-white">
                    {doctor.qualification || "Not specified"}
                  </p>
                </div>

                <div className="py-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    Consultation Fee
                  </p>
                  <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                    {doctor.consultationFee != null
                      ? `Rs. ${Number(doctor.consultationFee).toLocaleString()}`
                      : "Not specified"}
                  </p>
                </div>
              </div>

              {doctor.bio && (
                <div className="mt-5">
                  <h2 className="font-semibold text-gray-900 dark:text-white">
                    About the Doctor
                  </h2>
                  <p className="mt-2 whitespace-pre-line leading-7 text-gray-600 dark:text-gray-300">
                    {doctor.bio}
                  </p>
                </div>
              )}

              <Link
                to="/appointments"
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:w-auto"
              >
                <CalendarDays size={19} />
                Book Appointment
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default DoctorDetails;
