import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  FileText,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/api";

function Prescription() {
  const navigate = useNavigate();
  const { patientId } = useParams();
  const [searchParams] = useSearchParams();
const appointmentId = searchParams.get("appointmentId");

const [patient, setPatient] = useState(null);
const [loadingPatient, setLoadingPatient] = useState(true);
const [error, setError] = useState("");
const [saving, setSaving] = useState(false);
const [appointment, setAppointment] = useState(null);
const [loadingAppointment, setLoadingAppointment] = useState(true);

useEffect(() => {
  const fetchPatient = async () => {
    try {
      setLoadingPatient(true);
      setError("");

      // Patient details endpoint
      const data = await apiRequest(`/patients/${patientId}`);

      console.log("Prescription Patient Response:", data);

      setPatient(data.data?.patient || data.patient || null);
    } catch (error) {
      console.error("Prescription Patient Error:", error);
      setError(error.message || "Failed to load patient.");
    } finally {
      setLoadingPatient(false);
    }
  };

  if (patientId) {
    fetchPatient();
  }
}, [patientId]);
useEffect(() => {
  const fetchAppointment = async () => {
    if (!appointmentId) {
      setLoadingAppointment(false);
      return;
    }

    try {
      setLoadingAppointment(true);

      const data = await apiRequest(
        `/appointments/${appointmentId}`
      );

      console.log("Prescription Appointment Response:", data);

      setAppointment(
        data.data?.appointment ||
        data.appointment ||
        null
      );
    } catch (error) {
      console.error(
        "Prescription Appointment Error:",
        error
      );
      setError(error.message || "Failed to load appointment.");
    } finally {
      setLoadingAppointment(false);
    }
  };

  fetchAppointment();
}, [appointmentId]);

  const [medicines, setMedicines] = useState([
    {
      id: 1,
      name: "",
      dosage: "",
      frequency: "Once daily",
      duration: "",
      instructions: "",
    },
  ]);

  const [notes, setNotes] = useState("");
  const [diagnosis, setDiagnosis] = useState("");

  const addMedicine = () => {
    setMedicines((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: "",
        dosage: "",
        frequency: "Once daily",
        duration: "",
        instructions: "",
      },
    ]);
  };

  const removeMedicine = (id) => {
    setMedicines((prev) =>
      prev.filter((medicine) => medicine.id !== id)
    );
  };

  const updateMedicine = (id, field, value) => {
    setMedicines((prev) =>
      prev.map((medicine) =>
        medicine.id === id
          ? { ...medicine, [field]: value }
          : medicine
      )
    );
  };

 const handleSubmit = async (e) => {
  e.preventDefault();

  if (!appointmentId) {
    setError("Appointment ID is missing.");
    return;
  }

  const invalidMedicine = medicines.some(
    (medicine) =>
      !medicine.name.trim() ||
      !medicine.dosage.trim() ||
      !medicine.frequency.trim() ||
      !medicine.duration.trim()
  );

  if (invalidMedicine) {
    setError(
      "Please complete name, dosage, frequency and duration for every medicine."
    );
    return;
  }

  try {
    setSaving(true);
    setError("");

    const payload = {
      patient: patientId,
      appointment: appointmentId,
      medicines: medicines.map((medicine) => ({
        name: medicine.name.trim(),
        dosage: medicine.dosage.trim(),
        frequency: medicine.frequency.trim(),
        duration: medicine.duration.trim(),
        instructions: medicine.instructions.trim(),
      })),
      diagnosis: diagnosis.trim(),
notes: notes.trim(),
    };

    console.log("Creating Prescription:", payload);

    const data = await apiRequest("/prescriptions", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    console.log("Prescription Created:", data);

  alert("Prescription saved successfully!");
navigate(`/doctor-patients/${patientId}`);
  } catch (error) {
    console.error("Create Prescription Error:", error);
    setError(error.message || "Failed to save prescription.");
  } finally {
    setSaving(false);
  }
};
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">

        {/* Back */}
        <Link
          to={`/doctor-patients/${patientId}`}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400"
        >
          <ArrowLeft size={17} />
          Back to Patient
        </Link>

        {/* Header */}
        <div className="mb-8">

          <p className="text-sm font-semibold text-blue-600">
            PRESCRIPTION
          </p>

          <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
            Create Prescription
          </h1>

          <p className="mt-2 text-gray-500 dark:text-gray-400">
            Add medicines and instructions for your patient.
          </p>

        </div>

        <form onSubmit={handleSubmit}>

          {/* Patient Summary */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">

            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

              <div className="flex items-center gap-4">

                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
  {patient?.user?.name
    ?.split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "PT"}
</div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Patient
                  </p>

                  <h2 className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
  {patient?.user?.name || "Loading patient..."}
</h2>
                  <p className="text-sm text-gray-500">
  {patient?.dateOfBirth
    ? `${new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()} years`
    : "Age unavailable"}{" "}
  •{" "}
  {patient?.gender
    ? patient.gender.charAt(0).toUpperCase() +
      patient.gender.slice(1)
    : "Gender unavailable"}{" "}
  • Patient #{patientId}
</p>
                </div>

              </div>

             <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600 dark:bg-gray-900 dark:text-gray-300">
  <CalendarDays size={17} />
  {appointment?.appointmentDate
  ? new Date(appointment.appointmentDate).toLocaleDateString(
      "en-GB",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    )
  : "Date unavailable"}
</div>

            </div>

          </div>

          {/* Medicines */}
          <div className="mt-6 rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">

            <div className="flex flex-col justify-between gap-4 border-b border-gray-200 px-6 py-5 sm:flex-row sm:items-center dark:border-gray-800">

              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Medicines
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Add prescribed medicines and dosage.
                </p>
              </div>

              <button
                type="button"
                onClick={addMedicine}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus size={17} />
                Add Medicine
              </button>

            </div>

            <div className="space-y-5 p-6">

              {medicines.map((medicine, index) => (

                <div
                  key={medicine.id}
                  className="rounded-2xl border border-gray-200 p-5 dark:border-gray-800"
                >

                  <div className="mb-5 flex items-center justify-between">

                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      Medicine {index + 1}
                    </h3>

                    {medicines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMedicine(medicine.id)}
                        className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}

                  </div>

                  <div className="grid gap-4 md:grid-cols-2">

                    {/* Medicine Name */}
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Medicine Name
                      </label>

                      <input
                        type="text"
                        value={medicine.name}
                        onChange={(e) =>
                          updateMedicine(
                            medicine.id,
                            "name",
                            e.target.value
                          )
                        }
                        placeholder="e.g. Paracetamol"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      />
                    </div>

                    {/* Dosage */}
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Dosage
                      </label>

                      <input
                        type="text"
                        value={medicine.dosage}
                        onChange={(e) =>
                          updateMedicine(
                            medicine.id,
                            "dosage",
                            e.target.value
                          )
                        }
                        placeholder="e.g. 500mg"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      />
                    </div>

                    {/* Frequency */}
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Frequency
                      </label>

                      <select
                        value={medicine.frequency}
                        onChange={(e) =>
                          updateMedicine(
                            medicine.id,
                            "frequency",
                            e.target.value
                          )
                        }
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      >
                        <option>Once daily</option>
                        <option>Twice daily</option>
                        <option>Three times daily</option>
                        <option>Every 6 hours</option>
                        <option>Every 8 hours</option>
                        <option>As needed</option>
                      </select>
                    </div>

                    {/* Duration */}
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Duration
                      </label>

                      <input
                        type="text"
                        value={medicine.duration}
                        onChange={(e) =>
                          updateMedicine(
                            medicine.id,
                            "duration",
                            e.target.value
                          )
                        }
                        placeholder="e.g. 7 days"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      />
                    </div>

                    {/* Instructions */}
                    <div className="md:col-span-2">

                      <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Instructions
                      </label>

                      <input
                        type="text"
                        value={medicine.instructions}
                        onChange={(e) =>
                          updateMedicine(
                            medicine.id,
                            "instructions",
                            e.target.value
                          )
                        }
                        placeholder="e.g. Take after meals"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      />

                    </div>

                  </div>

                </div>

              ))}

            </div>

          </div>


          {/* Diagnosis */}
<div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">

  <div className="flex items-center gap-3">

    <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
      <FileText size={20} />
    </div>

    <div>
      <h2 className="font-semibold text-gray-900 dark:text-white">
        Diagnosis
      </h2>

      <p className="text-sm text-gray-500">
        Enter the patient's diagnosis.
      </p>
    </div>

  </div>

  <textarea
    value={diagnosis}
    onChange={(e) => setDiagnosis(e.target.value)}
    rows="3"
    placeholder="e.g. Acute bronchitis"
    className="mt-5 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
  />

</div>

          {/* Doctor Notes */}
          <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">

            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                <FileText size={20} />
              </div>

              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  Doctor's Notes
                </h2>

                <p className="text-sm text-gray-500">
                  Additional instructions for the patient.
                </p>
              </div>

            </div>

            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows="5"
              placeholder="Write additional notes..."
              className="mt-5 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />

          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

            <Link
              to={`/doctor-patients/${patientId}`}
              className="rounded-xl border border-gray-200 px-6 py-3 text-center text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
            >
              Cancel
            </Link>

            <button
  type="submit"
  disabled={saving || loadingPatient || loadingAppointment}
  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
>
  {saving ? "Saving..." : "Save Prescription"}
</button>
          </div>

        </form>
        {error && (
  <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
    {error}
  </div>
)}

      </div>
    </div>
  );
}

export default Prescription;