import { useEffect, useState } from "react";

import {
  Bell,
  CalendarDays,
  Pill,
  MessageCircle,
  FileText,
  CheckCheck,
  Trash2,
} from "lucide-react";

import PatientPageLayout from "../../Components/dashboard/PatientPageLayout";

import LoadingState from "../../Components/common/LoadingState";
import ErrorState from "../../Components/common/ErrorState";
import EmptyState from "../../Components/common/EmptyState";
import { apiRequest } from "../../api/api";

function PatientNotifications() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError(false);

      const response = await apiRequest("/notifications");

      setNotifications(
  response.data?.notifications ||
  response.notifications ||
  []
);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const getIcon = (type) => {
    switch (type) {
      case "appointment":
        return CalendarDays;

      case "prescription":
        return Pill;

      case "message":
        return MessageCircle;

      case "record":
        return FileText;

      default:
        return Bell;
    }
  };

  const markAsRead = async (id) => {
    try {
      await apiRequest(`/notifications/${id}/read`, {
        method: "PATCH",
      });

      setNotifications((prev) =>
        prev.map((notification) =>
          notification._id === id
            ? { ...notification, isRead: true }
            : notification,
        ),
      );
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };
  const markAllAsRead = async () => {
    try {
      await apiRequest("/notifications/read-all", {
        method: "PATCH",
      });

      setNotifications((prev) =>
        prev.map((notification) => ({
          ...notification,
          isRead: true,
        })),
      );
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await apiRequest(`/notifications/${id}`, {
        method: "DELETE",
      });

      setNotifications((prev) =>
        prev.filter((notification) => notification._id !== id),
      );
    } catch (error) {
      console.error("Failed to delete notification:", error);
    }
  };

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length;

  return (
    <PatientPageLayout title="Notifications">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-blue-600">NOTIFICATIONS</p>

          <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
            Notifications
          </h1>

          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Stay updated with your appointments and healthcare activity.
          </p>
        </div>

        {unreadCount > 0 && !loading && !error && (
          <button
            onClick={markAllAsRead}
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <CheckCheck size={17} />
            Mark all as read
          </button>
        )}
      </div>

      {/* Loading */}
      {loading && <LoadingState message="Loading notifications..." />}

      {/* Error */}
      {error && !loading && (
        <ErrorState
          title="Unable to load notifications"
          message="We couldn't load your notifications. Please try again."
          onRetry={fetchNotifications}
        />
      )}

      {/* Main Content */}
      {!loading && !error && (
        <>
          {/* Notification Summary */}
          <div className="mb-6 grid gap-5 sm:grid-cols-2">
            {/* Total */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  <Bell size={23} />
                </div>

                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Total Notifications
                  </p>

                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {notifications.length}
                  </h2>
                </div>
              </div>
            </div>

            {/* Unread */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                  <Bell size={23} />
                </div>

                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Unread Notifications
                  </p>

                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {unreadCount}
                  </h2>
                </div>
              </div>
            </div>
          </div>

          {/* Empty State */}
          {notifications.length === 0 ? (
            <EmptyState
              title="No notifications"
              message="You're all caught up!"
            />
          ) : (
            /* Notification List */
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <div className="divide-y divide-gray-200 dark:divide-gray-800">
                {notifications.map((notification) => {
                  const Icon = getIcon(notification.type);

                  return (
                    <div
                      key={notification._id}
                      className={`flex gap-4 p-5 transition ${
                        !notification.isRead
                          ? "bg-blue-50/50 dark:bg-blue-950/20"
                          : "bg-white dark:bg-gray-950"
                      }`}
                    >
                      {/* Icon */}
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                        <Icon size={21} />
                      </div>

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col justify-between gap-1 sm:flex-row">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-gray-900 dark:text-white">
                              {notification.title}
                            </h3>

                            {!notification.isRead && (
                              <span className="h-2 w-2 rounded-full bg-blue-600" />
                            )}
                          </div>

                          <span className="text-xs text-gray-400">
                            {new Date(notification.createdAt).toLocaleString()}
                          </span>
                        </div>

                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                          {notification.message}
                        </p>

                        {/* Actions */}
                        <div className="mt-3 flex gap-4">
                          {!notification.isRead && (
                            <button
                              onClick={() => markAsRead(notification._id)}
                              className="text-xs font-medium text-blue-600 hover:text-blue-700"
                            >
                              Mark as read
                            </button>
                          )}

                          <button
                            onClick={() => deleteNotification(notification._id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-600"
                          >
                            <Trash2 size={13} />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </PatientPageLayout>
  );
}

export default PatientNotifications;
