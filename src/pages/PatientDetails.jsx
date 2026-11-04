import { useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  HeartPulse,
  Mail,
  Phone,
  Pill,
  UserRound,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import LoadingState from "../Components/common/LoadingState";
import ErrorState from "../Components/common/ErrorState";
import { apiRequest } from "../api/api";
function PatientDetails() {
  const { id } = useParams();

 const [patient, setPatient] = useState(null);
const [visits, setVisits] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(false);
const [medicalRecords, setMedicalRecords] = useState([]);
const [showRecordForm, setShowRecordForm] = useState(false);
const [recordLoading, setRecordLoading] = useState(false);

const [recordForm, setRecordForm] = useState({
  appointment: "",
  diagnosis: "",
  symptoms: "",
  treatment: "",
  notes: "",
});
const latestVisit = visits[0];
const completedVisits = visits.filter(
  (visit) => visit.status === "completed"
);

const handleCreateMedicalRecord = async (e) => {
  e.preventDefault();

  if (!recordForm.appointment) {
    alert("Please select a completed appointment.");
    return;
  }

  if (!recordForm.diagnosis.trim()) {
    alert("Diagnosis is required.");
    return;
  }

  try {
    setRecordLoading(true);

    const response = await apiRequest("/medical-records", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        patient: id,
        appointment: recordForm.appointment,
        diagnosis: recordForm.diagnosis.trim(),
        symptoms: recordForm.symptoms.trim(),
        treatment: recordForm.treatment.trim(),
        notes: recordForm.notes.trim(),
      }),
    });

    console.log("Medical Record Created:", response);

    setRecordForm({
      appointment: "",
      diagnosis: "",
      symptoms: "",
      treatment: "",
      notes: "",
    });

    setShowRecordForm(false);

    // Refresh medical records
    const recordsResponse = await apiRequest(
      `/medical-records/patient/${id}`
    );

    const records =
      recordsResponse.data?.records ||
      recordsResponse.records ||
      [];

    setMedicalRecords(records);

    alert("Medical record created successfully.");
  } catch (error) {
    console.error("Create Medical Record Error:", error);

    alert(
      error?.message ||
        "Failed to create medical record."
    );
  } finally {
    setRecordLoading(false);
  }
};

useEffect(() => {
  const fetchPatientDetails = async () => {
    try {
      setLoading(true);
      setError(false);

      const [
  patientResponse,
  appointmentsResponse,
  medicalRecordsResponse,
] = await Promise.all([
  apiRequest(`/patients/${id}`),
  apiRequest("/appointments/doctor"),
  apiRequest(`/medical-records/patient/${id}`),
]);

      console.log("Patient Details Response:", patientResponse);
      console.log("Patient Appointments Response:", appointmentsResponse);
      console.log(
  "Patient Medical Records Response:",
  medicalRecordsResponse
);

      const patientData =
        patientResponse.data?.patient ||
        patientResponse.patient ||
        patientResponse.data;

      const appointments =
        appointmentsResponse.data?.appointments ||
        appointmentsResponse.appointments ||
        [];
        const records =
  medicalRecordsResponse.data?.records ||
  medicalRecordsResponse.records ||
  [];

      setPatient(patientData);
// setVisits(patientAppointments);
setMedicalRecords(records);

      const patientAppointments = appointments
        .filter(
          (appointment) =>
            appointment.patient?._id === id ||
            appointment.patient === id,
        )
        .sort(
          (a, b) =>
            new Date(b.appointmentDate) -
            new Date(a.appointmentDate),
        );

      setVisits(patientAppointments);
    } catch (error) {
      console.error("Failed to fetch patient details:", error);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  if (id) {
    fetchPatientDetails();
  }
}, [id]);

if (loading) {
  return <LoadingState message="Loading patient details..." />;
}

if (error || !patient) {
  return (
    <ErrorState
      title="Unable to load patient"
      message="We couldn't load this patient's details."
      onRetry={() => window.location.reload()}
    />
  );
}

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">

        {/* Back */}
        <Link
          to="/doctor-patients"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400"
        >
          <ArrowLeft size={17} />
          Back to Patients
        </Link>

        {/* Header */}
        <div className="mb-8 flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950 md:flex-row md:items-center md:justify-between">

          <div className="flex items-center gap-5">

            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              {patient.user?.name
  ?.split(" ")
  .map((name) => name[0])
  .join("")
  .slice(0, 2)
  .toUpperCase() || "PT"}
            </div>

            <div>
              <p className="text-sm font-medium text-blue-600">
                PATIENT PROFILE
              </p>

              <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {patient.user?.name || "Patient"}
              </h1>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {patient.gender || "Gender N/A"} • Blood Group{" "}
{patient.bloodGroup || "N/A"}
              </p>
            </div>

          </div>

          <Link
  to={
    latestVisit
      ? `/prescription/${id}?appointmentId=${latestVisit._id}`
      : "#"
  }
  onClick={(e) => {
    if (!latestVisit) {
      e.preventDefault();
      alert("No appointment found for this patient.");
    }
  }}
  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
>
  <Pill size={18} />
  Write Prescription
</Link>

        </div>

        {/* Main */}
        <div className="grid gap-6 lg:grid-cols-3">

          {/* Contact */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">

            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Personal Information
            </h2>

            <div className="mt-6 space-y-5">
<Info
  icon={Phone}
  title="Phone"
  value={patient.phone || "Not available"}
/>

<Info
  icon={Mail}
  title="Email"
  value={patient.user?.email || "Not available"}
/>

<Info
  icon={UserRound}
  title="Gender"
  value={patient.gender || "Not available"}
/>

<Info
  icon={HeartPulse}
  title="Blood Group"
  value={patient.bloodGroup || "Not available"}
/>

<Info
  icon={Activity}
  title="Address"
  value={patient.address || "Not available"}
/>
            </div>

          </div>

          {/* Vitals */}
          <div className="lg:col-span-2">

            <div className="grid gap-4 sm:grid-cols-3">

              <VitalCard
  title="Blood Pressure"
  value="Not recorded"
  icon={HeartPulse}
/>

<VitalCard
  title="Heart Rate"
  value="Not recorded"
  icon={Activity}
/>

<VitalCard
  title="Weight"
  value="Not recorded"
  icon={UserRound}
/>
            </div>

            {/* Medical Info */}
            <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">

              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Medical Information
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">

                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">
                    Current Condition
                  </p>

           <p className="mt-1 font-semibold text-gray-900 dark:text-white">
  {medicalRecords[0]?.diagnosis ||
    latestVisit?.reason ||
    "No condition recorded"}
</p>          </div>

                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">
                    Allergies
                  </p>

                  <p className="mt-1 font-semibold text-red-600">
                    {patient.allergies?.length
  ? patient.allergies.join(", ")
  : "No allergies recorded"}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">
                    Last Visit
                  </p>

                  <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                    {latestVisit?.appointmentDate
  ? new Date(latestVisit.appointmentDate).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  : "No visit recorded"}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">
                    Next Appointment
                  </p>

                  <p className="mt-1 font-semibold text-blue-600">
                    {visits.find(
  (visit) =>
    visit.status !== "completed" &&
    visit.status !== "cancelled" &&
    new Date(visit.appointmentDate) > new Date(),
)?.appointmentDate
  ? new Date(
      visits.find(
        (visit) =>
          visit.status !== "completed" &&
          visit.status !== "cancelled" &&
          new Date(visit.appointmentDate) > new Date(),
      ).appointmentDate,
    ).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  : "No upcoming appointment"}
                  </p>
                </div>

              </div>

            </div>

          </div>

        </div>

        {/* Visit History */}
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">

          <div className="border-b border-gray-200 px-6 py-5 dark:border-gray-800">

            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Visit History
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Previous appointments and consultations.
            </p>

          </div>

          <div className="divide-y divide-gray-200 dark:divide-gray-800">

            {visits.map((visit) => (

              <div
                key={visit._id}
                className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
              >

                <div className="flex items-center gap-4">

                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                    <CalendarDays size={20} />
                  </div>

                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {visit.reason}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {new Date(visit.appointmentDate).toLocaleDateString("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})}{" "}
•{" "}
{visit.doctor?.user?.name || "Doctor"}
                    </p>
                  </div>

                </div>

                <span className="w-fit rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  {visit.status}
                </span>

              </div>

            ))}

          </div>

        </div>
        {/* Medical Records */}
<div className="mt-6 rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">

  <div className="border-b border-gray-200 px-6 py-5 dark:border-gray-800">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
  <div>
    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
      Medical Records
    </h2>

    <p className="mt-1 text-sm text-gray-500">
      Medical history and treatment records.
    </p>
  </div>

  <button
    type="button"
    onClick={() => setShowRecordForm((prev) => !prev)}
    className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
  >
    {showRecordForm ? "Cancel" : "Add Medical Record"}
  </button>
</div>

    <p className="mt-1 text-sm text-gray-500">
      Medical history and treatment records.
    </p>
  </div>
{showRecordForm && (
  <form
    onSubmit={handleCreateMedicalRecord}
    className="border-b border-gray-200 p-6 dark:border-gray-800"
  >
    <div className="grid gap-5 md:grid-cols-2">

      {/* Appointment */}
      <div className="md:col-span-2">
        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Completed Appointment
        </label>

        <select
          value={recordForm.appointment}
          onChange={(e) =>
            setRecordForm({
              ...recordForm,
              appointment: e.target.value,
            })
          }
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          required
        >
          <option value="">
            Select completed appointment
          </option>

          {completedVisits.map((visit) => (
            <option key={visit._id} value={visit._id}>
              {new Date(visit.appointmentDate).toLocaleDateString(
                "en-GB",
                {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                }
              )}{" "}
              — {visit.reason || "Consultation"}
            </option>
          ))}
        </select>

        {completedVisits.length === 0 && (
          <p className="mt-2 text-xs text-amber-600">
            No completed appointments are available for creating a medical record.
          </p>
        )}
      </div>

      {/* Diagnosis */}
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Diagnosis
        </label>

        <input
          type="text"
          value={recordForm.diagnosis}
          onChange={(e) =>
            setRecordForm({
              ...recordForm,
              diagnosis: e.target.value,
            })
          }
          placeholder="Enter diagnosis"
          maxLength={500}
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          required
        />
      </div>

      {/* Symptoms */}
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Symptoms
        </label>

        <input
          type="text"
          value={recordForm.symptoms}
          onChange={(e) =>
            setRecordForm({
              ...recordForm,
              symptoms: e.target.value,
            })
          }
          placeholder="Enter symptoms"
          maxLength={1000}
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
      </div>

      {/* Treatment */}
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Treatment
        </label>

        <textarea
          value={recordForm.treatment}
          onChange={(e) =>
            setRecordForm({
              ...recordForm,
              treatment: e.target.value,
            })
          }
          placeholder="Enter treatment"
          maxLength={2000}
          rows={4}
          className="w-full resize-none rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
      </div>

      {/* Notes */}
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Doctor Notes
        </label>

        <textarea
          value={recordForm.notes}
          onChange={(e) =>
            setRecordForm({
              ...recordForm,
              notes: e.target.value,
            })
          }
          placeholder="Add follow-up notes or additional information"
          maxLength={2000}
          rows={4}
          className="w-full resize-none rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
      </div>

    </div>

    <div className="mt-5 flex justify-end">
      <button
        type="submit"
        disabled={recordLoading || completedVisits.length === 0}
        className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {recordLoading ? "Creating..." : "Create Medical Record"}
      </button>
    </div>
  </form>
)}
  <div className="divide-y divide-gray-200 dark:divide-gray-800">

    {medicalRecords.length === 0 ? (
      <div className="px-6 py-8 text-center text-sm text-gray-500">
        No medical records found for this patient.
      </div>
    ) : (
      medicalRecords.map((record) => (
        <div key={record._id} className="px-6 py-5">

          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">

            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {record.diagnosis || "Medical Record"}
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                {record.createdAt
                  ? new Date(record.createdAt).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                  : "Date unavailable"}
              </p>
            </div>

            <span className="w-fit rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
              {record.appointment?.status || "Recorded"}
            </span>

          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">

            <div>
              <p className="text-xs text-gray-500">
                Symptoms
              </p>

              <p className="mt-1 text-sm text-gray-900 dark:text-gray-200">
                {record.symptoms || "Not recorded"}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">
                Treatment
              </p>

              <p className="mt-1 text-sm text-gray-900 dark:text-gray-200">
                {record.treatment || "Not recorded"}
              </p>
            </div>

          </div>

          {record.notes && (
            <div className="mt-4 rounded-xl bg-gray-50 p-4 dark:bg-gray-900">

              <p className="text-xs text-gray-500">
                Doctor Notes
              </p>

              <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                {record.notes}
              </p>

            </div>
          )}

        </div>
      ))
    )}

  </div>
</div>
      </div>
    </div>
  );
}

function Info({ icon: Icon, title, value }) {
  return (
    <div className="flex items-center gap-3">

      <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
        <Icon size={17} />
      </div>

      <div>
        <p className="text-xs text-gray-500">
          {title}
        </p>

        <p className="text-sm font-medium text-gray-900 dark:text-white">
          {value}
        </p>
      </div>

    </div>
  );
}

function VitalCard({ title, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">

      <div className="flex items-center gap-3">

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
          <Icon size={20} />
        </div>

        <div>
          <p className="text-xs text-gray-500">
            {title}
          </p>

          <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>
        </div>

      </div>

    </div>
  );
}

export default PatientDetails;