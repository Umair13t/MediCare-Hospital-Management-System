const mongoose = require("mongoose");

const Appointment = require("../models/Appointment");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Department = require("../models/Department");
const Notification = require("../models/Notification");

// =====================================================
// CREATE APPOINTMENT
// POST /api/appointments
// Patient only
// =====================================================
const createAppointment = async (req, res) => {
  try {
    const {
      doctor,
      department,
      appointmentDate,
      reason,
    } = req.body;

    // ---------------------------------------------
    // 1. Validate required fields
    // ---------------------------------------------
    if (!doctor || !department || !appointmentDate) {
      return res.status(400).json({
        success: false,
        message: "Doctor, department and appointment date are required",
      });
    }

    // ---------------------------------------------
    // 2. Validate ObjectIds
    // ---------------------------------------------
    if (
      !mongoose.Types.ObjectId.isValid(doctor) ||
      !mongoose.Types.ObjectId.isValid(department)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor or department ID",
      });
    }

    // ---------------------------------------------
    // 3. Get patient from authenticated user
    // NEVER trust patient ID from request body
    // ---------------------------------------------
    const patient = await Patient.findOne({
      user: req.user._id,
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient profile not found",
      });
    }

    // ---------------------------------------------
    // 4. Validate appointment date
    // ---------------------------------------------
    const appointmentTime = new Date(appointmentDate);

    if (Number.isNaN(appointmentTime.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment date",
      });
    }

    // ---------------------------------------------
    // 5. Prevent booking in the past
    // ---------------------------------------------
    if (appointmentTime <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Appointment date must be in the future",
      });
    }

    // ---------------------------------------------
    // 6. Validate doctor
    // ---------------------------------------------
    const doctorProfile = await Doctor.findById(doctor);

    if (!doctorProfile) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    // ---------------------------------------------
    // 7. Doctor must be available
    // ---------------------------------------------
    if (!doctorProfile.available) {
      return res.status(400).json({
        success: false,
        message: "Doctor is currently unavailable",
      });
    }

    // ---------------------------------------------
    // 8. Validate department
    // ---------------------------------------------
    const departmentProfile = await Department.findById(department);

    if (!departmentProfile) {
      return res.status(404).json({
        success: false,
        message: "Department not found",
      });
    }

    // ---------------------------------------------
    // 9. Department must be active
    // ---------------------------------------------
    if (departmentProfile.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "Department is currently inactive",
      });
    }

    // ---------------------------------------------
    // 10. Doctor must belong to selected department
    // ---------------------------------------------
    if (
      doctorProfile.department.toString() !==
      departmentProfile._id.toString()
    ) {
      return res.status(400).json({
        success: false,
        message: "Doctor does not belong to the selected department",
      });
    }
    // ---------------------------------------------
// 10.1. Validate appointment reason
// ---------------------------------------------
if (reason && typeof reason !== "string") {
  return res.status(400).json({
    success: false,
    message: "Appointment reason must be a string",
  });
}

if (reason && reason.trim().length > 500) {
  return res.status(400).json({
    success: false,
    message: "Appointment reason cannot exceed 500 characters",
  });
}

    // ---------------------------------------------
    // 11. Prevent duplicate appointment
    // ---------------------------------------------
    const existingAppointment = await Appointment.findOne({
      doctor: doctorProfile._id,
      appointmentDate: appointmentTime,
      status: { $ne: "cancelled" },
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: "Doctor already has an appointment at this time",
      });
    }

    // ---------------------------------------------
    // 12. Create appointment
    // ---------------------------------------------
    const appointment = await Appointment.create({
      patient: patient._id,
      doctor: doctorProfile._id,
      department: departmentProfile._id,
      appointmentDate: appointmentTime,
      reason: reason || "",
    });
// ---------------------------------------------
// 12.1. Notify doctor about new appointment
await Notification.create({
  recipient: doctorProfile.user,
  title: "New Appointment Request",
  message: "You have a new appointment request from a patient.",
  type: "appointment",
  relatedId: appointment._id,
});
    // ---------------------------------------------
    // 13. Return safe populated response
    // ---------------------------------------------
    const populatedAppointment = await Appointment.findById(
      appointment._id
    )
      .populate({
        path: "doctor",
        select: "user department specialization qualification experience",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "department",
        select: "name status",
      });

    return res.status(201).json({
      success: true,
      message: "Appointment booked successfully",
      data: {
        appointment: populatedAppointment,
      },
    });
  } catch (error) {
    // ---------------------------------------------
    // Handle MongoDB duplicate-key race condition
    // ---------------------------------------------
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Doctor already has an appointment at this time",
      });
    }

    console.error("Create Appointment Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create appointment",
    });
  }
};

// ---------------------------------------------
// =====================================================
// GET MY APPOINTMENTS
// GET /api/appointments/my
// Patient only
// =====================================================
const getMyAppointments = async (req, res) => {
  try {
    // Find logged-in patient's profile
    const patient = await Patient.findOne({
      user: req.user._id,
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient profile not found",
      });
    }

    // Get only this patient's appointments
    const appointments = await Appointment.find({
      patient: patient._id,
    })
      .populate({
        path: "doctor",
        select: "user specialization qualification experience consultationFee",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "department",
        select: "name status",
      })
      .sort({ appointmentDate: 1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: {
        appointments,
      },
    });
  } catch (error) {
    console.error("Get My Appointments Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch appointments",
    });
  }
};
// =====================================================
// GET DOCTOR APPOINTMENTS
// GET /api/appointments/doctor
// Doctor only
// =====================================================
const getDoctorAppointments = async (req, res) => {
  try {
    // Find logged-in doctor's profile
    const doctor = await Doctor.findOne({
      user: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    // Get only this doctor's appointments
    const appointments = await Appointment.find({
      doctor: doctor._id,
    })
      .populate({
        path: "patient",
        select: "user dateOfBirth gender phone bloodGroup emergencyContact",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "department",
        select: "name status",
      })
      .sort({ appointmentDate: 1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: {
        appointments,
      },
    });
  } catch (error) {
    console.error("Get Doctor Appointments Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch doctor appointments",
    });
  }
};
// ===============================
// GET ALL APPOINTMENTS — ADMIN
// ===============================
const getAllAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate({
        path: "patient",
        select: "user dateOfBirth gender phone bloodGroup emergencyContact",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "doctor",
        select:
          "user department specialization qualification experience consultationFee available",
        populate: [
          {
            path: "user",
            select: "name email",
          },
          {
            path: "department",
            select: "name status",
          },
        ],
      })
      .populate({
        path: "department",
        select: "name status",
      })
      .sort({ appointmentDate: 1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: {
        appointments,
      },
    });
  } catch (error) {
    console.error("Get all appointments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch appointments",
    });
  }
};
// ===============================
// UPDATE APPOINTMENT STATUS
// DOCTOR / ADMIN
// ===============================
const updateAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
const { status } = req.body;

// 1. Validate appointment ID
if (!mongoose.Types.ObjectId.isValid(id)) {
  return res.status(400).json({
    success: false,
    message: "Invalid appointment ID",
  });
}

// 2. Validate status
const allowedStatuses = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
];

if (!allowedStatuses.includes(status)) {
  return res.status(400).json({
    success: false,
    message: "Invalid appointment status",
  });
}

// 3. Find appointment FIRST
const appointment = await Appointment.findById(id);

if (!appointment) {
  return res.status(404).json({
    success: false,
    message: "Appointment not found",
  });
}
// 4.0. Doctor can only manage their own appointments
if (req.user.role === "doctor") {
  const doctorProfile = await Doctor.findOne({
    user: req.user._id,
  });

  if (!doctorProfile) {
    return res.status(404).json({
      success: false,
      message: "Doctor profile not found",
    });
  }

  if (appointment.doctor.toString() !== doctorProfile._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to manage this appointment",
    });
  }
}

// 4. NOW validate transition
const validTransitions = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

if (!validTransitions[appointment.status].includes(status)) {
  return res.status(400).json({
    success: false,
    message: `Cannot change appointment status from ${appointment.status} to ${status}`,
  });
}
    // 5. Update status
    appointment.status = status;

    await appointment.save();
    // ---------------------------------------------
// ---------------------------------------------
// Notify patient about status change
// ---------------------------------------------
const patientProfile = await Patient.findById(appointment.patient);

if (patientProfile) {
  let notificationTitle = "";
  let notificationMessage = "";

  if (status === "confirmed") {
    notificationTitle = "Appointment Confirmed";
    notificationMessage =
      "Your appointment has been confirmed by the doctor.";
  }

  if (status === "cancelled") {
    notificationTitle = "Appointment Cancelled";
    notificationMessage =
      "Your appointment has been cancelled.";
  }

  if (status === "completed") {
    notificationTitle = "Appointment Completed";
    notificationMessage =
      "Your appointment has been marked as completed.";
  }

  if (notificationTitle) {
    await Notification.create({
      recipient: patientProfile.user,
      title: notificationTitle,
      message: notificationMessage,
      type: "appointment",
      relatedId: appointment._id,
    });
  }
}

    // 6. Populate response
    await appointment.populate([
      {
        path: "patient",
        select: "user dateOfBirth gender phone bloodGroup emergencyContact",
        populate: {
          path: "user",
          select: "name email",
        },
      },
      {
        path: "doctor",
        select: "user department specialization qualification",
        populate: {
          path: "user",
          select: "name email",
        },
      },
      {
        path: "department",
        select: "name status",
      },
    ]);

    return res.status(200).json({
      success: true,
      message: "Appointment status updated successfully",
      data: {
        appointment,
      },
    });
  } catch (error) {
    console.error("Update appointment status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update appointment status",
    });
  }
};
// =====================================================
// GET APPOINTMENT BY ID
// GET /api/appointments/:id
// Doctor / Admin only
// =====================================================
const getAppointmentById = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Validate appointment ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID",
      });
    }

    // 2. Find appointment with complete details
    const appointment = await Appointment.findById(id)
      .populate({
        path: "patient",
        select:
          "user dateOfBirth gender phone bloodGroup emergencyContact",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "doctor",
        select:
          "user department specialization qualification experience consultationFee available bio image",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "department",
        select: "name status",
      });

    // 3. Appointment not found
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // 4. Doctor can only view their own appointments
    if (req.user.role === "doctor") {
      const doctorProfile = await Doctor.findOne({
        user: req.user._id,
      });

      if (!doctorProfile) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      if (
        appointment.doctor._id.toString() !==
        doctorProfile._id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to view this appointment",
        });
      }
    }

    // 5. Return appointment
    return res.status(200).json({
      success: true,
      data: {
        appointment,
      },
    });
  } catch (error) {
    console.error("Get Appointment By ID Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch appointment",
    });
  }
};
// ===============================
// CANCEL APPOINTMENT — PATIENT
// ===============================
const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    // ---------------------------------------------
   // Validate appointment ID
   // ---------------------------------------------
    if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
    success: false,
    message: "Invalid appointment ID",
    });
}

    // 1. Find patient profile
    const patient = await Patient.findOne({
      user: req.user._id,
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient profile not found",
      });
    }

    // 2. Find appointment
    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // 3. Patient can cancel only their own appointment
    if (appointment.patient.toString() !== patient._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this appointment",
      });
    }

    // 4. Prevent cancellation of completed appointment
    if (appointment.status === "completed") {
      return res.status(400).json({
        success: false,
        message: "Completed appointment cannot be cancelled",
      });
    }

    // 5. Prevent cancelling already cancelled appointment
    if (appointment.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Appointment is already cancelled",
      });
    }

    // 6. Cancel appointment
    appointment.status = "cancelled";

    await appointment.save();
    // ---------------------------------------------
// Notify doctor about cancellation
// ---------------------------------------------
const doctorProfile = await Doctor.findById(appointment.doctor);

if (doctorProfile) {
  await Notification.create({
    recipient: doctorProfile.user,
    title: "Appointment Cancelled",
    message: "A patient has cancelled an appointment.",
    type: "appointment",
    relatedId: appointment._id,
  });
}

    return res.status(200).json({
      success: true,
      message: "Appointment cancelled successfully",
      data: {
        appointment,
      },
    });
  } catch (error) {
    console.error("Cancel appointment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel appointment",
    });
  }
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  getAllAppointments,
  getAppointmentById,
  updateAppointmentStatus,
  cancelAppointment,
};