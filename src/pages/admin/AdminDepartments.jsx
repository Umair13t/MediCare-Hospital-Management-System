import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  LoaderCircle,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  Search,
  Stethoscope,
  X,
  XCircle,
} from "lucide-react";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest } from "../../api/api";

const PAGE_SIZE = 10;

const initialForm = { name: "", description: "" };

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatDate = (value) => {
  const d = toDate(value);
  if (!d) return "Not recorded";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const pickArray = (response, key) =>
  [response?.data?.[key], response?.[key], response?.data].find(Array.isArray) || [];

const statusOf = (department) => (department?.status === "inactive" ? "inactive" : "active");

const STATUS = {
  active: {
    label: "Active",
    icon: CheckCircle2,
    badge: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  },
  inactive: {
    label: "Inactive",
    icon: XCircle,
    badge: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
};

const SORTS = [
  { value: "name", label: "Name A–Z" },
  { value: "newest", label: "Newest first" },
  { value: "doctors", label: "Most doctors" },
];

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-gray-950";

const fieldClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

function StatusBadge({ status }) {
  const config = STATUS[status] || STATUS.active;
  const Icon = config.icon;
  return (
    <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${config.badge}`}>
      <Icon size={12} aria-hidden="true" />
      {config.label}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function DepartmentManagement() {
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [confirmTarget, setConfirmTarget] = useState(null); // { department, activate }
  const [actionId, setActionId] = useState(null);
  const [toast, setToast] = useState(null);

  const nameRef = useRef(null);

  /* ------------------------------ data ------------------------------ */

  const fetchData = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const [departmentResponse, doctorResponse] = await Promise.all([
        apiRequest("/departments/admin/all"),
        apiRequest("/doctors"),
      ]);

      if (departmentResponse?.success === false || doctorResponse?.success === false) {
        throw new Error(
          departmentResponse?.message || doctorResponse?.message || "Unable to load department data."
        );
      }

      setDepartments(pickArray(departmentResponse, "departments"));
      setDoctors(pickArray(doctorResponse, "doctors"));
      setLastUpdated(new Date());
    } catch (err) {
      setError(err?.message || "Unable to load department data. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, sort]);

  useEffect(() => {
    if (showForm) nameRef.current?.focus();
  }, [showForm]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (confirmTarget && !actionId) setConfirmTarget(null);
      else if (showForm && !saving) closeForm();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showForm, saving, confirmTarget, actionId]);

  /* ------------------------- derived data ------------------------- */

  const doctorCounts = useMemo(() => {
    const counts = {};
    doctors.forEach((doctor) => {
      const id =
        typeof doctor?.department === "object" ? doctor.department?._id : doctor?.department;
      if (id) counts[String(id)] = (counts[String(id)] || 0) + 1;
    });
    return counts;
  }, [doctors]);

  const countFor = (department) => doctorCounts[String(department?._id)] || 0;

  const stats = useMemo(
    () => [
      {
        label: "Total departments",
        value: departments.length,
        icon: Building2,
        tone: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
      },
      {
        label: "Active departments",
        value: departments.filter((d) => statusOf(d) === "active").length,
        icon: CheckCircle2,
        tone: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
      },
      {
        label: "Inactive departments",
        value: departments.filter((d) => statusOf(d) === "inactive").length,
        icon: XCircle,
        tone: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
      },
      {
        label: "Doctor profiles",
        value: doctors.length,
        icon: Stethoscope,
        tone: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
      },
    ],
    [departments, doctors]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    const sorters = {
      name: (x, y) => (x?.name || "").localeCompare(y?.name || ""),
      newest: (x, y) => (toDate(y?.createdAt)?.getTime() ?? 0) - (toDate(x?.createdAt)?.getTime() ?? 0),
      doctors: (x, y) => countFor(y) - countFor(x),
    };

    return departments
      .filter((d) => {
        const text = `${d?.name || ""} ${d?.description || ""}`.toLowerCase();
        return (!q || text.includes(q)) && (statusFilter === "all" || statusOf(d) === statusFilter);
      })
      .sort(sorters[sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departments, search, statusFilter, sort, doctorCounts]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filtered.length);

  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
  };

  /* ----------------------------- actions ----------------------------- */

  const openCreate = () => {
    setEditing(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (department) => {
    setEditing(department);
    setForm({ name: department.name || "", description: department.description || "" });
    setFormError("");
    setShowForm(true);
  };

  function closeForm() {
    if (saving) return;
    setShowForm(false);
    setEditing(null);
    setForm(initialForm);
    setFormError("");
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const name = form.name.trim();
    const description = form.description.trim();

    if (name.length < 2 || name.length > 100) {
      setFormError("Department name must be between 2 and 100 characters.");
      return;
    }
    if (description.length > 500) {
      setFormError("Description cannot exceed 500 characters.");
      return;
    }

    setSaving(true);
    try {
      const isEditing = Boolean(editing?._id);
      const response = await apiRequest(
        isEditing ? `/departments/${editing._id}` : "/departments",
        {
          method: isEditing ? "PUT" : "POST",
          body: JSON.stringify({ name, description }),
        }
      );

      if (response?.success === false) {
        throw new Error(response.message || "Unable to save department.");
      }

      setShowForm(false);
      setEditing(null);
      setForm(initialForm);
      setToast({
        type: "success",
        text:
          response?.message ||
          (isEditing ? "Department updated successfully." : "Department created successfully."),
      });
      await fetchData(true);
    } catch (err) {
      setFormError(err?.message || "Unable to save department.");
    } finally {
      setSaving(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!confirmTarget || actionId) return;
    const { department, activate } = confirmTarget;
    const verb = activate ? "activate" : "deactivate";

    setActionId(department._id);
    try {
      const response = await apiRequest(
        activate ? `/departments/${department._id}/activate` : `/departments/${department._id}`,
        { method: activate ? "PATCH" : "DELETE" }
      );

      if (response?.success === false) {
        throw new Error(response.message || `Unable to ${verb} department.`);
      }

      setToast({
        type: "success",
        text: response?.message || `${department.name} ${activate ? "activated" : "deactivated"}.`,
      });
      setConfirmTarget(null);
      await fetchData(true);
    } catch (err) {
      setToast({ type: "error", text: err?.message || `Unable to ${verb} department.` });
      setConfirmTarget(null);
    } finally {
      setActionId(null);
    }
  };

  /* ------------------------------ render ------------------------------ */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Administration</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Departments</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage departments, review linked doctors and control availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lastUpdated && (
            <span className="hidden text-xs text-gray-500 dark:text-gray-400 sm:inline" aria-live="polite">
              Updated at {lastUpdated.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <button
            type="button"
            onClick={() => fetchData(true)}
            disabled={loading || refreshing}
            className={`inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200 dark:hover:bg-gray-900 ${focusRing}`}
          >
            <RefreshCw
              size={15}
              aria-hidden="true"
              className={loading || refreshing ? "animate-spin motion-reduce:animate-none" : ""}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            className={`inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 ${focusRing}`}
          >
            <Plus size={16} aria-hidden="true" />
            Add department
          </button>
        </div>
      </div>

      {/* Stats */}
      <section aria-label="Department statistics" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950">
            <div className={`w-fit rounded-xl p-2.5 ${tone}`}>
              <Icon size={20} aria-hidden="true" />
            </div>
            <p className="mt-4 text-3xl font-bold tabular-nums text-gray-900 dark:text-white">
              {loading ? "—" : value.toLocaleString()}
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{label}</p>
          </div>
        ))}
      </section>

      {/* Directory */}
      <section
        aria-labelledby="departments-title"
        className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
      >
        <div className="border-b border-gray-200 px-6 py-5 dark:border-gray-800">
          <h2 id="departments-title" className="text-lg font-semibold text-gray-900 dark:text-white">
            Department directory
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {loading
              ? "Loading departments…"
              : `${filtered.length.toLocaleString()} of ${departments.length.toLocaleString()} departments`}
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="relative block sm:col-span-2 lg:col-span-1">
              <span className="sr-only">Search departments</span>
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name or description…"
                className={`${fieldClass} pl-9`}
              />
            </label>

            <label className="block">
              <span className="sr-only">Filter by status</span>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={fieldClass}>
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>

            <label className="block">
              <span className="sr-only">Sort departments</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className={fieldClass}>
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-gray-900 ${focusRing}`}
            >
              <X size={13} aria-hidden="true" />
              Clear all filters
            </button>
          )}
        </div>

        {loading ? (
          <div role="status" aria-label="Loading departments" className="divide-y divide-gray-200 dark:divide-gray-800">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-5">
                <div className="h-10 w-10 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                </div>
              </div>
            ))}
            <span className="sr-only">Loading departments…</span>
          </div>
        ) : error && departments.length === 0 ? (
          <div role="alert" className="px-6 py-12 text-center">
            <AlertTriangle size={30} className="mx-auto text-red-500" aria-hidden="true" />
            <p className="mt-3 font-semibold text-red-700 dark:text-red-400">Could not load departments</p>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{error}</p>
            <button
              type="button"
              onClick={() => fetchData()}
              className={`mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 ${focusRing}`}
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Building2 size={36} className="mx-auto text-gray-400 dark:text-gray-600" aria-hidden="true" />
            <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
              {departments.length === 0 ? "No departments yet" : "No matching departments"}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">
              {departments.length === 0
                ? "Create your first department to start assigning doctors."
                : "Try a different search or status filter."}
            </p>
            {departments.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className={`mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 ${focusRing}`}
              >
                <Plus size={15} aria-hidden="true" />
                Add department
              </button>
            )}
          </div>
        ) : (
          <>
            {error && (
              <p role="alert" className="border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-200">
                Refresh failed: {error} Showing the last data that loaded.
              </p>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                  <tr>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Department</th>
                    <th scope="col" className="px-3 py-3.5 font-semibold">Doctors</th>
                    <th scope="col" className="px-3 py-3.5 font-semibold">Status</th>
                    <th scope="col" className="px-3 py-3.5 font-semibold">Created</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {pageRows.map((department) => {
                    const status = statusOf(department);
                    const busy = actionId === department._id;
                    return (
                      <tr key={department._id} className="transition hover:bg-gray-50 dark:hover:bg-gray-900">
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-3">
                            <div
                              aria-hidden="true"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                            >
                              <Building2 size={18} />
                            </div>
                            <div className="min-w-0 max-w-md">
                              <p className="font-semibold text-gray-900 dark:text-white">
                                {department.name || "Unnamed department"}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                                {department.description || "No description provided"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-gray-900 dark:text-white">
                            <Stethoscope size={15} className="text-gray-400" aria-hidden="true" />
                            {countFor(department)}
                          </span>
                        </td>

                        <td className="px-3 py-4">
                          <StatusBadge status={status} />
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 tabular-nums text-gray-600 dark:text-gray-300">
                          {formatDate(department.createdAt)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(department)}
                              disabled={!!actionId}
                              title="Edit department"
                              aria-label={`Edit ${department.name}`}
                              className={`rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-blue-900/20 ${focusRing}`}
                            >
                              <Edit3 size={16} aria-hidden="true" />
                            </button>

                            {status === "inactive" ? (
                              <button
                                type="button"
                                onClick={() => setConfirmTarget({ department, activate: true })}
                                disabled={!!actionId}
                                title="Activate department"
                                aria-label={`Activate ${department.name}`}
                                className={`inline-flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-green-900 dark:text-green-400 dark:hover:bg-green-950/30 ${focusRing}`}
                              >
                                {busy ? (
                                  <LoaderCircle size={14} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                                ) : (
                                  <Power size={14} aria-hidden="true" />
                                )}
                                Activate
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmTarget({ department, activate: false })}
                                disabled={!!actionId}
                                title="Deactivate department"
                                aria-label={`Deactivate ${department.name}`}
                                className={`inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30 ${focusRing}`}
                              >
                                {busy ? (
                                  <LoaderCircle size={14} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                                ) : (
                                  <PowerOff size={14} aria-hidden="true" />
                                )}
                                Deactivate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-6 py-4 text-sm dark:border-gray-800">
              <p className="text-gray-500 dark:text-gray-400">
                Showing{" "}
                <span className="font-medium tabular-nums text-gray-900 dark:text-white">
                  {rangeStart}–{rangeEnd}
                </span>{" "}
                of <span className="font-medium tabular-nums text-gray-900 dark:text-white">{filtered.length}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage(safePage - 1)}
                  disabled={safePage <= 1}
                  aria-label="Previous page"
                  className={`rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 ${focusRing}`}
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <span className="px-2 tabular-nums text-gray-600 dark:text-gray-300">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage(safePage + 1)}
                  disabled={safePage >= totalPages}
                  aria-label="Next page"
                  className={`rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 ${focusRing}`}
                >
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Add / edit form */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeForm();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="department-form-title"
            className="my-auto w-full max-w-xl rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950"
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-200 p-6 dark:border-gray-800">
              <div>
                <h2 id="department-form-title" className="text-lg font-semibold text-gray-900 dark:text-white">
                  {editing ? "Edit department" : "Add department"}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {editing ? "Update the department information." : "Create a new department for the hospital."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close department form"
                className={`rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800 ${focusRing}`}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                >
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <p>{formError}</p>
                </div>
              )}

              <div>
                <label htmlFor="department-name" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Department name <span className="text-red-500">*</span>
                </label>
                <input
                  ref={nameRef}
                  id="department-name"
                  value={form.name}
                  onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
                  className={fieldClass}
                  placeholder="e.g. Cardiology"
                  minLength={2}
                  maxLength={100}
                  autoComplete="off"
                  required
                />
              </div>

              <div>
                <label htmlFor="department-description" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Description
                </label>
                <textarea
                  id="department-description"
                  value={form.description}
                  onChange={(e) => setForm((c) => ({ ...c, description: e.target.value }))}
                  rows={4}
                  maxLength={500}
                  className={fieldClass}
                  placeholder="Describe the department's clinical services…"
                />
                <p className="mt-1.5 text-right text-xs tabular-nums text-gray-500 dark:text-gray-400">
                  {form.description.length}/500
                </p>
              </div>

              {editing && (
                <p className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-300">
                  Status is managed from the directory. Existing doctor references are preserved.
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-gray-200 pt-5 dark:border-gray-800 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className={`rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 ${focusRing}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                      Saving…
                    </>
                  ) : editing ? (
                    "Save changes"
                  ) : (
                    "Create department"
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Activate / deactivate confirmation */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !actionId) setConfirmTarget(null);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-desc"
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-950"
          >
            <div
              className={`w-fit rounded-xl p-2.5 ${
                confirmTarget.activate
                  ? "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
              }`}
            >
              {confirmTarget.activate ? <Power size={20} aria-hidden="true" /> : <PowerOff size={20} aria-hidden="true" />}
            </div>
            <h2 id="confirm-title" className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
              {confirmTarget.activate ? "Activate" : "Deactivate"} “{confirmTarget.department.name}”?
            </h2>
            <p id="confirm-desc" className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
              {confirmTarget.activate
                ? "It will become available again for new doctor assignments."
                : "Existing doctor records stay linked, but this department will no longer appear in the active department list."}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={!!actionId}
                className={`rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 ${focusRing}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmStatusChange}
                disabled={!!actionId}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${
                  confirmTarget.activate ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                } ${focusRing}`}
              >
                {actionId && (
                  <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                )}
                {confirmTarget.activate ? "Activate" : "Deactivate"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-[70] flex max-w-sm items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.type === "error" ? "bg-red-600" : "bg-gray-900 dark:bg-gray-700"
          }`}
        >
          {toast.type === "error" ? (
            <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <p className="flex-1">{toast.text}</p>
          <button type="button" aria-label="Dismiss message" onClick={() => setToast(null)}>
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default DepartmentManagement;