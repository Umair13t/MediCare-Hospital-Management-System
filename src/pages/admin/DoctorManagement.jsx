
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Eye,
  LoaderCircle,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
    UserRound,
  UserX,
  UserCheck,
  X,
} from "lucide-react";

import { apiRequest } from "../../api/api";

const initialForm = {
  name: "",
  email: "",
  password: "",
  department: "",
  specialization: "",
  qualification: "",
  experience: "",
  licenseNumber: "",
  consultationFee: "",
  bio: "",
  image: "",
  isFeatured: false,
  available: true,
};

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

const labelClass =
  "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

function getMessage(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

function getDepartments(response) {
  const candidates = [
    response?.data?.departments,
    response?.departments,
    response?.data,
  ];

  return candidates.find(Array.isArray) || [];
}

function getDoctors(response) {
  const candidates = [
    response?.data?.doctors,
    response?.doctors,
    response?.data,
  ];

  return candidates.find(Array.isArray) || [];
}

function getDoctorName(doctor) {
  return doctor?.user?.name || "Unnamed Doctor";
}

function getDoctorStatus(doctor) {
  if (doctor?.user?.status !== "active") return "Inactive";
  if (doctor?.available === false) return "Unavailable";
  return "Active";
}

function StatusPill({ doctor }) {
  const status = getDoctorStatus(doctor);

  const styles = {
    Active:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
    Inactive:
      "bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400",
    Unavailable:
      "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function DoctorManagement() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionId, setActionId] = useState("");
  const [actionError, setActionError] = useState("");
  const [confirmDoctor, setConfirmDoctor] = useState(null);

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");
    setActionError("");

    try {
      const [doctorResponse, departmentResponse] = await Promise.all([
        apiRequest("/doctors"),
        apiRequest("/departments"),
      ]);

      if (doctorResponse?.success === false) {
        throw new Error(
          doctorResponse.message || "Unable to load doctors."
        );
      }

      if (departmentResponse?.success === false) {
        throw new Error(
          departmentResponse.message || "Unable to load departments."
        );
      }

      setDoctors(getDoctors(doctorResponse));
      setDepartments(getDepartments(departmentResponse));
    } catch (err) {
      setError(getMessage(err, "Unable to load doctor management data."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();

    return doctors.filter((doctor) => {
      const name = getDoctorName(doctor).toLowerCase();
      const email = (doctor?.user?.email || "").toLowerCase();
      const specialization = (doctor?.specialization || "").toLowerCase();
      const department = (
        typeof doctor?.department === "object"
          ? doctor.department?.name
          : ""
      )?.toLowerCase() || "";
      const license = (doctor?.licenseNumber || "").toLowerCase();

      const matchesSearch =
        !query ||
        [name, email, specialization, department, license].some((value) =>
          value.includes(query)
        );

      const status = getDoctorStatus(doctor);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && status === "Active") ||
        (statusFilter === "inactive" && status === "Inactive") ||
        (statusFilter === "unavailable" && status === "Unavailable");

      return matchesSearch && matchesStatus;
    });
  }, [doctors, search, statusFilter]);

  const activeCount = doctors.filter(
    (doctor) => doctor?.user?.status !== "inactive"
  ).length;

  const inactiveCount = doctors.filter(
    (doctor) => doctor?.user?.status === "inactive"
  ).length;

  const updateForm = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const openCreateForm = () => {
    setForm(initialForm);
    setFormError("");
    setSuccessMessage("");
    setShowForm(true);
  };

  const createDoctor = async (event) => {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    if (!form.department) {
      setFormError("Please select a department.");
      return;
    }

    const experience = Number(form.experience || 0);
    const consultationFee = Number(form.consultationFee || 0);

    if (
      !Number.isFinite(experience) ||
      experience < 0 ||
      !Number.isFinite(consultationFee) ||
      consultationFee < 0
    ) {
      setFormError("Experience and consultation fee must be valid non-negative numbers.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        department: form.department,
        specialization: form.specialization.trim(),
        qualification: form.qualification.trim(),
        experience,
        licenseNumber: form.licenseNumber.trim(),
        consultationFee,
        bio: form.bio.trim(),
        image: form.image.trim(),
        isFeatured: form.isFeatured,
        available: form.available,
      };

      const response = await apiRequest("/doctors", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (response?.success === false) {
        throw new Error(response.message || "Doctor could not be created.");
      }

      setShowForm(false);
      setForm(initialForm);
      setSuccessMessage(
        response?.message || "Doctor created successfully."
      );

      await fetchData(true);
    } catch (err) {
      setFormError(getMessage(err, "Unable to create doctor."));
    } finally {
      setSaving(false);
    }
  };

  const viewDoctor = async (doctorId) => {
    setSelectedDoctor(null);
    setDetailLoading(true);
    setActionError("");

    try {
      const response = await apiRequest(`/doctors/${doctorId}`);

      if (response?.success === false) {
        throw new Error(response.message || "Unable to load doctor profile.");
      }

      const doctor = response?.data?.doctor || response?.doctor;

      if (!doctor) {
        throw new Error("Doctor profile was not returned by the server.");
      }

      setSelectedDoctor(doctor);
    } catch (err) {
      setActionError(getMessage(err, "Unable to load doctor profile."));
    } finally {
      setDetailLoading(false);
    }
  };

  const deactivateDoctor = async () => {
    if (!confirmDoctor?._id) return;

    setActionId(confirmDoctor._id);
    setActionError("");

    try {
      const response = await apiRequest(`/doctors/${confirmDoctor._id}`, {
        method: "DELETE",
      });

      if (response?.success === false) {
        throw new Error(response.message || "Unable to deactivate doctor.");
      }

      setConfirmDoctor(null);
      setSelectedDoctor(null);
      setSuccessMessage(
        response?.message ||
          "Doctor deactivated. Existing clinical history is preserved."
      );

      await fetchData(true);
    } catch (err) {
      setActionError(getMessage(err, "Unable to deactivate doctor."));
    } finally {
      setActionId("");
    }
  };


  
  const activateDoctor = async (doctor) => {
    if (!doctor?._id) return;

    setActionId(doctor._id);
    setActionError("");
    setSuccessMessage("");

    try {
      const response = await apiRequest(
        `/doctors/${doctor._id}/activate`,
        {
          method: "PATCH",
        }
      );

      if (response?.success === false) {
        throw new Error(
          response.message || "Unable to activate doctor."
        );
      }

      setSuccessMessage(
        response?.message || "Doctor account activated successfully."
      );

      await fetchData(true);
    } catch (err) {
      setActionError(
        getMessage(err, "Unable to activate doctor.")
      );
    } finally {
      setActionId("");
    }
  };
  const toggleFeatured = async (doctor) => {
  if (!doctor?._id || actionId) return;

  const nextFeatured = !Boolean(doctor.isFeatured);

  setActionId(doctor._id);
  setActionError("");
  setSuccessMessage("");

  try {
    const response = await apiRequest(
      `/doctors/${doctor._id}/featured`,
      {
        method: "PATCH",
        body: JSON.stringify({
          isFeatured: nextFeatured,
        }),
      }
    );

    if (response?.success !== true) {
      throw new Error(
        response?.message || "Unable to update featured status."
      );
    }

    setDoctors((current) =>
      current.map((item) =>
        item._id === doctor._id
          ? {
              ...item,
              isFeatured:
                response?.data?.isFeatured ?? nextFeatured,
            }
          : item
      )
    );

    setSuccessMessage(
      response.message ||
        (nextFeatured
          ? "Doctor added to featured list."
          : "Doctor removed from featured list.")
    );
  } catch (err) {
    setActionError(
      getMessage(err, "Unable to update featured status.")
    );
  } finally {
    setActionId("");
  }
};


  
  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-blue-600 p-3 text-white shadow-lg shadow-blue-600/20">
              <Stethoscope size={25} />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
                MediCare Administration
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
                Doctor Management
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Manage medical staff, professional profiles and account access.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <Plus size={17} />
              Add Doctor
            </button>
          </div>
        </header>

        {successMessage && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <p className="flex-1">{successMessage}</p>
            <button
              type="button"
              aria-label="Dismiss success message"
              onClick={() => setSuccessMessage("")}
            >
              <X size={17} />
            </button>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
          >
            {actionError}
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Total Doctors
              </span>
              <Stethoscope size={20} className="text-blue-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">
              {loading ? "—" : doctors.length.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Doctor profiles in the database
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Active Accounts
              </span>
              <Activity size={20} className="text-emerald-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">
              {loading ? "—" : activeCount.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Accounts not marked inactive
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Inactive Accounts
              </span>
              <UserX size={20} className="text-rose-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">
              {loading ? "—" : inactiveCount.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Deactivated doctor accounts
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-5 dark:border-gray-800 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Medical Staff Directory
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Search doctor profiles and manage account access.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative sm:min-w-64">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  aria-label="Search doctors"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Name, email, department..."
                  className={`${inputClass} pl-9`}
                />
              </div>

              <select
                aria-label="Filter doctors by status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className={`${inputClass} sm:w-44`}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-14 text-center">
              <LoaderCircle
                size={30}
                className="mx-auto animate-spin text-blue-600"
              />
              <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                Loading doctor directory...
              </p>
            </div>
          ) : error ? (
            <div className="p-10 text-center">
              <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
                {error}
              </p>
              <button
                type="button"
                onClick={() => fetchData()}
                className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Try again
              </button>
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="p-12 text-center">
              <UserRound
                size={32}
                className="mx-auto text-gray-400"
              />
              <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
                No doctors found
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Try another search or add a doctor to the directory.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 dark:bg-gray-800/70 dark:text-gray-400">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Doctor</th>
                      <th className="px-5 py-4 font-semibold">Specialization</th>
                      <th className="px-5 py-4 font-semibold">Department</th>
                      <th className="px-5 py-4 font-semibold">License</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
<th className="px-5 py-4 font-semibold">Featured</th>
<th className="px-5 py-4 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {filteredDoctors.map((doctor) => (
                      <tr
                        key={doctor._id}
                        className="transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                              {getDoctorName(doctor).charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 dark:text-white">
                                {getDoctorName(doctor)}
                              </p>
                              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                {doctor?.user?.email || "Email unavailable"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                          {doctor.specialization || "—"}
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                          {doctor?.department?.name || "—"}
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-gray-600 dark:text-gray-400">
                          {doctor.licenseNumber || "—"}
                        </td>
                        <td className="px-5 py-4">
  <StatusPill doctor={doctor} />
</td>

<td className="px-5 py-4">
  <button
    type="button"
    onClick={() => toggleFeatured(doctor)}
    disabled={Boolean(actionId)}
    aria-pressed={Boolean(doctor.isFeatured)}
    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
      doctor.isFeatured
        ? "bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-300"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
    }`}
  >
    {actionId === doctor._id ? (
      <LoaderCircle size={14} className="animate-spin" />
    ) : null}

    {doctor.isFeatured ? "Featured" : "Not Featured"}
  </button>
</td>

<td className="px-5 py-4">
  <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              title="View doctor profile"
                              aria-label={`View ${getDoctorName(doctor)}`}
                              onClick={() => viewDoctor(doctor._id)}
                              className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-blue-900/20"
                            >
                              <Eye size={16} />
                            </button>

                            
{doctor?.user?.status === "inactive" ? (
  <button
    type="button"
    title="Activate doctor"
    aria-label={`Activate ${getDoctorName(doctor)}`}
    onClick={() => activateDoctor(doctor)}
    disabled={Boolean(actionId)}
    className="rounded-lg border border-emerald-200 p-2 text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
  >
    {actionId === doctor._id ? (
      <LoaderCircle size={16} className="animate-spin" />
    ) : (
      <UserCheck size={16} />
    )}
  </button>
) : (
  <button
    type="button"
    title="Deactivate doctor"
    aria-label={`Deactivate ${getDoctorName(doctor)}`}
    onClick={() => setConfirmDoctor(doctor)}
    disabled={Boolean(actionId)}
    className="rounded-lg border border-rose-200 p-2 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:hover:bg-rose-950/30"
  >
    {actionId === doctor._id ? (
      <LoaderCircle size={16} className="animate-spin" />
    ) : (
      <UserX size={16} />
    )}
  </button>
)}

                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-gray-100 px-5 py-4 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                Showing {filteredDoctors.length} of {doctors.length} doctor profiles
              </div>
            </>
          )}
        </section>
      </div>

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-doctor-title"
            className="my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <div>
                <h2
                  id="add-doctor-title"
                  className="text-xl font-bold text-gray-900 dark:text-white"
                >
                  Register New Doctor
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Create a doctor login and professional profile.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowForm(false)}
                aria-label="Close form"
                className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={createDoctor} className="space-y-6 p-5 sm:p-6">
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  {formError}
                </div>
              )}

              <div>
                <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                  <UserRound size={17} className="text-blue-600" />
                  Account Information
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="doctor-name">
                      Full name *
                    </label>
                    <input
                      id="doctor-name"
                      name="name"
                      value={form.name}
                      onChange={updateForm}
                      className={inputClass}
                      placeholder="Doctor's full name"
                      autoComplete="name"
                      maxLength={100}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="doctor-email">
                      Email address *
                    </label>
                    <input
                      id="doctor-email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={updateForm}
                      className={inputClass}
                      placeholder="doctor@hospital.com"
                      autoComplete="email"
                      maxLength={254}
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass} htmlFor="doctor-password">
                      Initial password *
                    </label>
                    <input
                      id="doctor-password"
                      name="password"
                      type="password"
                      value={form.password}
                      onChange={updateForm}
                      className={inputClass}
                      placeholder="Set a temporary password"
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />
                    <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                      Use a strong temporary password and share it securely.
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-5 dark:border-gray-800">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                  <ShieldCheck size={17} className="text-blue-600" />
                  Professional Credentials
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="doctor-department">
                      Department *
                    </label>
                    <select
                      id="doctor-department"
                      name="department"
                      value={form.department}
                      onChange={updateForm}
                      className={inputClass}
                      required
                    >
                      <option value="">Select department</option>
                      {departments
                        .filter((department) => department?.status === "active")
                        .map((department) => (
                          <option key={department._id} value={department._id}>
                            {department.name}
                          </option>
                        ))}
                    </select>

                    {departments.filter(
                      (department) => department?.status === "active"
                    ).length === 0 && (
                      <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
                        No active departments returned. Create or activate a department first.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="doctor-specialization">
                      Specialization *
                    </label>
                    <input
                      id="doctor-specialization"
                      name="specialization"
                      value={form.specialization}
                      onChange={updateForm}
                      className={inputClass}
                      placeholder="e.g. Cardiology"
                      maxLength={120}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="doctor-qualification">
                      Qualification *
                    </label>
                    <input
                      id="doctor-qualification"
                      name="qualification"
                      value={form.qualification}
                      onChange={updateForm}
                      className={inputClass}
                      placeholder="e.g. MBBS, FCPS"
                      maxLength={150}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="doctor-license">
                      License number *
                    </label>
                    <input
                      id="doctor-license"
                      name="licenseNumber"
                      value={form.licenseNumber}
                      onChange={updateForm}
                      className={inputClass}
                      placeholder="Professional license ID"
                      maxLength={100}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="doctor-experience">
                      Experience (years)
                    </label>
                    <input
                      id="doctor-experience"
                      name="experience"
                      type="number"
                      min="0"
                      max="80"
                      step="1"
                      value={form.experience}
                      onChange={updateForm}
                      className={inputClass}
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="doctor-fee">
                      Consultation fee
                    </label>
                    <input
                      id="doctor-fee"
                      name="consultationFee"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.consultationFee}
                      onChange={updateForm}
                      className={inputClass}
                      placeholder="0"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass} htmlFor="doctor-bio">
                      Professional bio
                    </label>
                    <textarea
                      id="doctor-bio"
                      name="bio"
                      rows={3}
                      maxLength={2000}
                      value={form.bio}
                      onChange={updateForm}
                      className={inputClass}
                      placeholder="Professional background and clinical expertise..."
                    />
                  </div>

                  <div className="sm:col-span-2">
  <label className={labelClass} htmlFor="doctor-image">
    Doctor Image URL
  </label>

  <input
    id="doctor-image"
    name="image"
    type="url"
    value={form.image}
    onChange={updateForm}
    className={inputClass}
    placeholder="https://example.com/doctor-photo.jpg"
    maxLength={500}
  />

  <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
    Enter a direct, publicly accessible image URL. Leave empty if no photo is available.
  </p>

  {form.image.trim() && (
    <div className="mt-3 flex items-center gap-3">
      <img
        src={form.image}
        alt="Doctor preview"
        className="h-20 w-20 rounded-xl border border-gray-200 object-cover dark:border-gray-700"
        onError={(event) => {
          event.currentTarget.style.visibility = "hidden";
        }}
      />
      <span className="text-xs text-gray-500 dark:text-gray-400">
        Image preview
      </span>
    </div>
  )}
</div>

<label className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900 dark:bg-blue-950/20 sm:col-span-2">
  <input
    type="checkbox"
    name="isFeatured"
    checked={form.isFeatured}
    onChange={updateForm}
    className="mt-0.5 h-4 w-4 accent-blue-600"
  />

  <span>
    <span className="block text-sm font-semibold text-gray-900 dark:text-white">
      Show on Home & Public Doctors Page
    </span>
    <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">
      Select only for senior doctors you want visitors to see without login. New doctors remain hidden by default.
    </span>
  </span>
</label>

                  <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-700 sm:col-span-2">
                    <input
                      type="checkbox"
                      name="available"
                      checked={form.available}
                      onChange={updateForm}
                      className="mt-0.5 h-4 w-4 accent-blue-600"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-gray-900 dark:text-white">
                        Available for appointments
                      </span>
                      <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">
                        Controls the doctor's availability flag, not the account's authentication status.
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 dark:border-gray-800 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || departments.filter(
                    (department) => department?.status === "active"
                  ).length === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Creating doctor...
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      Create Doctor Account
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {(selectedDoctor || detailLoading) && (
        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-gray-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="doctor-profile-title"
            className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="flex items-center justify-between border-b border-gray-100 p-5 dark:border-gray-800">
              <div>
                <h2
                  id="doctor-profile-title"
                  className="text-xl font-bold text-gray-900 dark:text-white"
                >
                  Doctor Profile
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Professional and account details
                </p>
              </div>
              <button
                type="button"
                aria-label="Close doctor profile"
                onClick={() => setSelectedDoctor(null)}
                className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X size={20} />
              </button>
            </div>

            {detailLoading ? (
              <div className="p-12 text-center">
                <LoaderCircle
                  size={28}
                  className="mx-auto animate-spin text-blue-600"
                />
                <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                  Loading doctor profile...
                </p>
              </div>
            ) : selectedDoctor && (
              <div className="space-y-6 p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-2xl font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                    {getDoctorName(selectedDoctor).charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      {getDoctorName(selectedDoctor)}
                    </h3>
                    <p className="mt-1 break-all text-sm text-gray-500 dark:text-gray-400">
                      {selectedDoctor?.user?.email || "Email unavailable"}
                    </p>
                    <div className="mt-2">
                      <StatusPill doctor={selectedDoctor} />
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    ["Specialization", selectedDoctor.specialization],
                    ["Qualification", selectedDoctor.qualification],
                    ["License number", selectedDoctor.licenseNumber],
                    ["Department", selectedDoctor?.department?.name],
                    ["Experience", `${selectedDoctor.experience ?? 0} years`],
                    [
                      "Consultation fee",
                      selectedDoctor.consultationFee == null
                        ? "—"
                        : selectedDoctor.consultationFee.toLocaleString(),
                    ],
                    ["Phone", selectedDoctor?.user?.phone],
                    ["Account role", selectedDoctor?.user?.role],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-gray-100 p-4 dark:border-gray-800"
                    >
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        {label}
                      </p>
                      <p className="mt-1 break-words text-sm font-semibold text-gray-900 dark:text-white">
                        {value || "—"}
                      </p>
                    </div>
                  ))}
                </div>

                {selectedDoctor.bio && (
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                      Professional Bio
                    </h4>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600 dark:text-gray-300">
                      {selectedDoctor.bio}
                    </p>
                  </div>
                )}

                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
                  <p className="text-sm font-semibold text-blue-900 dark:text-blue-300">
                    Doctor clinical history
                  </p>
                  <p className="mt-1 text-sm leading-6 text-blue-800/80 dark:text-blue-200/80">
                    This panel currently displays the doctor's profile only. Appointment history, medical records and prescriptions will be connected in the next stage.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {confirmDoctor && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="deactivate-title"
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400">
              <UserX size={23} />
            </div>
            <h2
              id="deactivate-title"
              className="mt-4 text-lg font-bold text-gray-900 dark:text-white"
            >
              Deactivate this doctor?
            </h2>
            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
              The account for{" "}
              <strong>{getDoctorName(confirmDoctor)}</strong> will be marked
              inactive using the current backend endpoint. This is not permanent
              deletion, and this action does not verify or cancel existing appointments.
            </p>

            {actionError && (
              <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
                {actionError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={Boolean(actionId)}
                onClick={() => {
                  setConfirmDoctor(null);
                  setActionError("");
                }}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(actionId)}
                onClick={deactivateDoctor}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {actionId ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <UserX size={16} />
                )}
                Confirm Deactivation
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default DoctorManagement;
