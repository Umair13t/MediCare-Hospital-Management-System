import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  BellOff,
  CalendarDays,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  FileText,
  Info,
  RefreshCw,
  Trash2,
  XCircle,
} from "lucide-react";
import { apiRequest } from "../api/api";
import DoctorSidebar from "../Components/dashboard/DoctorSidebar";
import DoctorTopbar from "../Components/dashboard/DoctorTopbar";

/* ------------------------------ configuration ------------------------------ */

const TYPES = {
  appointment: {
    label: "Appointments",
    icon: CalendarDays,
    tile: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    pill: "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300",
  },
  prescription: {
    label: "Prescriptions",
    icon: FileText,
    tile: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
    pill: "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300",
  },
  medical_record: {
    label: "Records",
    icon: ClipboardList,
    tile: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
    pill: "bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300",
  },
  system: {
    label: "System",
    icon: Info,
    tile: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
    pill: "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300",
  },
};

const typeOf = (n) => TYPES[n.type] || TYPES.system;

/* --------------------------------- helpers --------------------------------- */

const DAY = 24 * 60 * 60 * 1000;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const timeAgo = (value) => {
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const groupOf = (value) => {
  const diff = Math.round((startOfDay(new Date()) - startOfDay(new Date(value))) / DAY);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return "This week";
  return "Earlier";
};
const GROUP_ORDER = ["Today", "Yesterday", "This week", "Earlier"];

/* ------------------------------- UI pieces ------------------------------- */

function Toast({ toast }) {
  if (!toast) return null;
  const error = toast.type === "error";
  return (
    <div
      role="status"
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
        error ? "bg-red-600" : "bg-gray-900 dark:bg-gray-700"
      }`}
    >
      {error ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
      {toast.text}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-800" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex animate-pulse gap-4 p-5">
          <div className="h-11 w-11 rounded-xl bg-gray-200 dark:bg-gray-800" />
          <div className="flex-1 space-y-2.5">
            <div className="h-3.5 w-1/3 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-3 w-3/4 rounded bg-gray-100 dark:bg-gray-900" />
            <div className="h-3 w-1/5 rounded bg-gray-100 dark:bg-gray-900" />
          </div>
        </div>
      ))}
    </div>
  );
}

function NotificationItem({ notification, onRead, onRemove }) {
  const t = typeOf(notification);
  const Icon = t.icon;
  const unread = !notification.isRead;

  return (
    <li
      className={`group relative flex gap-4 p-5 transition hover:bg-gray-50 dark:hover:bg-gray-900/60 ${
        unread ? "bg-blue-50/40 dark:bg-blue-900/5" : ""
      }`}
    >
      {unread && <span className="absolute inset-y-0 left-0 w-1 bg-blue-600" aria-hidden="true" />}

      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${t.tile}`}>
        <Icon size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3
            className={`text-sm text-gray-900 dark:text-white ${
              unread ? "font-semibold" : "font-medium"
            }`}
          >
            {notification.title}
            {unread && <span className="sr-only"> (unread)</span>}
          </h3>
          <span className="shrink-0 text-xs text-gray-400" title={new Date(notification.createdAt).toLocaleString()}>
            {timeAgo(notification.createdAt)}
          </span>
        </div>

        <p className="mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
          {notification.message}
        </p>

        <div className="mt-3 flex items-center justify-between gap-3">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${t.pill}`}>{t.label}</span>

          <div className="flex items-center gap-1 sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            {unread && (
              <button
                type="button"
                onClick={onRead}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-500 hover:bg-green-50 hover:text-green-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-green-900/20"
              >
                <Check size={14} />
                Mark read
              </button>
            )}
            <button
              type="button"
              onClick={onRemove}
              aria-label="Delete notification"
              className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-red-900/20"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

/* --------------------------------- page --------------------------------- */

function DoctorNotifications() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [toast, setToast] = useState(null);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/notifications");
      const list = res.data?.notifications || res.notifications || [];
      setNotifications([...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (err) {
      console.error("Fetch notifications error:", err);
      setError(err.message || "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(id);
  }, [toast]);

  /* Optimistic update; restores the previous list if the request fails */
  const mutate = async (apply, request, failText) => {
    const previous = notifications;
    setNotifications(apply);
    try {
      await request();
    } catch (err) {
      console.error(failText, err);
      setNotifications(previous);
      setToast({ type: "error", text: failText });
    }
  };

  const markRead = (id) =>
    mutate(
      (list) => list.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
      () => apiRequest(`/notifications/${id}/read`, { method: "PATCH" }),
      "Couldn't mark as read.",
    );

  const markAllRead = () =>
    mutate(
      (list) => list.map((n) => ({ ...n, isRead: true })),
      () => apiRequest("/notifications/read-all", { method: "PATCH" }),
      "Couldn't mark all as read.",
    );

  const remove = (id) =>
    mutate(
      (list) => list.filter((n) => n._id !== id),
      () => apiRequest(`/notifications/${id}`, { method: "DELETE" }),
      "Couldn't delete the notification.",
    );

  /* Derived */
  const stats = useMemo(() => {
    const byType = {};
    Object.keys(TYPES).forEach((k) => (byType[k] = 0));
    notifications.forEach((n) => {
      const key = TYPES[n.type] ? n.type : "system";
      byType[key] += 1;
    });
    return {
      unread: notifications.filter((n) => !n.isRead).length,
      today: notifications.filter((n) => groupOf(n.createdAt) === "Today").length,
      total: notifications.length,
      byType,
    };
  }, [notifications]);

  const visible = notifications.filter((n) => {
    if (filter === "all") return true;
    if (filter === "unread") return !n.isRead;
    return (TYPES[n.type] ? n.type : "system") === filter;
  });

  const groups = GROUP_ORDER.map((label) => ({
    label,
    items: visible.filter((n) => groupOf(n.createdAt) === label),
  })).filter((g) => g.items.length);

  const tabs = [
    { key: "all", label: "All", count: stats.total },
    { key: "unread", label: "Unread", count: stats.unread },
    ...Object.entries(TYPES).map(([key, t]) => ({ key, label: t.label, count: stats.byType[key] })),
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <DoctorSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <main className="lg:ml-64">
        <DoctorTopbar setSidebarOpen={setSidebarOpen} />

        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          {/* Header */}
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold tracking-wide text-blue-600">INBOX</p>
              <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">Notifications</h1>
              <p className="mt-2 text-gray-500 dark:text-gray-400">
                Appointment requests, prescriptions and system updates in one place.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={fetchNotifications}
                disabled={loading}
                aria-label="Refresh notifications"
                className="rounded-xl border border-gray-200 bg-white p-3 text-gray-600 hover:border-blue-500 hover:text-blue-600 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300"
              >
                <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
              </button>
              <button
                type="button"
                onClick={markAllRead}
                disabled={stats.unread === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 dark:disabled:bg-gray-800 dark:disabled:text-gray-500"
              >
                <CheckCheck size={17} />
                Mark all as read
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
            {[
              { label: "Unread", value: stats.unread, icon: Bell, tone: "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400" },
              { label: "Today", value: stats.today, icon: CalendarDays, tone: "text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400" },
              { label: "Total", value: stats.total, icon: ClipboardList, tone: "text-gray-600 bg-gray-100 dark:bg-gray-800 dark:text-gray-300" },
            ].map(({ label, value, icon: Icon, tone }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950"
              >
                <div className={`hidden rounded-xl p-2.5 sm:block ${tone}`}>
                  <Icon size={18} />
                </div>
                <div>
                  <p className="text-2xl font-bold tabular-nums text-gray-900 dark:text-white">{value}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter notifications">
            {tabs.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={filter === t.key}
                onClick={() => setFilter(t.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                  filter === t.key
                    ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300"
                }`}
              >
                {t.label}
                <span
                  className={`rounded-full px-1.5 text-xs tabular-nums ${
                    filter === t.key ? "bg-white/20" : "bg-gray-100 text-gray-500 dark:bg-gray-800"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          {/* List */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            {loading ? (
              <Skeleton />
            ) : error ? (
              <div className="py-20 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-500 dark:bg-red-900/20">
                  <XCircle size={24} />
                </div>
                <h2 className="mt-4 font-semibold text-gray-900 dark:text-white">Couldn't load notifications</h2>
                <p className="mt-1 text-sm text-gray-500">{error}</p>
                <button
                  type="button"
                  onClick={fetchNotifications}
                  className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Try again
                </button>
              </div>
            ) : groups.length === 0 ? (
              <div className="py-20 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-gray-900">
                  <BellOff size={24} />
                </div>
                <h2 className="mt-4 font-semibold text-gray-900 dark:text-white">
                  {filter === "all" ? "No notifications" : "Nothing here"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {filter === "unread" ? "You've read everything. Nice work." : "You're all caught up."}
                </p>
              </div>
            ) : (
              groups.map((g) => (
                <section key={g.label} aria-label={g.label}>
                  <h2 className="flex items-center justify-between border-b border-t border-gray-200 bg-gray-50 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500 first:border-t-0 dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-400">
                    {g.label}
                    <span className="tabular-nums">{g.items.length}</span>
                  </h2>
                  <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                    {g.items.map((n) => (
                      <NotificationItem
                        key={n._id}
                        notification={n}
                        onRead={() => markRead(n._id)}
                        onRemove={() => remove(n._id)}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>
        </div>
      </main>

      <Toast toast={toast} />
    </div>
  );
}

export default DoctorNotifications;