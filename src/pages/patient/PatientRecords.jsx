import {
  FileText,
  Download,
  Eye,
  CalendarDays,
} from "lucide-react";

import { useEffect, useState } from "react";
import { apiRequest } from "../../api/api";


import PatientPageLayout from "../../Components/dashboard/PatientPageLayout";
import LoadingState from "../../Components/common/LoadingState";
import ErrorState from "../../Components/common/ErrorState";
import EmptyState from "../../Components/common/EmptyState";

function PatientRecords() {
 const [loading, setLoading] = useState(true);
const [error, setError] = useState(false);
const [records, setRecords] = useState([]);
const [selectedRecord, setSelectedRecord] = useState(null);
const fetchRecords = async () => {
  try {
    setLoading(true);
    setError(false);

    const data = await apiRequest("/medical-records/my");

    console.log("Patient Medical Records Response:", data);

    setRecords(
      data.data?.records ||
        data.records ||
        []
    );
  } catch (error) {
    console.error("Failed to fetch medical records:", error);
    setError(true);
  } finally {
    setLoading(false);
  }
};
const handleDownload = async (recordId) => {
  try {
    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/medical-records/${recordId}/pdf`,
      {
        method: "GET",
        credentials: "include",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to download medical record");
    }

    const blob = await response.blob();

    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `medical-record-${recordId}.pdf`;

    document.body.appendChild(link);
    link.click();

    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Medical record PDF download failed:", error);
  }
};

useEffect(() => {
  fetchRecords();
}, []);

  return (
    <PatientPageLayout title="Medical Records">

      {/* Header */}
      <div className="mb-8">
        <p className="text-sm font-semibold text-blue-600">
          HEALTH RECORDS
        </p>

        <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
          Medical Records
        </h1>

        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Access your medical reports, tests and health documents.
        </p>
      </div>

      {/* Loading State */}
      {loading && (
        <LoadingState message="Loading medical records..." />
      )}

      {/* Error State */}
      {error && !loading && (
        <ErrorState
          title="Unable to load medical records"
          message="We couldn't load your medical records. Please try again."
          onRetry={fetchRecords}
        />
      )}

      {/* Empty State */}
      {!loading && !error && records.length === 0 && (
        <EmptyState
          title="No medical records"
          message="Your medical records will appear here."
        />
      )}

      {/* Records */}
      {!loading && !error && records.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">

          <div className="divide-y divide-gray-200 dark:divide-gray-800">

            {records.map((record) => (
              <div
               key={record._id}
                className="flex flex-col justify-between gap-5 p-6 transition hover:bg-gray-50 dark:hover:bg-gray-900 md:flex-row md:items-center"
              >

                {/* Record Information */}
                <div className="flex items-center gap-4">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                    <FileText size={24} />
                  </div>

                  <div>
                    <h2 className="font-semibold text-gray-900 dark:text-white">
                      {record.diagnosis || "Medical Record"}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
  {record.doctor?.specialization || "Not recorded"} •{" "}
  {record.doctor?.user?.name || "Not recorded"}
</p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                      <CalendarDays size={14} />
                      {new Date(record.createdAt).toLocaleDateString("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})}
                    </p>
                  </div>

                </div>

                {/* Actions */}
                <div className="flex gap-3">

                <button
  onClick={() => setSelectedRecord(record)}
  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
>
  <Eye size={16} />
  View
</button>

                  <button
  onClick={() => handleDownload(record._id)}
  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
>
  <Download size={16} />
  Download
</button>

                </div>

              </div>
            ))}

          </div>
        </div>
      )}

      {selectedRecord && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-950">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">
            MEDICAL RECORD
          </p>

          <h2 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
            {selectedRecord.diagnosis || "Medical Record"}
          </h2>
        </div>

        <button
          onClick={() => setSelectedRecord(null)}
          className="rounded-lg px-3 py-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>

      {/* Doctor */}
      <div className="mt-6 rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
        <h3 className="font-semibold text-gray-900 dark:text-white">
          Doctor Information
        </h3>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs text-gray-500">Doctor</p>
            <p className="font-medium text-gray-900 dark:text-white">
              {selectedRecord.doctor?.user?.name || "N/A"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Specialization</p>
            <p className="font-medium text-gray-900 dark:text-white">
              {selectedRecord.doctor?.specialization || "N/A"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Qualification</p>
            <p className="font-medium text-gray-900 dark:text-white">
              {selectedRecord.doctor?.qualification || "N/A"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Experience</p>
            <p className="font-medium text-gray-900 dark:text-white">
              {selectedRecord.doctor?.experience
                ? `${selectedRecord.doctor.experience} years`
                : "N/A"}
            </p>
          </div>
        </div>
      </div>

      {/* Medical Information */}
      <div className="mt-5 space-y-4">

        <div>
          <p className="text-sm font-semibold text-gray-500">
            Symptoms
          </p>
          <p className="mt-1 text-gray-900 dark:text-gray-200">
            {selectedRecord.symptoms || "No symptoms recorded."}
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-500">
            Treatment
          </p>
          <p className="mt-1 text-gray-900 dark:text-gray-200">
            {selectedRecord.treatment || "No treatment recorded."}
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-500">
            Notes
          </p>
          <p className="mt-1 text-gray-900 dark:text-gray-200">
            {selectedRecord.notes || "No notes available."}
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-500">
            Record Date
          </p>
          <p className="mt-1 flex items-center gap-2 text-gray-900 dark:text-gray-200">
            <CalendarDays size={16} />
            {new Date(selectedRecord.createdAt).toLocaleDateString(
              "en-GB",
              {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }
            )}
          </p>
        </div>

      </div>

      {/* Close */}
      <div className="mt-6 flex justify-end">
        <button
          onClick={() => setSelectedRecord(null)}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Close
        </button>
      </div>

    </div>
  </div>
)}

    </PatientPageLayout>
  );
}

export default PatientRecords;