const express = require("express");

const {
  getMyProfile,
  updateMyProfile,
  getPatientById,
} = require("../controllers/patientController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// Patient's own profile
/**
 * @swagger
 * /api/patients/me:
 *   get:
 *     summary: Get current patient's profile
 *     tags: [Patients]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Patient profile
 *       401:
 *         description: Authentication required
 */
router.get(
  "/me",
  protect,
  authorize("patient"),
  getMyProfile
);

/**
 * @swagger
 * /api/patients/me:
 *   put:
 *     summary: Update current patient's profile
 *     tags: [Patients]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *               gender:
 *                 type: string
 *               phone:
 *                 type: string
 *               address:
 *                 type: string
 *               bloodGroup:
 *                 type: string
 *               emergencyContact:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       401:
 *         description: Authentication required
 */

router.put(
  "/me",
  protect,
  authorize("patient"),
  updateMyProfile
);
// Doctor/Admin - Get patient by ID
router.get(
  "/:id",
  protect,
  authorize("doctor", "admin"),
  getPatientById
);
module.exports = router;