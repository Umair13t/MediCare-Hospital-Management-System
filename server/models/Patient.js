const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    dateOfBirth: {
      type: Date,
      default: null,
    },

    gender: {
      type: String,
      enum: ["male", "female", "other"],
      default: null,
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 20,
      default: null,
    },

    address: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },

    bloodGroup: {
      type: String,
      enum: [
        "A+",
        "A-",
        "B+",
        "B-",
        "AB+",
        "AB-",
        "O+",
        "O-",
      ],
      default: null,
    },

    emergencyContact: {
      name: {
        type: String,
        trim: true,
        maxlength: 50,
        default: null,
      },

      phone: {
        type: String,
        trim: true,
        maxlength: 20,
        default: null,
      },

      relationship: {
        type: String,
        trim: true,
        maxlength: 30,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Patient", patientSchema);