const express = require("express");

const {
  getAdminDashboard,
  getDoctorDashboard,
  getPatientDashboard,
} = require("../controllers/dashboardController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// Admin Dashboard
/**
 * @swagger
 * /api/dashboard/admin:
 *   get:
 *     summary: Get admin dashboard statistics
 *     tags: [Dashboard]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Admin dashboard retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 */
router.get(
  "/admin",
  protect,
  authorize("admin"),
  getAdminDashboard
);

// Doctor Dashboard
/**
 * @swagger
 * /api/dashboard/doctor:
 *   get:
 *     summary: Get doctor dashboard statistics
 *     tags: [Dashboard]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Doctor dashboard retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Doctor access required
 */
router.get(
  "/doctor",
  protect,
  authorize("doctor"),
  getDoctorDashboard
);

// Patient Dashboard
/**
 * @swagger
 * /api/dashboard/patient:
 *   get:
 *     summary: Get patient dashboard statistics
 *     tags: [Dashboard]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Patient dashboard retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Patient access required
 */
router.get(
  "/patient",
  protect,
  authorize("patient"),
  getPatientDashboard
);

module.exports = router;