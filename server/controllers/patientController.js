const Patient = require("../models/Patient");

// ===============================
// GET MY PATIENT PROFILE
// ===============================
const getMyProfile = async (req, res) => {
  try {
    const patient = await Patient.findOne({
      user: req.user._id,
    }).populate("user", "name email role status");

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        patient,
      },
    });
  } catch (error) {
    console.error("Get patient profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// CREATE / UPDATE MY PROFILE
// ===============================
const updateMyProfile = async (req, res) => {
  try {
    const {
      dateOfBirth,
      gender,
      phone,
      address,
      bloodGroup,
      emergencyContact,
    } = req.body;

    const patient = await Patient.findOneAndUpdate(
      {
        user: req.user._id,
      },
      {
        $set: {
          dateOfBirth,
          gender,
          phone,
          address,
          bloodGroup,
          emergencyContact,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    ).populate("user", "name email role status");

    return res.status(200).json({
      success: true,
      message: "Patient profile updated successfully",
      data: {
        patient,
      },
    });
  } catch (error) {
    console.error("Update patient profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
// ===============================
// GET PATIENT BY ID
// Doctor / Admin only
// ===============================
const getPatientById = async (req, res) => {
  try {
    const { id } = req.params;

    const patient = await Patient.findById(id).populate(
      "user",
      "name email role status"
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        patient,
      },
    });
  } catch (error) {
    console.error("Get patient by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  getPatientById,
};