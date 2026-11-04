const Department = require("../models/Department");

// ===============================
// CREATE DEPARTMENT (admin only)
// ===============================
const createDepartment = async (req, res) => {
  try {
    const { name, description } = req.body;

   
if (typeof name !== "string" || !name.trim()) {
  return res.status(400).json({
    success: false,
    message: "Department name is required",
  });
}

const normalizedName = name.trim();

if (normalizedName.length < 2 || normalizedName.length > 100) {
  return res.status(400).json({
    success: false,
    message: "Department name must be between 2 and 100 characters",
  });
}

if (
  description !== undefined &&
  (typeof description !== "string" || description.length > 500)
) {
  return res.status(400).json({
    success: false,
    message: "Description must be a string with at most 500 characters",
  });
}


    const department = await Department.create({
      name: normalizedName,
      description: description?.trim() || "",
    });

    return res.status(201).json({
      success: true,
      message: "Department created successfully",
      data: { department },
    });
  } catch (error) {
    console.error("Create department error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// GET ALL DEPARTMENTS (public/any logged-in user)
// ===============================
const getAllDepartments = async (req, res) => {
  try {
    const departments = await Department.find({
      status: "active",
    }).sort({ name: 1 });

    return res.status(200).json({
      success: true,
      data: { departments },
    });
  } catch (error) {
    console.error("Get departments error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


/* ===============================
   ADMIN: GET ALL DEPARTMENTS
   Includes active and inactive
================================ */
const getAllDepartmentsAdmin = async (req, res) => {
  try {
    const departments = await Department.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: departments.length,
      data: { departments },
    });
  } catch (error) {
    console.error("Admin get departments error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


// ===============================
// GET SINGLE DEPARTMENT
// ===============================
const getDepartmentById = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: { department },
    });
  } catch (error) {
    console.error("Get department error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// UPDATE DEPARTMENT (admin only)
// ===============================
const updateDepartment = async (req, res) => {
  try {
    const { name, description, status } = req.body;
    
if (
  name !== undefined &&
  (typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 100)
) {
  return res.status(400).json({
    success: false,
    message: "Department name must be between 2 and 100 characters",
  });
}

if (
  description !== undefined &&
  (typeof description !== "string" || description.length > 500)
) {
  return res.status(400).json({
    success: false,
    message: "Description must be a string with at most 500 characters",
  });
}

if (
  status !== undefined &&
  !["active", "inactive"].includes(status)
) {
  return res.status(400).json({
    success: false,
    message: "Status must be active or inactive",
  });
}


    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found",
      });
    }
    
if (name !== undefined) {
  const normalizedName = name.trim();

  const duplicate = await Department.findOne({
    name: normalizedName,
    _id: { $ne: department._id },
  });

  if (duplicate) {
    return res.status(409).json({
      success: false,
      message: "Department name already exists",
    });
  }

  department.name = normalizedName;
}

if (description !== undefined) {
  department.description = description.trim();
}

if (status !== undefined) {
  department.status = status;
}


    await department.save();

    return res.status(200).json({
      success: true,
      message: "Department updated successfully",
      data: { department },
    });
  } catch (error) {
    console.error("Update department error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Department name already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// DELETE DEPARTMENT (admin only)
// ===============================
const deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found",
      });
    }

    // Soft delete — better than removing doctors' references
    department.status = "inactive";
    await department.save();

    return res.status(200).json({
      success: true,
      message: "Department deactivated successfully",
    });
  } catch (error) {
    console.error("Delete department error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


const activateDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found",
      });
    }

    if (department.status === "active") {
      return res.status(200).json({
        success: true,
        message: "Department is already active",
        data: { department },
      });
    }

    department.status = "active";
    await department.save();

    return res.status(200).json({
      success: true,
      message: "Department activated successfully",
      data: { department },
    });
  } catch (error) {
    console.error("Activate department error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


module.exports = {
  createDepartment,
  getAllDepartments,
  getAllDepartmentsAdmin,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
  activateDepartment,
};