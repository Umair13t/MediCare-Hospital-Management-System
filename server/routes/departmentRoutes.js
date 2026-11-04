
const express = require("express");

const {
  createDepartment,
  getAllDepartments,
  getAllDepartmentsAdmin,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
  activateDepartment,
} = require("../controllers/departmentController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// Any logged-in user can view departments
/**
 * @swagger
 * /api/departments:
 *   get:
 *     summary: Get all departments
 *     tags: [Departments]
 *     responses:
 *       200:
 *         description: List of departments
 */
router.get("/", protect, getAllDepartments);

router.patch(
  "/:id/activate",
  protect,
  authorize("admin"),
  activateDepartment
);

/**
 * @swagger
 * /api/departments/{id}:
 *   get:
 *     summary: Get department by ID
 *     tags: [Departments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Department found
 *       404:
 *         description: Department not found
 */
router.get("/:id", protect, getDepartmentById);
router.get(
  "/admin/all",
  protect,
  authorize("admin"),
  getAllDepartmentsAdmin
);

// Admin only
/**
 * @swagger
 * /api/departments:
 *   post:
 *     summary: Create department
 *     tags: [Departments]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: Cardiology
 *               description:
 *                 type: string
 *                 example: Heart and cardiovascular department
 *     responses:
 *       201:
 *         description: Department created
 *       409:
 *         description: Department already exists
 */
router.post("/", protect, authorize("admin"), createDepartment);
router.put("/:id", protect, authorize("admin"), updateDepartment);
router.delete("/:id", protect, authorize("admin"), deleteDepartment);

module.exports = router;