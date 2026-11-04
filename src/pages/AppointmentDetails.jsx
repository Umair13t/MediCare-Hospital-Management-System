import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/api";

function AppointmentDetails() {
  const { id } = useParams();

  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAppointment = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest(`/appointments/${id}`);

        console.log("Appointment Details Response:", data);

        setAppointment(
          data.data?.appointment || data.appointment || null
        );
      } catch (error) {
        console.error("Appointment Details Error:", error);
        setError(error.message || "Failed to load appointment.");
      } finally {
        setLoading(false);
      }
    };

    fetchAppointment();
  }, [id]);

    const updateAppointmentStatus = async (status) => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(
        `/appointments/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      console.log("Appointment Status Update Response:", data);

      setAppointment(
        data.data?.appointment ||
          data.appointment ||
          appointment
      );
    } catch (error) {
      console.error("Appointment Status Update Error:", error);
      setError(error.message || "Failed to update appointment status.");
    } finally {
      setLoading(false);
    }
  };

  // Loading
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 px-6 py-20 text-center dark:bg-gray-900">
        <p className="text-gray-600 dark:text-gray-300">
          Loading appointment...
        </p>
      </div>
    );
  }

  // Error / Not Found
  if (error || !appointment) {
    return (
      <div className="min-h-screen bg-gray-50 px-6 py-20 text-center dark:bg-gray-900">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Appointment Not Found
        </h1>

        <p className="mt-3 text-gray-600 dark:text-gray-300">
          {error || "Appointment could not be found."}
        </p>

        <Link
          to="/doctor-appointments"
          className="mt-6 inline-block text-blue-600"
        >
          ← Back to Appointments
        </Link>
      </div>
    );
  }

  // ---------------------------------------------
  // Patient data
  // ---------------------------------------------

  const patientName = appointment.patient?.user?.name || "Patient";

  const patientEmail = appointment.patient?.user?.email || "Not available";

  const patientPhone = appointment.patient?.phone || "Not available";

  const patientGender = appointment.patient?.gender
    ? appointment.patient.gender.charAt(0).toUpperCase() +
      appointment.patient.gender.slice(1)
    : "Not specified";

  // ---------------------------------------------
  // Calculate age from dateOfBirth
  // ---------------------------------------------

  const calculateAge = (dateOfBirth) => {
    if (!dateOfBirth) return "N/A";

    const birthDate = new Date(dateOfBirth);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();

    const monthDifference =
      today.getMonth() - birthDate.getMonth();

    if (
      monthDifference < 0 ||
      (monthDifference === 0 &&
        today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  };

  const patientAge = calculateAge(
    appointment.patient?.dateOfBirth
  );

  // ---------------------------------------------
  // Appointment date/time
  // ---------------------------------------------

  const appointmentDate = new Date(
    appointment.appointmentDate
  );

  const formattedDate = appointmentDate.toLocaleDateString(
    "en-US",
    {
      month: "long",
      day: "2-digit",
      year: "numeric",
    }
  );

  const formattedTime = appointmentDate.toLocaleTimeString(
    "en-US",
    {
      hour: "2-digit",
      minute: "2-digit",
    }
  );

  // ---------------------------------------------
  // Appointment type / reason
  // ---------------------------------------------

  const appointmentType =
    appointment.reason || "General Consultation";

  // ---------------------------------------------
  // Symptoms
  // Backend currently has reason, not symptoms array
  // ---------------------------------------------

  const symptoms = appointment.reason
    ? [appointment.reason]
    : ["No symptoms provided"];

  // ---------------------------------------------
  // Status
  // ---------------------------------------------

  const formattedStatus =
    appointment.status?.charAt(0).toUpperCase() +
      appointment.status?.slice(1) || "Unknown";

  // ---------------------------------------------
  // Patient initials
  // ---------------------------------------------

  const patientInitials = patientName
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">

        {/* Back */}
        <Link
          to="/doctor-appointments"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400"
        >
          <ArrowLeft size={17} />
          Back to Appointments
        </Link>

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold text-blue-600">
              APPOINTMENT DETAILS
            </p>

            <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
              Patient Appointment
            </h1>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Appointment #{appointment._id}
            </p>
          </div>

          <span
            className={`inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${
              appointment.status === "confirmed"
                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                : appointment.status === "pending"
                ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                : appointment.status === "cancelled"
                ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
            }`}
          >
            <CheckCircle2 size={17} />
            {formattedStatus}
          </span>
        </div>

        {/* Main Grid */}
        <div className="grid gap-6 lg:grid-cols-3">

          {/* Patient Profile */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">

            <div className="flex flex-col items-center text-center">

              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                {patientInitials}
              </div>

              <h2 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">
                {patientName}
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {patientAge} years old • {patientGender}
              </p>

            </div>

            <div className="mt-6 space-y-4 border-t border-gray-200 pt-6 dark:border-gray-800">

              {/* Phone */}
              <div className="flex items-center gap-3">

                <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                  <Phone size={17} />
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Phone
                  </p>

                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {patientPhone}
                  </p>
                </div>

              </div>

              {/* Email */}
              <div className="flex items-center gap-3">

                <div className="rounded-lg bg-purple-50 p-2 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400">
                  <Mail size={17} />
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Email
                  </p>

                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {patientEmail}
                  </p>
                </div>

              </div>

            </div>

          </div>

          {/* Appointment Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950 lg:col-span-2">

            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Appointment Information
            </h2>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">

              <InfoCard
                icon={CalendarDays}
                title="Date"
                value={formattedDate}
              />

              <InfoCard
                icon={Clock3}
                title="Time"
                value={formattedTime}
              />

              <InfoCard
                icon={FileText}
                title="Appointment Type"
                value={appointmentType}
              />

              <InfoCard
                icon={UserRound}
                title="Department"
                value={
                  appointment.department?.name ||
                  "Not specified"
                }
              />

            </div>

          </div>

        </div>

        {/* Symptoms + Notes */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">

          {/* Symptoms */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">

            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Patient Symptoms / Reason
            </h2>

            <div className="mt-5 space-y-3">

              {symptoms.map((symptom, index) => (
                <div
                  key={`${symptom}-${index}`}
                  className="flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-900"
                >
                  <span className="h-2 w-2 rounded-full bg-blue-600" />

                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {symptom}
                  </span>
                </div>
              ))}

            </div>

          </div>

          {/* Doctor Notes */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">

            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Doctor Notes
            </h2>

            <div className="mt-5 rounded-xl bg-gray-50 p-4 dark:bg-gray-900">

              <p className="text-sm leading-6 text-gray-600 dark:text-gray-300">
                {appointment.notes || "No doctor notes available."}
              </p>

            </div>

          </div>

        </div>

        {/* Actions */}
                {/* Actions */}
        <div className="mt-6 flex flex-wrap gap-3">

          {/* Confirm Appointment */}
          {appointment.status === "pending" && (
            <button
              onClick={() =>
                updateAppointmentStatus("confirmed")
              }
              disabled={loading}
              className="rounded-xl bg-green-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Updating..." : "Confirm Appointment"}
            </button>
          )}

          {/* Complete Appointment */}
          {appointment.status === "confirmed" && (
            <button
              onClick={() =>
                updateAppointmentStatus("completed")
              }
              disabled={loading}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Updating..." : "Complete Appointment"}
            </button>
          )}

          {/* Start Consultation */}
          <button
            disabled={appointment.status !== "confirmed"}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Start Consultation
          </button>

          {/* Write Prescription */}
          <Link
            to={`/prescriptions/${appointment.patient?._id}?appointmentId=${appointment._id}`}
            className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300 dark:hover:bg-gray-900"
          >
            Write Prescription
          </Link>

          {/* Cancel Appointment */}
          <button
            onClick={() =>
              updateAppointmentStatus("cancelled")
            }
            disabled={
              appointment.status === "completed" ||
              appointment.status === "cancelled" ||
              loading
            }
            className="rounded-xl border border-red-200 bg-white px-5 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/50 dark:bg-gray-950 dark:hover:bg-red-900/10"
          >
            Cancel Appointment
          </button>

        </div>

      </div>
    </div>
  );
}

function InfoCard({ icon: Icon, title, value }) {
  return (
    <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">

      <div className="flex items-center gap-3">

        <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
          <Icon size={18} />
        </div>

        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
            {value}
          </p>
        </div>

      </div>

    </div>
  );
}

export default AppointmentDetails;