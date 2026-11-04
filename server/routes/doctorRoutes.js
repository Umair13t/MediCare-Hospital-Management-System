const express = require("express");

const {
  getMyProfile,
  updateMyProfile,
  updateMyAvailability,
  createDoctor,
   getAllDoctors,
  getDoctorById,
  getFeaturedDoctors,
  getFeaturedDoctorById,
  deactivateDoctor,
  activateDoctor,
  updateDoctorFeaturedStatus,
  uploadMyProfileImage,
} = require("../controllers/doctorController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const uploadDir = path.join(__dirname, "../uploads/doctors");

fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    cb(
      null,
      `doctor-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`
    );
  },
});

const uploadDoctorImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (allowedTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    cb(new Error("Only JPG, PNG, and WebP images are allowed."));
  },
});

// ===============================
// DOCTOR SELF
// ===============================
/**
 * @swagger
 * /api/doctors/me:
 *   get:
 *     summary: Get current doctor's profile
 *     tags: [Doctors]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Doctor profile
 */
router.get(
  "/me",
  protect,
  authorize("doctor"),
  getMyProfile
);
/**
 * @swagger
 * /api/doctors/me:
 *   put:
 *     summary: Update current doctor's profile
 *     tags: [Doctors]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               specialization:
 *                 type: string
 *               qualification:
 *                 type: string
 *               experience:
 *                 type: number
 *               consultationFee:
 *                 type: number
 *               bio:
 *                 type: string
 *               available:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Doctor profile updated
 */
router.put(
  "/me",
  protect,
  authorize("doctor"),
  updateMyProfile
);

 // DOCTOR: UPDATE MY AVAILABILITY
router.patch(
  "/me/availability",
  protect,
  authorize("doctor"),
  updateMyAvailability
);
// ===============================
// ADMIN DOCTOR MANAGEMENT
// ===============================

router.post(
  "/",
  protect,
  authorize("admin"),
  createDoctor
);
/**
 * @swagger
 * /api/doctors:
 *   get:
 *     summary: Get all doctors
 *     tags: [Doctors]
 *     responses:
 *       200:
 *         description: List of doctors
 */
router.get(
  "/",
  protect,
  authorize("admin", "doctor", "patient"),
  getAllDoctors
);
// PUBLIC: FEATURED DOCTORS
router.get("/public", getFeaturedDoctors);
router.get("/public/:id", getFeaturedDoctorById);
router.post(
  "/me/image",
  protect,
  authorize("doctor"),
  uploadDoctorImage.single("image"),
  uploadMyProfileImage
);
/**
 * @swagger
 * /api/doctors/{id}:
 *   get:
 *     summary: Get doctor by ID
 *     tags: [Doctors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Doctor found
 *       404:
 *         description: Doctor not found
 */
router.get(
  "/:id",
  protect,
  authorize("admin", "doctor", "patient"),
  getDoctorById
);
router.delete(
  "/:id",
  protect,
  authorize("admin"),
  deactivateDoctor
);

router.patch(
  "/:id/activate",
  protect,
  authorize("admin"),
  activateDoctor
);
router.patch(
  "/:id/featured",
  protect,
  authorize("admin"),
  updateDoctorFeaturedStatus
);

module.exports = router;