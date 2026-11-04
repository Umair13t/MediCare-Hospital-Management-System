const mongoose = require("mongoose");

const prescriptionSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },

    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true,
    },

    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      unique: true,
    },

    medicines: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
          maxlength: 200,
        },

        dosage: {
          type: String,
          required: true,
          trim: true,
          maxlength: 100,
        },

        frequency: {
          type: String,
          required: true,
          trim: true,
          maxlength: 100,
        },

        duration: {
          type: String,
          required: true,
          trim: true,
          maxlength: 100,
        },

        instructions: {
          type: String,
          trim: true,
          maxlength: 500,
          default: "",
        },
      },
    ],

    diagnosis: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Prescription", prescriptionSchema);