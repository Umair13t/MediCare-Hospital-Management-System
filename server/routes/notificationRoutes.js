const express = require("express");

const {
  getMyNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} = require("../controllers/notificationController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Get logged-in user's notifications
router.get("/", protect, getMyNotifications);

// Get unread notification count
router.get("/unread-count", protect, getUnreadNotificationCount);

// Mark all as read
router.patch("/read-all", protect, markAllNotificationsAsRead);

// Mark single notification as read
router.patch("/:id/read", protect, markNotificationAsRead);

// Delete single notification
router.delete("/:id", protect, deleteNotification);

module.exports = router;