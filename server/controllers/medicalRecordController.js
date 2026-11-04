const mongoose = require("mongoose");
const PDFDocument = require("pdfkit");


const MedicalRecord = require("../models/MedicalRecord");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Notification = require("../models/Notification");

// =====================================================
// CREATE MEDICAL RECORD
// POST /api/medical-records
// Doctor only
// =====================================================
const createMedicalRecord = async (req, res) => {
  try {
    const {
      patient,
      appointment,
      diagnosis,
      symptoms,
      treatment,
      notes,
    } = req.body;

    // 1. Required fields
    if (!patient || !appointment || !diagnosis) {
      return res.status(400).json({
        success: false,
        message: "Patient, appointment and diagnosis are required",
      });
    }

    // 2. Validate ObjectIds
    if (
      !mongoose.Types.ObjectId.isValid(patient) ||
      !mongoose.Types.ObjectId.isValid(appointment)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient or appointment ID",
      });
    }

    // 3. Get authenticated doctor
    const doctor = await Doctor.findOne({
      user: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    // 4. Validate patient
    const patientProfile = await Patient.findById(patient);

    if (!patientProfile) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    // 5. Validate appointment
    const appointmentRecord = await Appointment.findById(appointment);

    if (!appointmentRecord) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // 6. Appointment must belong to this doctor
    if (
      appointmentRecord.doctor.toString() !==
      doctor._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to create a record for this appointment",
      });
    }

    // 7. Appointment must belong to selected patient
    if (
      appointmentRecord.patient.toString() !==
      patientProfile._id.toString()
    ) {
      return res.status(400).json({
        success: false,
        message: "Patient does not belong to this appointment",
      });
    }

    // 8. Appointment must be completed
    if (appointmentRecord.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Medical record can only be created for a completed appointment",
      });
    }

    // 9. Validate text fields
    if (typeof diagnosis !== "string" || !diagnosis.trim()) {
      return res.status(400).json({
        success: false,
        message: "Diagnosis is required",
      });
    }

    if (diagnosis.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: "Diagnosis cannot exceed 500 characters",
      });
    }

    // 10. Prevent duplicate record
    const existingRecord = await MedicalRecord.findOne({
      appointment: appointmentRecord._id,
    });

    if (existingRecord) {
      return res.status(409).json({
        success: false,
        message: "Medical record already exists for this appointment",
      });
    }

    // 11. Create record
    const medicalRecord = await MedicalRecord.create({
      patient: patientProfile._id,
      doctor: doctor._id,
      appointment: appointmentRecord._id,
      diagnosis: diagnosis.trim(),
      symptoms: symptoms || "",
      treatment: treatment || "",
      notes: notes || "",
    });
    await Notification.create({
  recipient: patientProfile.user,
  title: "Medical Record Added",
  message: "A new medical record has been added to your account.",
  type: "medical_record",
  relatedId: medicalRecord._id,
});

    // 12. Populate safe response
    await medicalRecord.populate([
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
        select: "user specialization qualification experience",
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
      message: "Medical record created successfully",
      data: {
        medicalRecord,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Medical record already exists for this appointment",
      });
    }

    console.error("Create Medical Record Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create medical record",
    });
  }
};

// =====================================================
// GET MY MEDICAL RECORDS
// GET /api/medical-records/my
// Patient only
// =====================================================
const getMyMedicalRecords = async (req, res) => {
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

    const records = await MedicalRecord.find({
      patient: patient._id,
    })
      .populate({
        path: "doctor",
        select: "user specialization qualification experience",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "appointment",
        select: "appointmentDate status reason",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: records.length,
      data: {
        records,
      },
    });
  } catch (error) {
    console.error("Get My Medical Records Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch medical records",
    });
  }
};
// =====================================================
// GET MEDICAL RECORDS OF SPECIFIC PATIENT
// GET /api/medical-records/patient/:patientId
// Doctor only
// =====================================================
const getPatientMedicalRecordsForDoctor = async (req, res) => {
  try {
    const { patientId } = req.params;

    // 1. Validate patient ID
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient ID",
      });
    }

    // 2. Get authenticated doctor
    const doctor = await Doctor.findOne({
      user: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    // 3. Check patient exists
    const patient = await Patient.findById(patientId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    // 4. Only records created by this doctor for this patient
    const records = await MedicalRecord.find({
      doctor: doctor._id,
      patient: patient._id,
    })
      .populate({
        path: "doctor",
        select: "user specialization qualification experience",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "appointment",
        select: "appointmentDate status reason",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: records.length,
      data: {
        records,
      },
    });
  } catch (error) {
    console.error(
      "Get Patient Medical Records For Doctor Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch patient medical records",
    });
  }
};
// =====================================================
// GET DOCTOR MEDICAL RECORDS
// GET /api/medical-records/doctor
// Doctor only
// =====================================================
const getDoctorMedicalRecords = async (req, res) => {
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

    const records = await MedicalRecord.find({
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
        path: "appointment",
        select: "appointmentDate status reason",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: records.length,
      data: {
        records,
      },
    });
  } catch (error) {
    console.error("Get Doctor Medical Records Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch doctor medical records",
    });
  }
};

// =====================================================
// GET ALL MEDICAL RECORDS
// GET /api/medical-records
// Admin only
// =====================================================
const getAllMedicalRecords = async (req, res) => {
  try {
    const records = await MedicalRecord.find()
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
        select: "user specialization qualification experience",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "appointment",
        select: "appointmentDate status reason",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: records.length,
      data: {
        records,
      },
    });
  } catch (error) {
    console.error("Get All Medical Records Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch medical records",
    });
  }
};

// =====================================================
// Download Medical Record PDF
// Patient / Doctor / Admin
// =====================================================

const downloadMedicalRecordPdf = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medical record ID",
      });
    }

    const medicalRecord = await MedicalRecord.findById(id)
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
        select: "user specialization qualification experience",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "appointment",
        select: "appointmentDate status reason",
      });

    if (!medicalRecord) {
      return res.status(404).json({
        success: false,
        message: "Medical record not found",
      });
    }

    // =====================================================
    // Authorization
    // =====================================================

    if (req.user.role === "patient") {
      if (
        !medicalRecord.patient?.user?._id ||
        medicalRecord.patient.user._id.toString() !==
          req.user._id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message:
            "You are not authorized to download this medical record",
        });
      }
    }

    if (req.user.role === "doctor") {
      if (
        !medicalRecord.doctor?.user?._id ||
        medicalRecord.doctor.user._id.toString() !==
          req.user._id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message:
            "You are not authorized to download this medical record",
        });
      }
    }

    // =====================================================
    // PDF
    // =====================================================

    const doc = new PDFDocument({
      size: "A4",
      margin: 45,
      bufferPages: true,
    });

    const patientName =
      medicalRecord.patient?.user?.name || "Not recorded";

    const patientEmail =
      medicalRecord.patient?.user?.email || "Not recorded";

    const patientPhone =
      medicalRecord.patient?.phone || "Not recorded";

    const doctorName =
      medicalRecord.doctor?.user?.name || "Not recorded";

    const specialization =
      medicalRecord.doctor?.specialization || "Not recorded";

    const qualification =
      medicalRecord.doctor?.qualification || "Not recorded";

    const experience =
      medicalRecord.doctor?.experience != null
        ? `${medicalRecord.doctor.experience} years`
        : "Not recorded";

    const recordDate = medicalRecord.createdAt
      ? new Date(medicalRecord.createdAt).toLocaleDateString(
          "en-GB",
          {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }
        )
      : "Not recorded";

    const appointmentDate =
      medicalRecord.appointment?.appointmentDate
        ? new Date(
            medicalRecord.appointment.appointmentDate
          ).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "Not recorded";

    // =====================================================
    // Theme
    // =====================================================

    const NAVY = "#0B1F3A";
    const NAVY_LIGHT = "#EAF0F8";
    const BLUE = "#1D4ED8";
    const TEXT = "#1F2937";
    const MUTED = "#6B7280";
    const BORDER = "#D7DEE8";
    const WHITE = "#FFFFFF";
    const WATERMARK = "#DDE4EE";
    const SUCCESS = "#15803D";

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="medical-record-${medicalRecord._id}.pdf"`
    );
    res.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate");
res.setHeader("Pragma", "no-cache");
res.setHeader("Expires", "0");

    doc.pipe(res);

    // =====================================================
    // WATERMARK
    // =====================================================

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

    // =====================================================
    // HEADER
    // =====================================================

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
      .text("MEDICAL RECORD", 385, 38, {
        width: 160,
        align: "right",
      });

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#DCE6F5")
      .text(`ID: ${medicalRecord._id}`, 330, 61, {
        width: 215,
        align: "right",
      });

    doc
      .rect(0, 105, doc.page.width, 5)
      .fill(BLUE);

    let currentY = 135;

    // =====================================================
    // PATIENT INFORMATION
    // =====================================================

    doc
      .roundedRect(45, currentY, 250, 125, 8)
      .fillAndStroke(WHITE, BORDER);

    doc
      .roundedRect(45, currentY, 250, 32, 8)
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
      .text(patientName, 58, currentY + 48);

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(MUTED)
      .text(`Email: ${patientEmail}`, 58, currentY + 67);

    doc.text(`Phone: ${patientPhone}`, 58, currentY + 85);

    // =====================================================
    // DOCTOR INFORMATION
    // =====================================================

    doc
      .roundedRect(300, currentY, 250, 125, 8)
      .fillAndStroke(WHITE, BORDER);

    doc
      .roundedRect(300, currentY, 250, 32, 8)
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
      .text(doctorName, 313, currentY + 48);

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(MUTED)
      .text(`Specialization: ${specialization}`, 313, currentY + 67);

    doc.text(`Qualification: ${qualification}`, 313, currentY + 85);

    doc.text(`Experience: ${experience}`, 313, currentY + 103);

    currentY += 150;

    // =====================================================
    // RECORD DETAILS
    // =====================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor(NAVY)
      .text("Record Details", 45, currentY);

    doc
      .moveTo(45, currentY + 20)
      .lineTo(545, currentY + 20)
      .lineWidth(1)
      .strokeColor(BORDER)
      .stroke();

    currentY += 35;

    doc
      .roundedRect(45, currentY, 500, 65, 7)
      .fillAndStroke(NAVY_LIGHT, BORDER);

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(MUTED)
      .text("RECORD DATE", 60, currentY + 13);

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(TEXT)
      .text(recordDate, 60, currentY + 31);

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(MUTED)
      .text("APPOINTMENT DATE", 250, currentY + 13);

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(TEXT)
      .text(appointmentDate, 250, currentY + 31);

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(MUTED)
      .text("STATUS", 445, currentY + 13);

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(SUCCESS)
      .text(
        medicalRecord.appointment?.status
          ? medicalRecord.appointment.status.toUpperCase()
          : "COMPLETED",
        445,
        currentY + 31
      );

    currentY += 90;

    // =====================================================
    // APPOINTMENT REASON
    // =====================================================

    if (medicalRecord.appointment?.reason) {
      doc
        .font("Helvetica-Bold")
        .fontSize(13)
        .fillColor(NAVY)
        .text("Visit Reason", 45, currentY);

      currentY += 22;

      doc
        .roundedRect(45, currentY, 500, 50, 7)
        .fillAndStroke("#F8FAFC", BORDER);

      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(TEXT)
        .text(medicalRecord.appointment.reason, 60, currentY + 17, {
          width: 470,
          lineGap: 3,
        });

      currentY += 72;
    }

    // =====================================================
    // DIAGNOSIS
    // =====================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor(NAVY)
      .text("Diagnosis", 45, currentY);

    currentY += 22;

    doc
      .roundedRect(45, currentY, 500, 58, 7)
      .fillAndStroke(NAVY_LIGHT, BORDER);

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(TEXT)
      .text(
        medicalRecord.diagnosis || "Not recorded",
        60,
        currentY + 18,
        {
          width: 470,
          lineGap: 3,
        }
      );

    currentY += 82;

    // =====================================================
    // SYMPTOMS
    // =====================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor(NAVY)
      .text("Symptoms", 45, currentY);

    currentY += 22;

    doc
      .roundedRect(45, currentY, 500, 65, 7)
      .fillAndStroke("#F8FAFC", BORDER);

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(TEXT)
      .text(
        medicalRecord.symptoms || "No symptoms recorded.",
        60,
        currentY + 17,
        {
          width: 470,
          lineGap: 3,
        }
      );

    currentY += 88;

    // =====================================================
    // TREATMENT
    // =====================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor(NAVY)
      .text("Treatment", 45, currentY);

    currentY += 22;

    doc
      .roundedRect(45, currentY, 500, 75, 7)
      .fillAndStroke("#F8FAFC", BORDER);

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(TEXT)
      .text(
        medicalRecord.treatment || "No treatment recorded.",
        60,
        currentY + 17,
        {
          width: 470,
          lineGap: 3,
        }
      );

    currentY += 98;

    // =====================================================
    // DOCTOR NOTES
    // =====================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor(NAVY)
      .text("Doctor Notes", 45, currentY);

    currentY += 22;

    doc
      .roundedRect(45, currentY, 500, 75, 7)
      .fillAndStroke("#F8FAFC", BORDER);

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(TEXT)
      .text(
        medicalRecord.notes || "No notes available.",
        60,
        currentY + 17,
        {
          width: 470,
          lineGap: 3,
        }
      );

    // =====================================================
    // FOOTER
    // =====================================================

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
        "This medical record was generated electronically by MediCare Hospital.",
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
      .text("Omair Developers", 45, footerY + 28, {
        width: 500,
        align: "center",
      });

    doc.end();
  } catch (error) {
    console.error(
      "Download medical record PDF error:",
      error
    );

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Failed to generate medical record PDF",
      });
    }
  }
};

module.exports = {
  createMedicalRecord,
  getMyMedicalRecords,
  getDoctorMedicalRecords,
  getPatientMedicalRecordsForDoctor,
  getAllMedicalRecords,
  downloadMedicalRecordPdf,
};