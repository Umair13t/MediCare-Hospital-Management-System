const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const validator = require("validator");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: validator.isEmail,
        message: "Please provide a valid email",
      },
    },
  emailVerificationAttempts: {
  type: Number,
  default: 0,
  min: 0,
  max: 5,
},

passwordResetAttempts: {
  type: Number,
  default: 0,
  min: 0,
  max: 5,
},

emailVerificationRequired: {
  type: Boolean,
  default: false,
},

    googleId: {
  type: String,
  unique: true,
  sparse: true,
  trim: true,
},
phone: {
  type: String,
  trim: true,
  maxlength: [20, "Phone number cannot exceed 20 characters"],
},
    password: {
  type: String,
  required: function () {
    return !this.googleId;
  },
  minlength: [8, "Password must be at least 8 characters"],
  select: false,
},

    role: {
      type: String,
      enum: ["admin", "doctor", "patient"],
      default: "patient",
    },

    status: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "active",
    },

   passwordChangedAt: {
  type: Date,
  default: null,
},

emailVerified: {
  type: Boolean,
  default: false,
},

emailVerificationTokenHash: {
  type: String,
  select: false,
},

emailVerificationExpiresAt: {
  type: Date,
  select: false,
},

passwordResetTokenHash: {
  type: String,
  select: false,
},

passwordResetExpiresAt: {
  type: Date,
  select: false,
},
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre("save", async function () {
  // Password hasn't changed
  if (!this.isModified("password") || !this.password) {
  return;
}

  // Hash password
  this.password = await bcrypt.hash(this.password, 12);

  // Track password change
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

// Compare entered password with hashed password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);