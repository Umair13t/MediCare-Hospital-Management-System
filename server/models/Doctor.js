const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    department: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Department",
  required: [true, "Department is required"],
  index: true,
},

    specialization: {
      type: String,
      required: [true, "Specialization is required"],
      trim: true,
      maxlength: 100,
    },

    qualification: {
      type: String,
      required: [true, "Qualification is required"],
      trim: true,
      maxlength: 150,
    },

    experience: {
      type: Number,
      min: 0,
      max: 60,
      default: 0,
    },

    licenseNumber: {
      type: String,
      required: [true, "License number is required"],
      unique: true,
      trim: true,
      maxlength: 50,
    },

    consultationFee: {
      type: Number,
      min: 0,
      default: 0,
    },

    bio: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    image: {
  type: String,
  trim: true,
  default: "",
  maxlength: 500,
},
isFeatured: {
  type: Boolean,
  default: false,
  index: true,
},

    available: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Doctor", doctorSchema);