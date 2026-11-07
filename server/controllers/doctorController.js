const Doctor = require("../models/Doctor");
const User = require("../models/User");
const Department = require("../models/Department");
const { generateAuthToken } = require("../utils/authToken");
const { sendEmail } = require("../utils/emailService");
const { buildAuthEmail } = require("../utils/emailTemplates");

// ===============================
// GET MY PROFILE
// ===============================
const getMyProfile = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({
      user: req.user._id,
    }).populate("user", "name email phone role status");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: { doctor },
    });
  } catch (error) {
    console.error("Get doctor profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// UPDATE MY PROFILE
// ===============================
const updateMyProfile = async (req, res) => {
  try {
   const {
  name,
  specialization,
  qualification,
  experience,
  licenseNumber,
  consultationFee,
   bio,
  available,
  phone,
  image,
} = req.body;
    if (!specialization || !qualification || !licenseNumber) {
      return res.status(400).json({
        success: false,
        message:
          "Specialization, qualification and license number are required",
      });
    }
    await User.findByIdAndUpdate(
  req.user._id,
  {
    $set: {
  ...(typeof name === "string" && name.trim()
    ? { name: name.trim() }
    : {}),
  phone: phone?.trim() || "",
},
  },
  {
    new: true,
    runValidators: true,
  }
);

        const doctor = await Doctor.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          specialization,
          qualification,
          experience,
          licenseNumber,
          consultationFee,
          bio,
          available,
          ...(typeof image === "string" ? { image: image.trim() } : {}),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("user", "name email phone role status");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Doctor profile updated successfully",
      data: { doctor },
    });
  } catch (error) {
    console.error("Update doctor profile error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "License number already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// DOCTOR: UPDATE MY AVAILABILITY
// ===============================
const updateMyAvailability = async (req, res) => {
  try {
    const { available } = req.body;

    if (typeof available !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Availability must be a boolean",
      });
    }

    // Do not allow inactive accounts to change availability.
    if (req.user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Inactive doctor accounts cannot update availability",
      });
    }

    const doctor = await Doctor.findOneAndUpdate(
      { user: req.user._id },
      { $set: { available } },
      { new: true, runValidators: true }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Availability updated successfully",
      data: {
        available: doctor.available,
      },
    });
  } catch (error) {
    console.error("Update doctor availability error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// ADMIN: CREATE DOCTOR
// ===============================
const createDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      department,
      specialization,
      qualification,
      experience,
      licenseNumber,
      consultationFee,
            bio,
      available,
      image,
      isFeatured,
    } = req.body;

    // Required fields
    if (
      !name ||
      !email ||
      !password ||
      !department ||
      !specialization ||
      !qualification ||
      !licenseNumber
    ) {
      return res.status(400).json({
        success: false,
        message: "Required fields are missing",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check email
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already exists",
      });
    }

    // Check department
    const existingDepartment = await Department.findOne({
      _id: department,
      status: "active",
    });

    if (!existingDepartment) {
      return res.status(404).json({
        success: false,
        message: "Department not found or inactive",
      });
    }

    // Check license
    const existingLicense = await Doctor.findOne({
      licenseNumber: licenseNumber.trim(),
    });

    if (existingLicense) {
      return res.status(409).json({
        success: false,
        message: "License number already exists",
      });
    }

    // Create User
    const { token, tokenHash } = generateAuthToken();

const user = await User.create({
  name: name.trim(),
  email: normalizedEmail,
  password,
  role: "doctor",
  status: "active",
  emailVerified: false,
  emailVerificationRequired: true,
  emailVerificationTokenHash: tokenHash,
  emailVerificationExpiresAt: new Date(
    Date.now() + 30 * 60 * 1000
  ),
});

    try {
      // Create Doctor profile
      const doctor = await Doctor.create({
        user: user._id,
        department,
        specialization: specialization.trim(),
        qualification: qualification.trim(),
        experience,
        licenseNumber: licenseNumber.trim(),
        consultationFee,
                bio: bio?.trim() || "",
        image: typeof image === "string" ? image.trim() : "",
        isFeatured: isFeatured === true,
        available: available ?? true,
      });

      await doctor.populate("user", "name email phone role status");
      let verificationEmailSent = false;

try {
  const verifyUrl =
    `${process.env.APP_URL}/verify-email/${encodeURIComponent(token)}`;

  await sendEmail({
    to: user.email,
    subject: "Verify your MediCare doctor account",
    html: buildAuthEmail({
      title: "Verify your MediCare doctor account",
      preheader: "Confirm your email to activate doctor account access.",
      heading: "Verify your email address",
      message:
        "Your MediCare doctor account has been created by the administrator. Verify your email address to activate login access.",
      buttonText: "Verify Email",
      actionUrl: verifyUrl,
      expiryText: "This verification link expires in 30 minutes.",
    }),
  });

  verificationEmailSent = true;
} catch (mailError) {
  console.error(
    "Doctor verification email delivery failed:",
    mailError.message
  );
}

      return res.status(201).json({
        success: true,
        message: verificationEmailSent
  ? "Doctor created. Verification email sent."
  : "Doctor created, but verification email could not be sent. Resend verification before login.",
        data: {
          doctor,
          verificationEmailSent,
        },
      });
    } catch (doctorError) {
      // Rollback User if Doctor creation fails
      await User.findByIdAndDelete(user._id);

      throw doctorError;
    }
  } catch (error) {
    console.error("Create doctor error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Doctor information already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// ADMIN: GET ALL DOCTORS
// ===============================
const getAllDoctors = async (req, res) => {
  try {
    const doctors = await Doctor.find()
  .populate("user", "name email phone role status")
  .populate("department", "name status")
  .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: doctors.length,
      data: {
        doctors,
      },
    });
  } catch (error) {
    console.error("Get all doctors error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// ADMIN: GET DOCTOR BY ID
// ===============================
const getDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
  .populate("user", "name email phone role status")
  .populate("department", "name description status");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        doctor,
      },
    });
  } catch (error) {
    console.error("Get doctor error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ===============================
// ADMIN: DEACTIVATE DOCTOR
// ===============================
const deactivateDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id).populate("user");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    doctor.available = false;
    await doctor.save();

    doctor.user.status = "inactive";
    await doctor.user.save();

    return res.status(200).json({
      success: true,
      message: "Doctor deactivated successfully",
    });
  } catch (error) {
    console.error("Deactivate doctor error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


 // ===============================
// ADMIN: ACTIVATE DOCTOR
// ===============================
const activateDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id).populate("user");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    if (!doctor.user) {
      return res.status(404).json({
        success: false,
        message: "Associated user account not found",
      });
    }

    if (doctor.user.status === "active") {
      return res.status(200).json({
        success: true,
        message: "Doctor account is already active",
      });
    }

    doctor.user.status = "active";
    await doctor.user.save();

    return res.status(200).json({
      success: true,
      message: "Doctor account activated successfully",
      data: {
        doctorId: doctor._id,
        status: doctor.user.status,
        available: doctor.available,
      },
    });
  } catch (error) {
    console.error("Activate doctor error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


// ===============================
// PUBLIC: GET FEATURED DOCTORS
// ===============================
const getFeaturedDoctors = async (req, res) => {
  try {
    const doctors = await Doctor.find({ isFeatured: true })
      .select(
        "department specialization qualification experience consultationFee bio image available"
      )
      .populate({
        path: "user",
        select: "name",
        match: { role: "doctor", status: "active" },
      })
      .populate({
        path: "department",
        select: "name",
        match: { status: "active" },
      })
            .sort({ experience: -1, createdAt: -1 })
      .limit(5);

    const publicDoctors = doctors.filter(
      (doctor) => doctor.user && doctor.department
    );

    return res.status(200).json({
      success: true,
      count: publicDoctors.length,
      data: { doctors: publicDoctors },
    });
  } catch (error) {
    console.error("Get featured doctors error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load doctors",
    });
  }
};

// ===============================
// PUBLIC: GET FEATURED DOCTOR
// ===============================
const getFeaturedDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({
      _id: req.params.id,
      isFeatured: true,
    })
      .select(
        "department specialization qualification experience consultationFee bio image available"
      )
      .populate({
        path: "user",
        select: "name",
        match: { role: "doctor", status: "active" },
      })
      .populate({
        path: "department",
        select: "name",
        match: { status: "active" },
      });

    if (!doctor || !doctor.user || !doctor.department) {
      return res.status(404).json({
        success: false,
        message: "Featured doctor not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: { doctor },
    });
  } catch (error) {
    console.error("Get featured doctor error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load doctor",
    });
  }
};
// ===============================
// ADMIN: TOGGLE FEATURED DOCTOR
// ===============================
const updateDoctorFeaturedStatus = async (req, res) => {
  try {
    const { isFeatured } = req.body;

    if (typeof isFeatured !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isFeatured must be a boolean",
      });
    }

    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      { $set: { isFeatured } },
      { new: true, runValidators: true }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isFeatured
        ? "Doctor added to featured list"
        : "Doctor removed from featured list",
      data: {
        doctorId: doctor._id,
        isFeatured: doctor.isFeatured,
      },
    });
  } catch (error) {
    console.error("Update featured doctor error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update featured status",
    });
  }
};

// ===============================
// UPLOAD DOCTOR PROFILE IMAGE
// ===============================
const uploadMyProfileImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image.",
      });
    }

    // const image = `${process.env.APP_URL.replace(/\/$/, "")}/uploads/doctors/${req.file.filename}`;
    const apiUrl = process.env.API_URL;

if (!apiUrl) {
  throw new Error("API_URL is not configured");
}

const image = `${apiUrl.replace(/\/$/, "")}/uploads/doctors/${req.file.filename}`;

    const doctor = await Doctor.findOneAndUpdate(
      { user: req.user._id },
      { $set: { image } },
      { new: true, runValidators: true }
    ).populate("user", "name email phone role status");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile image uploaded successfully.",
      data: { doctor },
    });
  } catch (error) {
    console.error("Upload doctor profile image error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to upload profile image.",
    });
  }
};
module.exports = {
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
};