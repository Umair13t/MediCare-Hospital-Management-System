import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  Eye,
  FileText,
  LoaderCircle,
  Pill,
  RefreshCw,
  Search,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest } from "../../api/api";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const PAGE_SIZE = 10;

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

const isToday = (value) => {
  const d = toDate(value);
  const t = new Date();
  return (
    !!d &&
    d.getDate() === t.getDate() &&
    d.getMonth() === t.getMonth() &&
    d.getFullYear() === t.getFullYear()
  );
};

const patientName = (r) => r?.patient?.user?.name || "Unknown patient";
const doctorName = (r) => r?.doctor?.user?.name || "Unknown doctor";
const getMedicines = (r) => (Array.isArray(r?.medicines) ? r.medicines : []);

const initials = (name) =>
  name
    ?.split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "P";

const medicineDetails = (m) =>
  [m?.dosage, m?.frequency, m?.duration].filter(Boolean).join(" • ");

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "patient", label: "Patient A–Z" },
];

const sorters = {
  newest: (x, y) => (toDate(y.createdAt)?.getTime() ?? 0) - (toDate(x.createdAt)?.getTime() ?? 0),
  oldest: (x, y) => (toDate(x.createdAt)?.getTime() ?? 0) - (toDate(y.createdAt)?.getTime() ?? 0),
  patient: (x, y) => patientName(x).localeCompare(patientName(y)),
};

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-gray-950";

const fieldClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

function Avatar({ name, className = "h-10 w-10 text-sm" }) {
  return (
    <div
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 ${className}`}
    >
      {initials(name)}
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-white">{value || "—"}</dd>
    </div>
  );
}

function SectionTitle({ id, children }) {
  return (
    <h3 id={id} className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
      {children}
    </h3>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function AdminPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [search, setSearch] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [toast, setToast] = useState(null);

  const closeRef = useRef(null);

  /* ------------------------------ data ------------------------------ */

  const fetchPrescriptions = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const response = await apiRequest("/prescriptions");

      if (response?.success === false) {
        throw new Error(response.message || "Unable to load prescriptions.");
      }

      const fetched = [
        response?.data?.prescriptions,
        response?.prescriptions,
        response?.data,
      ].find(Array.isArray);

      if (!fetched) throw new Error("Unexpected prescriptions response.");

      setPrescriptions(fetched);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err?.message || "Failed to load prescriptions. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPrescriptions();
  }, [fetchPrescriptions]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    setPage(1);
  }, [search, doctorFilter, sort]);

  const selected = useMemo(
    () => prescriptions.find((r) => r._id === selectedId) || null,
    [prescriptions, selectedId]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && selectedId) setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  useEffect(() => {
    if (selectedId) closeRef.current?.focus();
  }, [selectedId]);

  /* ------------------------- derived data ------------------------- */

  const stats = useMemo(
    () => [
      {
        label: "Total prescriptions",
        value: prescriptions.length,
        icon: ClipboardList,
        tone: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
      },
      {
        label: "Patients served",
        value: new Set(prescriptions.map((r) => r?.patient?._id).filter(Boolean)).size,
        icon: UserRound,
        tone: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
      },
      {
        label: "Prescribing doctors",
        value: new Set(prescriptions.map((r) => r?.doctor?._id).filter(Boolean)).size,
        icon: Stethoscope,
        tone: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
      },
      {
        label: "Today's prescriptions",
        value: prescriptions.filter((r) => isToday(r?.createdAt)).length,
        icon: CalendarDays,
        tone: "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400",
      },
    ],
    [prescriptions]
  );

  const doctors = useMemo(
    () => [...new Set(prescriptions.map(doctorName))].sort((a, b) => a.localeCompare(b)),
    [prescriptions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return prescriptions
      .filter((r) => {
        const text = [
          patientName(r),
          r?.patient?.user?.email,
          doctorName(r),
          r?.doctor?.user?.email,
          r?.doctor?.specialization,
          r?.diagnosis,
          r?.notes,
          r?._id,
          ...getMedicines(r).flatMap((m) => [
            m?.name,
            m?.dosage,
            m?.frequency,
            m?.duration,
            m?.instructions,
          ]),
        ]
          .map((v) => String(v || ""))
          .join(" ")
          .toLowerCase();

        return (
          (!q || text.includes(q)) &&
          (doctorFilter === "all" || doctorName(r) === doctorFilter)
        );
      })
      .sort(sorters[sort]);
  }, [prescriptions, search, doctorFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filtered.length);

  const hasFilters = search.trim() !== "" || doctorFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setDoctorFilter("all");
  };

  /* ----------------------------- actions ----------------------------- */

  const downloadPdf = async (prescription) => {
    if (!prescription?._id || downloadingId) return;

    try {
      setDownloadingId(prescription._id);

      const response = await fetch(
        `${API_BASE}/prescriptions/${encodeURIComponent(prescription._id)}/pdf`,
        {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/pdf" },
        }
      );

      if (!response.ok) {
        let message = "Unable to download prescription PDF.";
        try {
          const data = await response.json();
          message = data?.message || message;
        } catch {
          // Keep the default message if the response is not JSON.
        }
        throw new Error(message);
      }

      const contentType = response.headers.get("content-type") || "";
      if (
        !contentType.includes("application/pdf") &&
        !contentType.includes("application/octet-stream")
      ) {
        throw new Error("The server did not return a valid PDF. Please try again.");
      }

      const blob = await response.blob();
      if (!blob.size) throw new Error("The downloaded PDF is empty.");

      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `prescription-${prescription._id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);

      setToast({ type: "success", text: `PDF downloaded for ${patientName(prescription)}.` });
    } catch (err) {
      setToast({ type: "error", text: err?.message || "PDF download failed. Please try again." });
    } finally {
      setDownloadingId(null);
    }
  };

  /* ------------------------------ render ------------------------------ */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Clinical data</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Prescriptions</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Review prescriptions, inspect medicines and download prescription PDFs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="hidden text-xs text-gray-500 dark:text-gray-400 sm:inline" aria-live="polite">
              Updated at {lastUpdated.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <button
            type="button"
            onClick={() => fetchPrescriptions(true)}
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
        </div>
      </div>

      {/* Stats */}
      <section aria-label="Prescription statistics" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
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
        aria-labelledby="prescriptions-title"
        className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
      >
        <div className="border-b border-gray-200 px-6 py-5 dark:border-gray-800">
          <h2 id="prescriptions-title" className="text-lg font-semibold text-gray-900 dark:text-white">
            Prescription directory
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {loading
              ? "Loading prescriptions…"
              : `${filtered.length.toLocaleString()} of ${prescriptions.length.toLocaleString()} prescriptions`}
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="relative block sm:col-span-2 lg:col-span-1">
              <span className="sr-only">Search prescriptions</span>
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Patient, doctor, diagnosis, medicine…"
                className={`${fieldClass} pl-9`}
              />
            </label>

            <label className="block">
              <span className="sr-only">Filter by doctor</span>
              <select value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)} className={fieldClass}>
                <option value="all">All doctors</option>
                {doctors.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="sr-only">Sort prescriptions</span>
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
          <div role="status" aria-label="Loading prescriptions" className="divide-y divide-gray-200 dark:divide-gray-800">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-5">
                <div className="h-10 w-10 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-3 w-1/4 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                </div>
              </div>
            ))}
            <span className="sr-only">Loading prescriptions…</span>
          </div>
        ) : error && prescriptions.length === 0 ? (
          <div role="alert" className="px-6 py-12 text-center">
            <AlertTriangle size={30} className="mx-auto text-red-500" aria-hidden="true" />
            <p className="mt-3 font-semibold text-red-700 dark:text-red-400">Could not load prescriptions</p>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{error}</p>
            <button
              type="button"
              onClick={() => fetchPrescriptions()}
              className={`mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 ${focusRing}`}
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <ClipboardList size={36} className="mx-auto text-gray-400 dark:text-gray-600" aria-hidden="true" />
            <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
              {prescriptions.length === 0 ? "No prescriptions found" : "No matching prescriptions"}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">
              {prescriptions.length === 0
                ? "Prescriptions appear here when doctors create them."
                : "Try different filters, or search by patient, doctor, diagnosis, medicine or ID."}
            </p>
          </div>
        ) : (
          <>
            {error && (
              <p role="alert" className="border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-200">
                Refresh failed: {error} Showing the last data that loaded.
              </p>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                  <tr>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Patient</th>
                    <th scope="col" className="px-3 py-3.5 font-semibold">Doctor</th>
                    <th scope="col" className="px-3 py-3.5 font-semibold">Diagnosis</th>
                    <th scope="col" className="px-3 py-3.5 font-semibold">Medicines</th>
                    <th scope="col" className="px-3 py-3.5 font-semibold">Created</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {pageRows.map((rx) => {
                    const medicines = getMedicines(rx);
                    return (
                      <tr key={rx._id} className="transition hover:bg-gray-50 dark:hover:bg-gray-900">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar name={patientName(rx)} />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-gray-900 dark:text-white">{patientName(rx)}</p>
                              <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
                                {rx?.patient?.user?.email || "No email"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <p className="font-medium text-gray-900 dark:text-white">{doctorName(rx)}</p>
                          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                            {rx?.doctor?.specialization || "Not specified"}
                          </p>
                        </td>

                        <td className="max-w-[14rem] px-3 py-4">
                          <p className="line-clamp-2 text-gray-900 dark:text-white">{rx?.diagnosis || "Not recorded"}</p>
                        </td>

                        <td className="px-3 py-4">
                          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                            <Pill size={12} aria-hidden="true" />
                            {medicines.length} {medicines.length === 1 ? "medicine" : "medicines"}
                          </span>
                          {medicines[0]?.name && (
                            <p className="mt-1.5 max-w-[11rem] truncate text-xs text-gray-500 dark:text-gray-400">
                              {medicines[0].name}
                              {medicines.length > 1 ? ` + ${medicines.length - 1} more` : ""}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 tabular-nums text-gray-600 dark:text-gray-300">
                          {formatDate(rx?.createdAt)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedId(rx._id)}
                              title="View details"
                              aria-label={`View prescription for ${patientName(rx)}`}
                              className={`rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-700 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-blue-900/20 ${focusRing}`}
                            >
                              <Eye size={16} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadPdf(rx)}
                              disabled={!!downloadingId}
                              title="Download PDF"
                              aria-label={`Download PDF for ${patientName(rx)}`}
                              className={`inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
                            >
                              {downloadingId === rx._id ? (
                                <LoaderCircle size={14} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                              ) : (
                                <Download size={14} aria-hidden="true" />
                              )}
                              PDF
                            </button>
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

      {/* Details drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-gray-950/60 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedId(null);
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="prescription-title"
            className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950"
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-200 p-6 dark:border-gray-800">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={patientName(selected)} className="h-12 w-12 text-base" />
                <div className="min-w-0">
                  <h2 id="prescription-title" className="truncate text-lg font-semibold text-gray-900 dark:text-white">
                    {patientName(selected)}
                  </h2>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Prescribed {formatDate(selected?.createdAt)}
                  </p>
                </div>
              </div>
              <button
                ref={closeRef}
                type="button"
                aria-label="Close prescription details"
                onClick={() => setSelectedId(null)}
                className={`rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 ${focusRing}`}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-6 p-6">
              <section aria-labelledby="d-clinical" className="space-y-4">
                <SectionTitle id="d-clinical">Clinical notes</SectionTitle>
                {[
                  ["Diagnosis", selected?.diagnosis],
                  ["Doctor notes", selected?.notes],
                ].map(([label, value]) => (
                  <div key={label}>
                    <h4 className="mb-1.5 text-sm font-semibold text-gray-900 dark:text-white">{label}</h4>
                    <div className="whitespace-pre-wrap break-words rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm leading-6 text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
                      {value?.trim() || "No information recorded."}
                    </div>
                  </div>
                ))}
              </section>

              <section aria-labelledby="d-meds" className="border-t border-gray-200 pt-5 dark:border-gray-800">
                <SectionTitle id="d-meds">Prescribed medicines</SectionTitle>
                {getMedicines(selected).length === 0 ? (
                  <div className="mt-3 rounded-xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                    No medicines recorded.
                  </div>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {getMedicines(selected).map((m, i) => (
                      <li
                        key={`${m?._id || m?.name || "medicine"}-${i}`}
                        className="flex items-start gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800"
                      >
                        <div className="rounded-lg bg-blue-100 p-2 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                          <Pill size={16} aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 dark:text-white">{m?.name || "Unnamed medicine"}</p>
                          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                            {medicineDetails(m) || "Dosage details unavailable"}
                          </p>
                          {m?.instructions && (
                            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-500 dark:text-gray-400">
                              Instructions: {m.instructions}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section aria-labelledby="d-patient" className="border-t border-gray-200 pt-5 dark:border-gray-800">
                <SectionTitle id="d-patient">Patient</SectionTitle>
                <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Name" value={patientName(selected)} />
                  <Field label="Email" value={selected?.patient?.user?.email} />
                </dl>
              </section>

              <section aria-labelledby="d-doctor" className="border-t border-gray-200 pt-5 dark:border-gray-800">
                <SectionTitle id="d-doctor">Prescribing doctor</SectionTitle>
                <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Name" value={doctorName(selected)} />
                  <Field label="Email" value={selected?.doctor?.user?.email} />
                  <Field label="Specialization" value={selected?.doctor?.specialization} />
                </dl>
              </section>

              <section aria-labelledby="d-appt" className="border-t border-gray-200 pt-5 dark:border-gray-800">
                <SectionTitle id="d-appt">Appointment</SectionTitle>
                <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Appointment date" value={formatDate(selected?.appointment?.appointmentDate)} />
                  <Field label="Status" value={selected?.appointment?.status} />
                </dl>
              </section>

              <p className="break-all text-xs text-gray-400 dark:text-gray-500">Prescription ID: {selected._id}</p>
            </div>

            <div className="flex gap-2 border-t border-gray-200 p-6 dark:border-gray-800">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className={`rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 ${focusRing}`}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => downloadPdf(selected)}
                disabled={!!downloadingId}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
              >
                {downloadingId === selected._id ? (
                  <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <Download size={16} aria-hidden="true" />
                )}
                Download PDF
              </button>
            </div>
          </aside>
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

export default AdminPrescriptions;