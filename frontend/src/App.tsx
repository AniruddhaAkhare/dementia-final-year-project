import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import type { UserRole } from '@/types';

// Public pages
import Landing from '@/pages/Landing';
import Login from '@/pages/Login';
import Register from '@/pages/Register';

// Patient pages
import PatientDashboard from '@/pages/patient/Dashboard';
import PatientMRI from '@/pages/patient/MRIHistory';
import PatientPredictions from '@/pages/patient/Predictions';
import PatientXAI from '@/pages/patient/XAIViewer';
import PatientBrain from '@/pages/patient/BrainViz';
import PatientVault from '@/pages/patient/Vault';
import PatientAssistant from '@/pages/patient/Assistant';
import PatientAppointments from '@/pages/patient/Appointments';
import PatientReports from '@/pages/patient/Reports';
import PatientAnalytics from '@/pages/patient/Analytics';
import PatientProfile from '@/pages/patient/Profile';
import PatientProviders from '@/pages/patient/Providers';

// Doctor pages
import DoctorDashboard from '@/pages/doctor/Dashboard';
import DoctorPatients from '@/pages/doctor/Patients';
import DoctorPatientDetail from '@/pages/doctor/PatientDetail';
import DoctorMRI from '@/pages/doctor/MRIReview';
import DoctorReports from '@/pages/doctor/Reports';
import DoctorAppointments from '@/pages/doctor/Appointments';
import DoctorAnalytics from '@/pages/doctor/Analytics';
import DoctorAssistant from '@/pages/doctor/Assistant';
import DoctorProfile from '@/pages/doctor/Profile';

// Radiologist pages
import RadiologistDashboard from '@/pages/radiologist/Dashboard';
import RadiologistStudyWorkspace from '@/pages/radiologist/StudyWorkspace';
import RadiologistReports from '@/pages/radiologist/Reports';
import RadiologistAnalytics from '@/pages/radiologist/Analytics';
import RadiologistAssistant from '@/pages/radiologist/Assistant';
import RadiologistProfile from '@/pages/radiologist/Profile';

// Lab Technician pages
import LabDashboard from '@/pages/lab/Dashboard';
import LabOrderDetail from '@/pages/lab/OrderDetail';
import LabUpload from '@/pages/lab/Upload';
import LabAnalytics from '@/pages/lab/Analytics';
import LabProfile from '@/pages/lab/Profile';

import NotFound from '@/pages/NotFound';

const defaultRolePath: Record<UserRole, string> = {
  PATIENT: '/patient/dashboard',
  DOCTOR: '/doctor/dashboard',
  RADIOLOGIST: '/radiologist/dashboard',
  LAB_TECHNICIAN: '/lab/dashboard',
};

const ProtectedRoute: React.FC<{ children: React.ReactNode; roles?: UserRole[] }> = ({ children, roles }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role as UserRole)) {
    return <Navigate to={defaultRolePath[user.role as UserRole]} replace />;
  }
  return <>{children}</>;
};

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (isAuthenticated && user) return <Navigate to={defaultRolePath[user.role as UserRole]} replace />;
  return <>{children}</>;
};

export default function App() {
  const { fetchMe } = useAuthStore();

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

        {/* Patient routes */}
        <Route path="/patient/dashboard" element={<ProtectedRoute roles={['PATIENT']}><PatientDashboard /></ProtectedRoute>} />
        <Route path="/patient/mri" element={<ProtectedRoute roles={['PATIENT']}><PatientMRI /></ProtectedRoute>} />
        <Route path="/patient/predictions" element={<ProtectedRoute roles={['PATIENT']}><PatientPredictions /></ProtectedRoute>} />
        <Route path="/patient/xai" element={<ProtectedRoute roles={['PATIENT']}><PatientXAI /></ProtectedRoute>} />
        <Route path="/patient/brain" element={<ProtectedRoute roles={['PATIENT']}><PatientBrain /></ProtectedRoute>} />
        <Route path="/patient/vault" element={<ProtectedRoute roles={['PATIENT']}><PatientVault /></ProtectedRoute>} />
        <Route path="/patient/assistant" element={<ProtectedRoute roles={['PATIENT']}><PatientAssistant /></ProtectedRoute>} />
        <Route path="/patient/appointments" element={<ProtectedRoute roles={['PATIENT']}><PatientAppointments /></ProtectedRoute>} />
        <Route path="/patient/reports" element={<ProtectedRoute roles={['PATIENT']}><PatientReports /></ProtectedRoute>} />
        <Route path="/patient/analytics" element={<ProtectedRoute roles={['PATIENT']}><PatientAnalytics /></ProtectedRoute>} />
        <Route path="/patient/profile" element={<ProtectedRoute roles={['PATIENT']}><PatientProfile /></ProtectedRoute>} />
        <Route path="/patient/providers" element={<ProtectedRoute roles={['PATIENT']}><PatientProviders /></ProtectedRoute>} />

        {/* Doctor routes */}
        <Route path="/doctor/dashboard" element={<ProtectedRoute roles={['DOCTOR']}><DoctorDashboard /></ProtectedRoute>} />
        <Route path="/doctor/patients" element={<ProtectedRoute roles={['DOCTOR']}><DoctorPatients /></ProtectedRoute>} />
        <Route path="/doctor/patients/:id" element={<ProtectedRoute roles={['DOCTOR']}><DoctorPatientDetail /></ProtectedRoute>} />
        <Route path="/doctor/mri" element={<ProtectedRoute roles={['DOCTOR']}><DoctorMRI /></ProtectedRoute>} />
        <Route path="/doctor/reports" element={<ProtectedRoute roles={['DOCTOR']}><DoctorReports /></ProtectedRoute>} />
        <Route path="/doctor/appointments" element={<ProtectedRoute roles={['DOCTOR']}><DoctorAppointments /></ProtectedRoute>} />
        <Route path="/doctor/analytics" element={<ProtectedRoute roles={['DOCTOR']}><DoctorAnalytics /></ProtectedRoute>} />
        <Route path="/doctor/assistant" element={<ProtectedRoute roles={['DOCTOR']}><DoctorAssistant /></ProtectedRoute>} />
        <Route path="/doctor/profile" element={<ProtectedRoute roles={['DOCTOR']}><DoctorProfile /></ProtectedRoute>} />

        {/* Radiologist routes */}
        <Route path="/radiologist/dashboard" element={<ProtectedRoute roles={['RADIOLOGIST']}><RadiologistDashboard /></ProtectedRoute>} />
        {/* /radiologist/studies redirects to dashboard (worklist is on dashboard) */}
        <Route path="/radiologist/studies" element={<ProtectedRoute roles={['RADIOLOGIST']}><RadiologistDashboard /></ProtectedRoute>} />
        <Route path="/radiologist/studies/:id" element={<ProtectedRoute roles={['RADIOLOGIST']}><RadiologistStudyWorkspace /></ProtectedRoute>} />
        <Route path="/radiologist/reports" element={<ProtectedRoute roles={['RADIOLOGIST']}><RadiologistReports /></ProtectedRoute>} />
        <Route path="/radiologist/analytics" element={<ProtectedRoute roles={['RADIOLOGIST']}><RadiologistAnalytics /></ProtectedRoute>} />
        <Route path="/radiologist/assistant" element={<ProtectedRoute roles={['RADIOLOGIST']}><RadiologistAssistant /></ProtectedRoute>} />
        <Route path="/radiologist/profile" element={<ProtectedRoute roles={['RADIOLOGIST']}><RadiologistProfile /></ProtectedRoute>} />

        {/* Lab routes */}
        <Route path="/lab/dashboard" element={<ProtectedRoute roles={['LAB_TECHNICIAN']}><LabDashboard /></ProtectedRoute>} />
        {/* /lab/orders (list) redirects to dashboard where the worklist lives */}
        <Route path="/lab/orders" element={<ProtectedRoute roles={['LAB_TECHNICIAN']}><LabDashboard /></ProtectedRoute>} />
        <Route path="/lab/orders/:id" element={<ProtectedRoute roles={['LAB_TECHNICIAN']}><LabOrderDetail /></ProtectedRoute>} />
        <Route path="/lab/upload" element={<ProtectedRoute roles={['LAB_TECHNICIAN']}><LabUpload /></ProtectedRoute>} />
        <Route path="/lab/analytics" element={<ProtectedRoute roles={['LAB_TECHNICIAN']}><LabAnalytics /></ProtectedRoute>} />
        <Route path="/lab/profile" element={<ProtectedRoute roles={['LAB_TECHNICIAN']}><LabProfile /></ProtectedRoute>} />

        {/* Fallbacks */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
