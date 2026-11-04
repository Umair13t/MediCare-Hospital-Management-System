const express = require("express");

const {
  createMedicalRecord,
  getMyMedicalRecords,
  getDoctorMedicalRecords,
  getPatientMedicalRecordsForDoctor,
  getAllMedicalRecords,
  downloadMedicalRecordPdf,
} = require("../controllers/medicalRecordController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// Doctor creates medical record
/**
 * @swagger
 * /api/medical-records:
 *   post:
 *     summary: Create a medical record
 *     tags: [Medical Records]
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
 *               - diagnosis
 *             properties:
 *               patient:
 *                 type: string
 *                 example: 6a9d9a3c9d8424f9a602c957
 *               appointment:
 *                 type: string
 *                 example: 6aa411874ec00bdfd7b12597
 *               diagnosis:
 *                 type: string
 *                 example: Mild hypertension
 *               symptoms:
 *                 type: string
 *                 example: Headache and dizziness
 *               treatment:
 *                 type: string
 *                 example: Medication and lifestyle changes
 *               notes:
 *                 type: string
 *                 example: Follow-up after two weeks
 *     responses:
 *       201:
 *         description: Medical record created successfully
 *       400:
 *         description: Validation error
 *       403:
 *         description: Doctor access required
 *       404:
 *         description: Resource not found
 *       409:
 *         description: Medical record already exists
 */
router.post(
  "/",
  protect,
  authorize("doctor"),
  createMedicalRecord
);

// Patient sees own medical records
/**
 * @swagger
 * /api/medical-records/my:
 *   get:
 *     summary: Get my medical records
 *     tags: [Medical Records]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Patient medical records retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Patient access required
 */
router.get(
  "/my",
  protect,
  authorize("patient"),
  getMyMedicalRecords
);

// Doctor sees records created by himself
/**
 * @swagger
 * /api/medical-records/doctor:
 *   get:
 *     summary: Get doctor's medical records
 *     tags: [Medical Records]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Doctor medical records retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Doctor access required
 */
router.get(
  "/doctor",
  protect,
  authorize("doctor"),
  getDoctorMedicalRecords
);



// Doctor sees medical records of a specific patient
router.get(
  "/patient/:patientId",
  protect,
  authorize("doctor"),
  getPatientMedicalRecordsForDoctor
);

// Download medical record PDF
router.get(
  "/:id/pdf",
  protect,
  authorize("patient", "doctor", "admin"),
  downloadMedicalRecordPdf
);

// Admin sees all medical records
/**
 * @swagger
 * /api/medical-records:
 *   get:
 *     summary: Get all medical records
 *     tags: [Medical Records]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: All medical records retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 */
router.get(
  "/",
  protect,
  authorize("admin"),
  getAllMedicalRecords
);

module.exports = router;