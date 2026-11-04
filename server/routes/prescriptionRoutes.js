const express = require("express");

const {
  createPrescription,
  getMyPrescriptions,
  getDoctorPrescriptions,
  getAllPrescriptions,
  downloadPrescriptionPdf,
} = require("../controllers/prescriptionController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// Doctor creates prescription
/**
 * @swagger
 * /api/prescriptions:
 *   post:
 *     summary: Create a prescription
 *     tags: [Prescriptions]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - patient
 *               - appointment
 *               - medicines
 *             properties:
 *               patient:
 *                 type: string
 *                 example: 6a9d9a3c9d8424f9a602c957
 *               appointment:
 *                 type: string
 *                 example: 6aa411874ec00bdfd7b12597
 *               medicines:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - name
 *                     - dosage
 *                     - frequency
 *                     - duration
 *                   properties:
 *                     name:
 *                       type: string
 *                       example: Paracetamol
 *                     dosage:
 *                       type: string
 *                       example: 500mg
 *                     frequency:
 *                       type: string
 *                       example: Twice daily
 *                     duration:
 *                       type: string
 *                       example: 5 days
 *                     instructions:
 *                       type: string
 *                       example: Take after meals
 *               diagnosis:
 *                 type: string
 *                 example: Viral infection
 *               notes:
 *                 type: string
 *                 example: Drink plenty of water
 *     responses:
 *       201:
 *         description: Prescription created successfully
 *       400:
 *         description: Validation error
 *       403:
 *         description: Doctor access required
 *       404:
 *         description: Resource not found
 *       409:
 *         description: Prescription already exists
 */
router.post(
  "/",
  protect,
  authorize("doctor"),
  createPrescription
);

router.get(
  "/:id/pdf",
  protect,
  authorize("patient", "doctor", "admin"),
  downloadPrescriptionPdf
);

// Patient sees own prescriptions
/**
 * @swagger
 * /api/prescriptions/my:
 *   get:
 *     summary: Get my prescriptions
 *     tags: [Prescriptions]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Patient prescriptions retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Patient access required
 */
router.get(
  "/my",
  protect,
  authorize("patient"),
  getMyPrescriptions
);

// Doctor sees own prescriptions
/**
 * @swagger
 * /api/prescriptions/doctor:
 *   get:
 *     summary: Get doctor's prescriptions
 *     tags: [Prescriptions]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Doctor prescriptions retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Doctor access required
 */
router.get(
  "/doctor",
  protect,
  authorize("doctor"),
  getDoctorPrescriptions
);

// Admin sees all prescriptions
/**
 * @swagger
 * /api/prescriptions:
 *   get:
 *     summary: Get all prescriptions
 *     tags: [Prescriptions]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: All prescriptions retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 */
router.get(
  "/",
  protect,
  authorize("admin"),
  getAllPrescriptions
);

module.exports = router;