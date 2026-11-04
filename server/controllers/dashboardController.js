const User = require("../models/User");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Department = require("../models/Department");
const Appointment = require("../models/Appointment");
const MedicalRecord = require("../models/MedicalRecord");
const Prescription = require("../models/Prescription");

// =====================================================
// Admin Dashboard
// =====================================================

const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      totalPatients,
      totalDoctors,
      totalDepartments,
      totalAppointments,
      pendingAppointments,
      confirmedAppointments,
      completedAppointments,
      cancelledAppointments,
      totalMedicalRecords,
      totalPrescriptions,
      recentAppointments,
      upcomingAppointments,
      monthlyAppointmentCounts,
    ] = await Promise.all([
      User.countDocuments(),
      Patient.countDocuments(),
      Doctor.countDocuments(),
      Department.countDocuments(),
      Appointment.countDocuments(),
      Appointment.countDocuments({ status: "pending" }),
      Appointment.countDocuments({ status: "confirmed" }),
      Appointment.countDocuments({ status: "completed" }),
      Appointment.countDocuments({ status: "cancelled" }),
      MedicalRecord.countDocuments(),
      Prescription.countDocuments(),

      // Latest appointments for admin dashboard
      Appointment.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate({
          path: "patient",
          select: "user",
          populate: {
            path: "user",
            select: "name",
          },
        })
        .populate({
          path: "doctor",
          select: "user specialization",
          populate: {
            path: "user",
            select: "name",
          },
        })
        .populate({
          path: "department",
          select: "name",
        }),

      // Next 5 scheduled appointments
      Appointment.find({
        status: { $in: ["pending", "confirmed"] },
        appointmentDate: { $gte: new Date() },
      })
        .sort({ appointmentDate: 1 })
        .limit(5)
        .populate({
          path: "patient",
          select: "user",
          populate: { path: "user", select: "name" },
        })
        .populate({
          path: "doctor",
          select: "user specialization",
          populate: { path: "user", select: "name" },
        })
        .populate({
          path: "department",
          select: "name",
        }),

      // Monthly appointment creation counts for the last 6 months
      Appointment.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(
                Date.UTC(
                  new Date().getUTCFullYear(),
                  new Date().getUTCMonth() - 5,
                  1
                )
              ),
            },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    // Build all six month labels, including zero-count months
    const currentDate = new Date();

    const appointmentTrends = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(
        Date.UTC(
          currentDate.getUTCFullYear(),
          currentDate.getUTCMonth() - 5 + index,
          1
        )
      );

      const year = date.getUTCFullYear();
      const month = date.getUTCMonth() + 1;

      const result = monthlyAppointmentCounts.find(
        (item) => item._id.year === year && item._id.month === month
      );

      return {
        month: date.toLocaleDateString("en-US", {
          month: "short",
          timeZone: "UTC",
        }),
        year,
        count: result?.count ?? 0,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalPatients,
          totalDoctors,
          totalDepartments,
          totalAppointments,
          totalMedicalRecords,
          totalPrescriptions,
        },

        appointments: {
          pending: pendingAppointments,
          confirmed: confirmedAppointments,
          completed: completedAppointments,
          cancelled: cancelledAppointments,
        },

        recentAppointments,
        upcomingAppointments,
        appointmentTrends,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch admin dashboard",
    });
  }
};

// =====================================================
// Doctor Dashboard
// =====================================================

const getDoctorDashboard = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({
      user: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    const [
      totalAppointments,
      pendingAppointments,
      confirmedAppointments,
      completedAppointments,
      totalMedicalRecords,
      totalPrescriptions,
    ] = await Promise.all([
      Appointment.countDocuments({ doctor: doctor._id }),
      Appointment.countDocuments({
        doctor: doctor._id,
        status: "pending",
      }),
      Appointment.countDocuments({
        doctor: doctor._id,
        status: "confirmed",
      }),
      Appointment.countDocuments({
        doctor: doctor._id,
        status: "completed",
      }),
      MedicalRecord.countDocuments({
        doctor: doctor._id,
      }),
      Prescription.countDocuments({
        doctor: doctor._id,
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalAppointments,
          totalMedicalRecords,
          totalPrescriptions,
        },

        appointments: {
          pending: pendingAppointments,
          confirmed: confirmedAppointments,
          completed: completedAppointments,
        },
      },
    });
  } catch (error) {
    console.error("Doctor dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch doctor dashboard",
    });
  }
};

// =====================================================
// Patient Dashboard
// =====================================================

const getPatientDashboard = async (req, res) => {
  try {
    const patient = await Patient.findOne({
      user: req.user._id,
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient profile not found",
      });
    }

    const [
      totalAppointments,
      pendingAppointments,
      confirmedAppointments,
      completedAppointments,
      totalMedicalRecords,
      totalPrescriptions,
    ] = await Promise.all([
      Appointment.countDocuments({ patient: patient._id }),
      Appointment.countDocuments({
        patient: patient._id,
        status: "pending",
      }),
      Appointment.countDocuments({
        patient: patient._id,
        status: "confirmed",
      }),
      Appointment.countDocuments({
        patient: patient._id,
        status: "completed",
      }),
      MedicalRecord.countDocuments({
        patient: patient._id,
      }),
      Prescription.countDocuments({
        patient: patient._id,
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalAppointments,
          totalMedicalRecords,
          totalPrescriptions,
        },

        appointments: {
          pending: pendingAppointments,
          confirmed: confirmedAppointments,
          completed: completedAppointments,
        },
      },
    });
  } catch (error) {
    console.error("Patient dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch patient dashboard",
    });
  }
};

module.exports = {
  getAdminDashboard,
  getDoctorDashboard,
  getPatientDashboard,
};