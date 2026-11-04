import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/api";

function Appointment() {
  const [doctors, setDoctors] = useState([]);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    doctor: "",
    date: "",
    time: "",
    message: "",
  });

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setLoadingDoctors(true);
        setError("");

        const data = await apiRequest("/doctors");

        console.log("Appointment Doctors Response:", data);

        setDoctors(data.data?.doctors || data.doctors || []);
      } catch (error) {
        console.error("Appointment Doctors Error:", error);
        setError(error.message || "Failed to load doctors.");
      } finally {
        setLoadingDoctors(false);
      }
    };

    fetchDoctors();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");

      if (!formData.doctor) {
        setError("Please select a doctor.");
        return;
      }

      if (!formData.date || !formData.time) {
        setError("Please select appointment date and time.");
        return;
      }

      const selectedDoctor = doctors.find(
        (doctor) => doctor._id === formData.doctor
      );

      if (!selectedDoctor) {
        setError("Selected doctor was not found.");
        return;
      }

      const appointmentDate = new Date(
        `${formData.date}T${formData.time}`
      ).toISOString();

      const appointmentData = {
        doctor: selectedDoctor._id,
        department: selectedDoctor.department?._id,
        appointmentDate,
        reason: formData.message,
      };

      console.log("Appointment Request:", appointmentData);

      const data = await apiRequest("/appointments", {
        method: "POST",
        body: JSON.stringify(appointmentData),
      });

      console.log("Appointment Response:", data);

      setSuccess("Appointment booked successfully.");

      setFormData((prev) => ({
        ...prev,
        doctor: "",
        date: "",
        time: "",
        message: "",
      }));
    } catch (error) {
      console.error("Appointment Booking Error:", error);
      setError(error.message || "Failed to book appointment.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-16 dark:bg-gray-900">

      <div className="mx-auto max-w-3xl">

        <Link
          to="/patient-dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          ← Back to Dashboard
        </Link>

        {/* Header */}
        <div className="mb-10 text-center">

          <p className="font-semibold text-blue-600">
            APPOINTMENT
          </p>

          <h1 className="mt-2 text-4xl font-bold text-gray-900 dark:text-white">
            Book an Appointment
          </h1>

          <p className="mt-4 text-gray-600 dark:text-gray-300">
            Schedule an appointment with one of our healthcare specialists.
          </p>

        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-700 dark:bg-gray-800"
        >

          {/* Patient Name */}
          <div>

            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
              Patient Name
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your name"
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />

          </div>

          {/* Email + Phone */}
          <div className="mt-6 grid gap-6 md:grid-cols-2">

            <div>

              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Email
              </label>

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="example@gmail.com"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />

            </div>

            <div>

              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Phone
              </label>

              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="03XX-XXXXXXX"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />

            </div>

          </div>

          {/* Doctor */}
          <div className="mt-6">

            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
              Select Doctor
            </label>

            <select
              name="doctor"
              value={formData.doctor}
              onChange={handleChange}
              disabled={loadingDoctors}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:disabled:bg-gray-800"
            >

              <option value="">
                {loadingDoctors
                  ? "Loading doctors..."
                  : "Select a doctor"}
              </option>

              {doctors.map((doctor) => (
                <option key={doctor._id} value={doctor._id}>
                  {doctor.user?.name || "Doctor"} -{" "}
                  {doctor.specialization || "Specialist"}
                </option>
              ))}

            </select>

          </div>

          {/* Date + Time */}
          <div className="mt-6 grid gap-6 md:grid-cols-2">

            <div>

              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Appointment Date
              </label>

              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                min={new Date().toISOString().split("T")[0]}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />

            </div>

            <div>

              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
                Appointment Time
              </label>

              <input
                type="time"
                name="time"
                value={formData.time}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />

            </div>

          </div>

          {/* Message */}
          <div className="mt-6">

            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
              Additional Message
            </label>

            <textarea
              name="message"
              value={formData.message}
              onChange={handleChange}
              rows="4"
              placeholder="Describe your problem..."
              className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />

          </div>

          {/* Submit */}
          <button
            type="submit"
            className="mt-8 w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            Book Appointment
          </button>

        </form>

      </div>

    </div>
  );
}

export default Appointment;

