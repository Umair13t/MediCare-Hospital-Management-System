const PDFDocument = require("pdfkit");
const mongoose = require("mongoose");

const Prescription = require("../models/Prescription");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Notification = require("../models/Notification");

// =====================================================
// Create Prescription
// Doctor only
// =====================================================

const createPrescription = async (req, res) => {
  try {
    const {
      patient,
      appointment,
      medicines,
      diagnosis,
      notes,
    } = req.body;

    // 1. Required fields
    if (!patient || !appointment || !medicines) {
      return res.status(400).json({
        success: false,
        message: "Patient, appointment and medicines are required",
      });
    }

    // 2. Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(patient) ||
      !mongoose.Types.ObjectId.isValid(appointment)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient or appointment ID",
      });
    }

    // 3. Validate medicines
    if (!Array.isArray(medicines) || medicines.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one medicine is required",
      });
    }

    // 4. Get authenticated doctor
    const doctor = await Doctor.findOne({
      user: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    // 5. Check patient
    const patientProfile = await Patient.findById(patient);

    if (!patientProfile) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    // 6. Check appointment
    const appointmentRecord = await Appointment.findById(appointment);

    if (!appointmentRecord) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // 7. Appointment must belong to this doctor
    if (
      appointmentRecord.doctor.toString() !==
      doctor._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to create prescription for this appointment",
      });
    }

    // 8. Appointment must belong to this patient
    if (
      appointmentRecord.patient.toString() !==
      patientProfile._id.toString()
    ) {
      return res.status(400).json({
        success: false,
        message: "Appointment does not belong to this patient",
      });
    }

    // 9. Prescription only after completed appointment
    if (appointmentRecord.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Prescription can only be created for completed appointment",
      });
    }

    // 10. Prevent duplicate prescription
    const existingPrescription = await Prescription.findOne({
      appointment: appointmentRecord._id,
    });

    if (existingPrescription) {
      return res.status(409).json({
        success: false,
        message: "Prescription already exists for this appointment",
      });
    }

    // 11. Validate medicines
    for (const medicine of medicines) {
      if (
        !medicine.name ||
        !medicine.dosage ||
        !medicine.frequency ||
        !medicine.duration
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Each medicine requires name, dosage, frequency and duration",
        });
      }
    }

    // 12. Create prescription
    const prescription = await Prescription.create({
      patient: patientProfile._id,
      doctor: doctor._id,
      appointment: appointmentRecord._id,
      medicines,
      diagnosis: diagnosis || "",
      notes: notes || "",
    });
await Notification.create({
  recipient: patientProfile.user,
  title: "Prescription Added",
  message: "Your doctor has added a new prescription.",
  type: "prescription",
  relatedId: prescription._id,
});
    // 13. Populate response
    await prescription.populate([
      {
        path: "patient",
        select: "user dateOfBirth gender phone bloodGroup",
        populate: {
          path: "user",
          select: "name email",
        },
      },
      {
        path: "doctor",
        select: "user specialization qualification",
        populate: {
          path: "user",
          select: "name email",
        },
      },
      {
        path: "appointment",
        select: "appointmentDate status reason",
      },
    ]);

    return res.status(201).json({
      success: true,
      message: "Prescription created successfully",
      data: {
        prescription,
      },
    });
  } catch (error) {
    console.error("Create prescription error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Prescription already exists for this appointment",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create prescription",
    });
  }
};

// =====================================================
// Download Prescription PDF
// Patient / Doctor / Admin
// =====================================================

const downloadPrescriptionPdf = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid prescription ID",
      });
    }

    const prescription = await Prescription.findById(id)
      .populate({
        path: "patient",
        select: "user dateOfBirth gender phone bloodGroup",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "doctor",
        select: "user specialization qualification",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "appointment",
        select: "appointmentDate status reason",
      });

    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: "Prescription not found",
      });
    }

    // Patient authorization
    if (req.user.role === "patient") {
      if (
        !prescription.patient?.user?._id ||
        prescription.patient.user._id.toString() !==
          req.user._id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to download this prescription",
        });
      }
    }

    // Doctor authorization
    if (req.user.role === "doctor") {
      if (
        !prescription.doctor?.user?._id ||
        prescription.doctor.user._id.toString() !==
          req.user._id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to download this prescription",
        });
      }
    }

    const doc = new PDFDocument({
      size: "A4",
      margin: 45,
      bufferPages: true,
    });

    const patientName =
      prescription.patient?.user?.name || "Patient";

    const patientEmail =
      prescription.patient?.user?.email || "N/A";

    const patientPhone =
      prescription.patient?.phone || "N/A";

    const doctorName =
      prescription.doctor?.user?.name || "Doctor";

    const specialization =
      prescription.doctor?.specialization || "N/A";

    const qualification =
      prescription.doctor?.qualification || "N/A";

    const prescriptionDate = prescription.createdAt
      ? new Date(prescription.createdAt).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "N/A";

    const appointmentDate =
      prescription.appointment?.appointmentDate
        ? new Date(
            prescription.appointment.appointmentDate
          ).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "N/A";

    // Navy Blue Theme
    const NAVY = "#0B1F3A";
    const NAVY_LIGHT = "#EAF0F8";
    const BLUE = "#1D4ED8";
    const TEXT = "#1F2937";
    const MUTED = "#6B7280";
    const BORDER = "#D7DEE8";
    const WHITE = "#FFFFFF";
    const WATERMARK = "#DDE4EE";

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="prescription-${prescription._id}.pdf"`
    );

    doc.pipe(res);

    // =========================================================
    // WATERMARK
    // =========================================================

    doc.save();

    doc
      .rotate(-35, {
        origin: [300, 420],
      })
      .fillColor(WATERMARK)
      .fillOpacity(0.45)
      .font("Helvetica-Bold")
      .fontSize(48)
      .text("Omair Developers", 80, 390, {
        width: 440,
        align: "center",
      });

    doc.restore();

    // =========================================================
    // HEADER
    // =========================================================

    doc
      .rect(0, 0, doc.page.width, 105)
      .fill(NAVY);

    doc
      .fillColor(WHITE)
      .font("Helvetica-Bold")
      .fontSize(25)
      .text("MediCare Hospital", 45, 30);

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#DCE6F5")
      .text("Healthcare & Medical Services", 47, 62);

    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor(WHITE)
      .text("PRESCRIPTION", 420, 38, {
        width: 125,
        align: "right",
      });

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#DCE6F5")
      .text(`ID: ${prescription._id}`, 330, 61, {
        width: 215,
        align: "right",
      });

    // Accent line
    doc
      .rect(0, 105, doc.page.width, 5)
      .fill(BLUE);

    let currentY = 135;

    // =========================================================
    // PATIENT + DOCTOR INFORMATION
    // =========================================================

    const boxWidth = 250;
    const boxHeight = 120;

    // Patient Box
    doc
      .roundedRect(45, currentY, boxWidth, boxHeight, 8)
      .fillAndStroke(WHITE, BORDER);

    doc
      .roundedRect(45, currentY, boxWidth, 32, 8)
      .fill(NAVY);

    doc
      .fillColor(WHITE)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("PATIENT INFORMATION", 58, currentY + 10);

    doc
      .fillColor(TEXT)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(patientName, 58, currentY + 47);

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(MUTED)
      .text(`Email: ${patientEmail}`, 58, currentY + 66);

    doc
      .text(`Phone: ${patientPhone}`, 58, currentY + 84);

    // Doctor Box
    doc
      .roundedRect(300, currentY, boxWidth, boxHeight, 8)
      .fillAndStroke(WHITE, BORDER);

    doc
      .roundedRect(300, currentY, boxWidth, 32, 8)
      .fill(NAVY);

    doc
      .fillColor(WHITE)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("DOCTOR INFORMATION", 313, currentY + 10);

    doc
      .fillColor(TEXT)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(doctorName, 313, currentY + 47);

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(MUTED)
      .text(`Specialization: ${specialization}`, 313, currentY + 66);

    doc.text(`Qualification: ${qualification}`, 313, currentY + 84);

    currentY += 145;

    // =========================================================
    // PRESCRIPTION DETAILS
    // =========================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor(NAVY)
      .text("Prescription Details", 45, currentY);

    doc
      .moveTo(45, currentY + 20)
      .lineTo(545, currentY + 20)
      .lineWidth(1)
      .strokeColor(BORDER)
      .stroke();

    currentY += 35;

    doc
      .roundedRect(45, currentY, 500, 58, 7)
      .fillAndStroke(NAVY_LIGHT, BORDER);

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(MUTED)
      .text("PRESCRIPTION DATE", 60, currentY + 13);

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(TEXT)
      .text(prescriptionDate, 60, currentY + 30);

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(MUTED)
      .text("APPOINTMENT DATE", 270, currentY + 13);

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(TEXT)
      .text(appointmentDate, 270, currentY + 30);

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(MUTED)
      .text("STATUS", 440, currentY + 13);

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(BLUE)
      .text(
        prescription.appointment?.status
          ? prescription.appointment.status.toUpperCase()
          : "N/A",
        440,
        currentY + 30
      );

    currentY += 82;

    // =========================================================
    // DIAGNOSIS
    // =========================================================

    if (prescription.diagnosis) {
      doc
        .font("Helvetica-Bold")
        .fontSize(13)
        .fillColor(NAVY)
        .text("Diagnosis", 45, currentY);

      currentY += 22;

      doc
        .roundedRect(45, currentY, 500, 55, 7)
        .fillAndStroke("#F8FAFC", BORDER);

      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(TEXT)
        .text(prescription.diagnosis, 60, currentY + 17, {
          width: 470,
          lineGap: 3,
        });

      currentY += 78;
    }

    // =========================================================
    // MEDICINES
    // =========================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor(NAVY)
      .text("Prescribed Medicines", 45, currentY);

    currentY += 25;

    // Table Header
    doc
      .rect(45, currentY, 500, 30)
      .fill(NAVY);

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(WHITE)
      .text("#", 55, currentY + 10);

    doc.text("Medicine", 78, currentY + 10);

    doc.text("Dosage", 255, currentY + 10);

    doc.text("Frequency", 335, currentY + 10);

    doc.text("Duration", 440, currentY + 10);

    currentY += 30;

    prescription.medicines.forEach((medicine, index) => {
      const rowHeight = medicine.instructions ? 55 : 36;

      if (index % 2 === 0) {
        doc
          .rect(45, currentY, 500, rowHeight)
          .fill("#F8FAFC");
      }

      doc
        .rect(45, currentY, 500, rowHeight)
        .strokeColor(BORDER)
        .lineWidth(0.5)
        .stroke();

      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(TEXT)
        .text(`${index + 1}`, 55, currentY + 12);

      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(medicine.name || "N/A", 78, currentY + 12, {
          width: 165,
        });

      doc
        .font("Helvetica")
        .fontSize(8.5)
        .text(medicine.dosage || "N/A", 255, currentY + 12, {
          width: 70,
        });

      doc.text(medicine.frequency || "N/A", 335, currentY + 12, {
        width: 90,
      });

      doc.text(medicine.duration || "N/A", 440, currentY + 12, {
        width: 90,
      });

      if (medicine.instructions) {
        doc
          .fontSize(8)
          .fillColor(MUTED)
          .text(
            `Instructions: ${medicine.instructions}`,
            78,
            currentY + 31,
            {
              width: 430,
            }
          );
      }

      currentY += rowHeight;
    });

    // =========================================================
    // DOCTOR NOTES
    // =========================================================

    if (prescription.notes) {
      currentY += 22;

      doc
        .font("Helvetica-Bold")
        .fontSize(13)
        .fillColor(NAVY)
        .text("Doctor Notes", 45, currentY);

      currentY += 22;

      doc
        .roundedRect(45, currentY, 500, 65, 7)
        .fillAndStroke("#F8FAFC", BORDER);

      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(TEXT)
        .text(prescription.notes, 60, currentY + 17, {
          width: 470,
          lineGap: 3,
        });
    }

    // =========================================================
    // FOOTER
    // =========================================================

    const footerY = 755;

    doc
      .moveTo(45, footerY)
      .lineTo(545, footerY)
      .lineWidth(1)
      .strokeColor(BORDER)
      .stroke();

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(MUTED)
      .text(
        "This prescription was generated electronically by MediCare Hospital.",
        45,
        footerY + 12,
        {
          width: 500,
          align: "center",
        }
      );

    doc
      .font("Helvetica-Bold")
      .fontSize(8)
      .fillColor(NAVY)
      .text(
        "Omair Developers",
        45,
        footerY + 28,
        {
          width: 500,
          align: "center",
        }
      );

    doc.end();
  } catch (error) {
    console.error(
      "Download prescription PDF error:",
      error
    );

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Failed to generate prescription PDF",
      });
    }
  }
};
// =====================================================
// Patient - My Prescriptions
// =====================================================

const getMyPrescriptions = async (req, res) => {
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

    const prescriptions = await Prescription.find({
      patient: patient._id,
    })
      .populate({
        path: "doctor",
        select: "user specialization qualification",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "appointment",
        select: "appointmentDate status",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: prescriptions.length,
      data: {
        prescriptions,
      },
    });
  } catch (error) {
    console.error("Get my prescriptions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch prescriptions",
    });
  }
};

// =====================================================
// Doctor - My Prescriptions
// =====================================================

const getDoctorPrescriptions = async (req, res) => {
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

    const prescriptions = await Prescription.find({
      doctor: doctor._id,
    })
      .populate({
        path: "patient",
        select: "user dateOfBirth gender phone bloodGroup",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "appointment",
        select: "appointmentDate status",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: prescriptions.length,
      data: {
        prescriptions,
      },
    });
  } catch (error) {
    console.error("Get doctor prescriptions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch prescriptions",
    });
  }
};

// =====================================================
// Admin - All Prescriptions
// =====================================================

const getAllPrescriptions = async (req, res) => {
  try {
    const prescriptions = await Prescription.find()
      .populate({
        path: "patient",
        select: "user",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "doctor",
        select: "user specialization",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "appointment",
        select: "appointmentDate status",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: prescriptions.length,
      data: {
        prescriptions,
      },
    });
  } catch (error) {
    console.error("Get all prescriptions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch prescriptions",
    });
  }
};

module.exports = {
  createPrescription,
  getMyPrescriptions,
  getDoctorPrescriptions,
  getAllPrescriptions,
  downloadPrescriptionPdf,
};