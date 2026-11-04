import {
  CalendarDays,
  Clock3,
  UserRound,
  XCircle,
  RefreshCw,
} from "lucide-react";

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import PatientPageLayout from "../../Components/dashboard/PatientPageLayout";
import LoadingState from "../../Components/common/LoadingState";
import ErrorState from "../../Components/common/ErrorState";
import EmptyState from "../../Components/common/EmptyState";
import { apiRequest } from "../../api/api";

function PatientAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      setError(false);

      const data = await apiRequest("/appointments/my");

      console.log("Patient Appointments Response:", data);

      setAppointments(
        data.data?.appointments || data.appointments || []
      );
    } catch (error) {
      console.error("Patient Appointments Error:", error);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (date) => {
  if (!date) return "Time unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Time unavailable";
  }

  return parsedDate.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

  const getStatusClasses = (status) => {
    if (status === "confirmed") {
      return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
    }

    if (status === "cancelled") {
      return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
    }

    if (status === "completed") {
      return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
    }

    return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400";
  };
 const handleCancel = async (appointmentId) => {
  const confirmed = window.confirm(
    "Are you sure you want to cancel this appointment?"
  );

  if (!confirmed) return;

  try {
    setError(false);

    await apiRequest(`/appointments/${appointmentId}/cancel`, {
      method: "PATCH",
    });

    await fetchAppointments();
  } catch (error) {
    console.error("Cancel Appointment Error:", error);
    setError(true);
  }
};

  return (
    <PatientPageLayout title="Appointments">

      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <p className="text-sm font-semibold text-blue-600">
            APPOINTMENTS
          </p>

          <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
            My Appointments
          </h1>

          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Manage your upcoming and previous doctor appointments.
          </p>
        </div>

        <Link
          to="/appointments"
          className="rounded-xl bg-blue-600 px-5 py-3 text-center font-medium text-white transition hover:bg-blue-700"
        >
          + Book Appointment
        </Link>

      </div>

      {/* Loading */}
      {loading && (
        <LoadingState message="Loading appointments..." />
      )}

      {/* Error */}
      {error && !loading && (
        <ErrorState
          title="Unable to load appointments"
          message="We couldn't load your appointments. Please try again."
          onRetry={fetchAppointments}
        />
      )}

      {/* Empty */}
      {!loading && !error && appointments.length === 0 && (
        <EmptyState
          title="No appointments"
          message="You don't have any appointments yet."
        />
      )}

      {/* Appointment List */}
      {!loading && !error && appointments.length > 0 && (
        <div className="space-y-5">

          {appointments.map((appointment) => (

            <div
              key={appointment._id}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-950"
            >

              {/* Doctor + Status */}
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

                {/* Doctor */}
                <div className="flex items-center gap-4">

                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                    <UserRound size={26} />
                  </div>

                  <div>

                    <h2 className="font-semibold text-gray-900 dark:text-white">
                      {appointment.doctor?.user?.name || "Doctor"}
                    </h2>

                    <p className="mt-1 text-sm text-blue-600">
                      {appointment.doctor?.specialization ||
                        appointment.department?.name ||
                        "Specialist"}
                    </p>

                  </div>

                </div>

                {/* Status */}
                <span
                  className={`w-fit rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${getStatusClasses(
                    appointment.status
                  )}`}
                >
                  {appointment.status}
                </span>

              </div>

              {/* Date + Time */}
              <div className="mt-6 flex flex-wrap gap-6 text-sm text-gray-500 dark:text-gray-400">

                <span className="flex items-center gap-2">
                  <CalendarDays size={17} />
                  {formatDate(appointment.appointmentDate)}
                </span>

                <span className="flex items-center gap-2">
                  <Clock3 size={17} />
                  {formatTime(appointment.appointmentDate)}
                </span>

              </div>

              {/* Reason */}
              {appointment.reason && (
                <div className="mt-5 rounded-xl bg-gray-50 p-4 dark:bg-gray-900">

                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    Reason
                  </p>

                  <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                    {appointment.reason}
                  </p>

                </div>
              )}

              {/* Actions */}
              <div className="mt-6 flex flex-wrap gap-3">

                <button
                  disabled
                  className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-400 dark:border-gray-700"
                >
                  <RefreshCw size={16} />
                  Reschedule
                </button>

                <button
  onClick={() => handleCancel(appointment._id)}
  disabled={
    appointment.status === "cancelled" ||
    appointment.status === "completed"
  }
  className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
>
  <XCircle className="h-4 w-4" />
  Cancel
</button>

              </div>

            </div>

          ))}

        </div>
      )}

    </PatientPageLayout>
  );
}

export default PatientAppointments;