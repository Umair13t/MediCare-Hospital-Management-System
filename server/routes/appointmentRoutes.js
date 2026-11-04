const express = require("express");

const {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  getAllAppointments,
  getAppointmentById,
  updateAppointmentStatus,
  cancelAppointment,
} = require("../controllers/appointmentController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// =====================================================
// PATIENT APPOINTMENT ROUTES
// =====================================================

// Patient books an appointment
// POST /api/appointments
/**
 * @swagger
 * /api/appointments:
 *   post:
 *     summary: Create a new appointment
 *     tags: [Appointments]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - doctor
 *               - department
 *               - appointmentDate
 *             properties:
 *               doctor:
 *                 type: string
 *                 example: 6aa2b7ed190c5acfeb470b3d
 *               department:
 *                 type: string
 *                 example: 6aa041d44fce042cb782d1ac
 *               appointmentDate:
 *                 type: string
 *                 format: date-time
 *                 example: 2026-10-01T10:00:00.000Z
 *               reason:
 *                 type: string
 *                 example: Regular checkup
 *     responses:
 *       201:
 *         description: Appointment created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Patient access required
 *       409:
 *         description: Appointment already exists
 */
router.post(
  "/",
  protect,
  authorize("patient"),
  createAppointment
);
// =====================================================
// GET MY APPOINTMENTS
// GET /api/appointments/my
// Patient only
// =====================================================
/**
 * @swagger
 * /api/appointments/my:
 *   get:
 *     summary: Get patient's appointments
 *     tags: [Appointments]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Appointments retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Patient access required
 */
router.get(
  "/my",
  protect,
  authorize("patient"),
  getMyAppointments
);
// =====================================================
// GET DOCTOR APPOINTMENTS
// GET /api/appointments/doctor
// Doctor only
// =====================================================
/**
 * @swagger
 * /api/appointments/doctor:
 *   get:
 *     summary: Get appointments assigned to the logged-in doctor
 *     tags: [Appointments]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Doctor appointments retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Doctor access required
 *       404:
 *         description: Doctor profile not found
 */
router.get(
  "/doctor",
  protect,
  authorize("doctor"),
  getDoctorAppointments
);
// =====================================================
// GET APPOINTMENT BY ID
// GET /api/appointments/:id
// Doctor / Admin only
// =====================================================
/**
 * @swagger
 * /api/appointments/{id}:
 *   get:
 *     summary: Get appointment details by ID
 *     tags: [Appointments]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Appointment retrieved successfully
 *       400:
 *         description: Invalid appointment ID
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Appointment not found
 */
router.get(
  "/:id",
  protect,
  authorize("doctor", "admin"),
  getAppointmentById
);
// Admin route
/**
 * @swagger
 * /api/appointments:
 *   get:
 *     summary: Get all appointments
 *     tags: [Appointments]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: All appointments retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 */
router.get(
  "/",
  protect,
  authorize("admin"),
  getAllAppointments
);
//Pending approve status
/**
 * @swagger
 * /api/appointments/{id}/status:
 *   patch:
 *     summary: Update appointment status
 *     tags: [Appointments]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         example: 6aa411874ec00bdfd7b12597
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum:
 *                   - pending
 *                   - confirmed
 *                   - completed
 *                   - cancelled
 *                 example: confirmed
 *     responses:
 *       200:
 *         description: Appointment status updated successfully
 *       400:
 *         description: Invalid status transition
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Appointment not found
 */
router.patch(
  "/:id/status",
  protect,
  authorize("doctor", "admin"),
  updateAppointmentStatus
);
//Cancel
/**
 * @swagger
 * /api/appointments/{id}/cancel:
 *   patch:
 *     summary: Cancel an appointment
 *     tags: [Appointments]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         example: 6aa411874ec00bdfd7b12597
 *     responses:
 *       200:
 *         description: Appointment cancelled successfully
 *       400:
 *         description: Appointment cannot be cancelled
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Appointment not found
 */
router.patch(
  "/:id/cancel",
  protect,
  authorize("patient"),
  cancelAppointment
);
module.exports = router;