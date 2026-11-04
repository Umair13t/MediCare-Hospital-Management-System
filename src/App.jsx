import { Route, Routes } from "react-router-dom";
import "./App.css";

import PublicLayout from "./Components/layout/PublicLayout";
import ProtectedRoute from "./Components/common/ProtectedRoute";

// Public
import Home from "./pages/Home";
import About from "./pages/About";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";
import DoctorsPage from "./pages/DoctorsPage";
import DoctorDetails from "./pages/DoctorDetails";
import ServicesPage from "./pages/ServicesPage";
import Appointment from "./pages/Appointment";

import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";

// Doctor
import DoctorDashboard from "./pages/DoctorDashboard";
import DoctorAppointments from "./pages/DoctorAppointments";
import AppointmentDetails from "./pages/AppointmentDetails";
import DoctorPatients from "./pages/DoctorPatients";
import PatientDetails from "./pages/PatientDetails";
import Prescription from "./pages/Prescription";
import DoctorReports from "./pages/DoctorReports";
import DoctorProfile from "./pages/DoctorProfile";
import DoctorNotifications from "./pages/DoctorNotifications";

// Patient
import PatientDashboard from "./pages/PatientDashboard";
import PatientAppointments from "./pages/patient/PatientAppointments";
import PatientPrescriptions from "./pages/patient/PatientPrescriptions";
import PatientRecords from "./pages/patient/PatientRecords";
import PatientMessages from "./pages/patient/PatientMessages";
import PatientProfile2 from "./pages/patient/PatientProfile2";
import PatientNotifications from "./pages/patient/PatientNotifications";
import PatientSettings from "./pages/patient/PatientSettings";

//Admin

import AdminDashboard from "./pages/admin/AdminDashboard";
import DoctorManagement from "./pages/admin/DoctorManagement";
import AdminAppointments from "./pages/admin/AdminAppointments";
import AdminMedicalRecords from "./pages/admin/AdminMedicalRecords";
import AdminPrescriptions from "./pages/admin/AdminPrescriptions";
import AdminDepartments from "./pages/admin/AdminDepartments";
import AdminLayout from "./Components/admin/AdminLayout";

function App() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <Routes>
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
        {/* ================= PUBLIC ================= */}

      
{/* Public pages with Topbar and Footer */}
<Route element={<PublicLayout />}>
  <Route path="/" element={<Home />} />
  <Route path="/about" element={<About />} />
  <Route path="/services" element={<ServicesPage />} />
  <Route path="/doctors" element={<DoctorsPage />} />
  <Route path="/doctors/:id" element={<DoctorDetails />} />
  <Route path="/appointments" element={<Appointment />} />
  <Route path="*" element={<NotFound />} />
</Route>

{/* Authentication pages without Topbar and Footer */}
<Route path="/login" element={<Login />} />
<Route path="/register" element={<Register />} />


        {/* ================= DOCTOR ================= */}

        <Route element={<ProtectedRoute allowedRoles={["doctor"]} />}>
          <Route path="/doctor-dashboard" element={<DoctorDashboard />} />

          <Route path="/doctor-appointments" element={<DoctorAppointments />} />

          <Route
            path="/doctor-appointments/:id"
            element={<AppointmentDetails />}
          />

          <Route path="/doctor-patients" element={<DoctorPatients />} />

          <Route path="/doctor-patients/:id" element={<PatientDetails />} />

          <Route path="/prescriptions/:patientId" element={<Prescription />} />

          <Route
            path="/doctor-notifications"
            element={<DoctorNotifications />}
          />

          <Route path="/doctor-profile" element={<DoctorProfile />} />

          <Route path="/doctor-reports" element={<DoctorReports />} />
        </Route>



{/* ================= ADMIN ================= */}
<Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
  <Route element={<AdminLayout />}>
    <Route path="/admin-dashboard" element={<AdminDashboard />} />
    <Route path="/admin/doctors" element={<DoctorManagement />} />
    <Route path="/admin/appointments" element={<AdminAppointments />} />
    <Route path="/admin/medical-records" element={<AdminMedicalRecords />} />
    <Route path="/admin/prescriptions" element={<AdminPrescriptions />} />
    <Route path="/admin/departments" element={<AdminDepartments />} />
  </Route>
</Route>



        {/* ================= PATIENT ================= */}

        <Route element={<ProtectedRoute allowedRoles={["patient"]} />}>
          <Route path="/patient-dashboard" element={<PatientDashboard />} />

          <Route
            path="/patient/appointments"
            element={<PatientAppointments />}
          />

          <Route
            path="/patient/prescriptions"
            element={<PatientPrescriptions />}
          />

          <Route path="/patient/records" element={<PatientRecords />} />

          <Route path="/patient/messages" element={<PatientMessages />} />

          <Route path="/patient/profile" element={<PatientProfile2 />} />

          <Route
            path="/patient/notifications"
            element={<PatientNotifications />}
          />
        </Route>

        <Route path="/patient/settings" element={<PatientSettings />} />
      </Routes>
    </div>
  );
}

export default App;
