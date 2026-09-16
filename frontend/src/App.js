import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import DashboardLayout from "@/pages/DashboardLayout";
import VideoRoom from "@/pages/VideoRoom";
import { AdminOverview, AdminUsers, AdminAppointments, AdminFeedback } from "@/pages/admin/AdminPages";
import { DoctorOverview, DoctorAppointments, DoctorPatients, DoctorPrescriptions } from "@/pages/doctor/DoctorPages";
import {
  PatientOverview, PatientAppointments, PatientHealth, PatientRisk,
  PatientAI, PatientMental, PatientPharmacy, PatientNearbyCare, PatientPrescriptions, PatientReminders
} from "@/pages/patient/PatientPages";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="appointments" element={<AdminAppointments />} />
            <Route path="feedback" element={<AdminFeedback />} />
          </Route>

          {/* Doctor */}
          <Route path="/doctor" element={<ProtectedRoute roles={["doctor"]}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<DoctorOverview />} />
            <Route path="appointments" element={<DoctorAppointments />} />
            <Route path="patients" element={<DoctorPatients />} />
            <Route path="prescriptions" element={<DoctorPrescriptions />} />
          </Route>

          {/* Patient */}
          <Route path="/patient" element={<ProtectedRoute roles={["patient"]}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<PatientOverview />} />
            <Route path="appointments" element={<PatientAppointments />} />
            <Route path="health" element={<PatientHealth />} />
            <Route path="risk" element={<PatientRisk />} />
            <Route path="ai" element={<PatientAI />} />
            <Route path="mental" element={<PatientMental />} />
            <Route path="nearby" element={<PatientNearbyCare />} />
            <Route path="pharmacy" element={<PatientNearbyCare />} />
            <Route path="prescriptions" element={<PatientPrescriptions />} />
            <Route path="reminders" element={<PatientReminders />} />
          </Route>

          {/* Video room (any authenticated role) */}
          <Route path="/video/:roomId" element={<ProtectedRoute><VideoRoom /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
