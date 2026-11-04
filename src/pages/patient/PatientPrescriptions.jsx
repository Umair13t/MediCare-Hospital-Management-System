import {
  Pill,
  UserRound,
  CalendarDays,
  Clock3,
  Download,
} from "lucide-react";

import { useEffect, useState } from "react";
import { apiRequest } from "../../api/api";

import PatientPageLayout from "../../Components/dashboard/PatientPageLayout";
import LoadingState from "../../Components/common/LoadingState";
import ErrorState from "../../Components/common/ErrorState";
import EmptyState from "../../Components/common/EmptyState";

function PatientPrescriptions() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [prescriptions, setPrescriptions] = useState([]);


  const handleDownload = async (prescriptionId) => {
  try {
    const response = await fetch(
      `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/prescriptions/${prescriptionId}/pdf`,
      {
        method: "GET",
        credentials: "include",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to download prescription.");
    }

    const blob = await response.blob();

    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `prescription-${prescriptionId}.pdf`;

    document.body.appendChild(link);
    link.click();

    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Prescription PDF download error:", error);
    alert("Unable to download prescription PDF.");
  }
};

  useEffect(() => {
    const fetchPrescriptions = async () => {
      try {
        setLoading(true);
        setError(false);

        const data = await apiRequest("/prescriptions/my");

        console.log("Patient Prescriptions Response:", data);

        setPrescriptions(
          data.data?.prescriptions || data.prescriptions || []
        );
      } catch (error) {
        console.error("Failed to fetch prescriptions:", error);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchPrescriptions();
  }, []);

  return (
    <PatientPageLayout title="Prescriptions">
      {/* Header */}
      <div className="mb-8">
        <p className="text-sm font-semibold text-blue-600">
          MEDICATION
        </p>

        <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
          My Prescriptions
        </h1>

        <p className="mt-2 text-gray-600 dark:text-gray-400">
          View your prescribed medicines and dosage instructions.
        </p>
      </div>

      {/* Loading State */}
      {loading && (
        <LoadingState message="Loading prescriptions..." />
      )}

      {/* Error State */}
      {error && !loading && (
        <ErrorState
          title="Unable to load prescriptions"
          message="We couldn't load your prescriptions. Please try again."
          onRetry={() => window.location.reload()}
        />
      )}

      {/* Empty State */}
      {!loading && !error && prescriptions.length === 0 && (
        <EmptyState
          title="No prescriptions"
          message="You don't have any prescriptions yet."
        />
      )}

      {/* Prescriptions */}
      {!loading &&
        !error &&
        prescriptions.length > 0 && (
          <div className="grid gap-5 lg:grid-cols-2">
            {prescriptions.map((prescription) => (
              <div
                key={prescription._id}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950"
              >
                {/* Prescription Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                      <Pill size={24} />
                    </div>

                    <div>
                      <h2 className="font-semibold text-gray-900 dark:text-white">
                        {prescription.medicines?.[0]?.name ||
                          "Prescription"}
                      </h2>

                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {prescription.medicines?.[0]?.dosage ||
                          "Dosage not available"}
                      </p>
                    </div>
                  </div>

                  {/* Status */}
                 <span
  className={`rounded-full px-3 py-1 text-xs font-medium ${
    prescription.appointment?.status === "completed"
      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
      : prescription.appointment?.status === "cancelled"
      ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
      : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
  }`}
>
  {prescription.appointment?.status || "Unknown"}
</span>
                </div>
{/* Prescription Details */}
<div className="mt-6 grid gap-4 sm:grid-cols-2">
  {/* Frequency */}
  <div>
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Frequency
    </p>

    <p className="mt-1 flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-white">
      <Clock3 size={15} />
      {prescription.medicines?.[0]?.frequency ||
        "Not available"}
    </p>
  </div>

  {/* Duration */}
  <div>
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Duration
    </p>

    <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
      {prescription.medicines?.[0]?.duration ||
        "Not available"}
    </p>
  </div>

  {/* Doctor */}
  <div>
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Doctor
    </p>

    <p className="mt-1 flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-white">
      <UserRound size={15} />
      {prescription.doctor?.user?.name ||
        "Doctor unavailable"}
    </p>
  </div>

  {/* Specialization */}
  <div>
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Specialization
    </p>

    <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
      {prescription.doctor?.specialization ||
        "Not available"}
    </p>
  </div>

  {/* Qualification */}
  <div>
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Qualification
    </p>

    <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
      {prescription.doctor?.qualification ||
        "Not available"}
    </p>
  </div>

  {/* Prescription Date */}
  <div>
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Prescribed
    </p>

    <p className="mt-1 flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-white">
      <CalendarDays size={15} />
      {prescription.createdAt
        ? new Date(
            prescription.createdAt
          ).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "Date unavailable"}
    </p>
  </div>

  {/* Appointment Date */}
  <div>
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Appointment
    </p>

    <p className="mt-1 flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-white">
      <CalendarDays size={15} />
      {prescription.appointment?.appointmentDate
        ? new Date(
            prescription.appointment.appointmentDate
          ).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "Not available"}
    </p>
  </div>
</div>

{/* Medicines */}
{prescription.medicines?.length > 0 && (
  <div className="mt-6">
    <p className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
      Medicines
    </p>

    <div className="space-y-3">
      {prescription.medicines.map((medicine, index) => (
        <div
          key={`${prescription._id}-${medicine._id || medicine.name || index}`}
          className="rounded-lg border border-gray-200 p-4 dark:border-gray-800"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                {medicine.name}
              </p>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {medicine.dosage} • {medicine.frequency} •{" "}
                {medicine.duration}
              </p>
            </div>

            <Pill
              size={18}
              className="shrink-0 text-blue-600 dark:text-blue-400"
            />
          </div>

          {medicine.instructions && (
            <div className="mt-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Instructions
              </p>

              <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                {medicine.instructions}
              </p>
            </div>
          )}
        </div>
      ))}
    </div>
  </div>
)}

{/* Diagnosis */}
{prescription.diagnosis && (
  <div className="mt-5 rounded-lg bg-gray-50 p-4 dark:bg-gray-900">
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Diagnosis
    </p>

    <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
      {prescription.diagnosis}
    </p>
  </div>
)}

{/* Doctor Notes */}
{prescription.notes && (
  <div className="mt-5">
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Doctor Notes
    </p>

    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
      {prescription.notes}
    </p>
  </div>
)}

{/* Download */}
<button
  onClick={() => handleDownload(prescription._id)}
  className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
>
  <Download size={16} />
  Download Prescription
</button>
              </div>
            ))}
          </div>
        )}
    </PatientPageLayout>
  );
}

export default PatientPrescriptions;