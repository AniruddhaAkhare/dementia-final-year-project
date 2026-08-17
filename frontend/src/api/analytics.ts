import apiClient from './client';
import type { PatientAnalytics, DoctorAnalytics, RadiologistAnalytics, LabAnalytics, Notification, ClinicalReport } from '@/types';

export const analyticsApi = {
  patient: async (patientId: string): Promise<PatientAnalytics> => {
    const res = await apiClient.get(`/analytics/patient/${patientId}/trend`);
    return res.data;
  },
  doctor: async (): Promise<DoctorAnalytics> => {
    const res = await apiClient.get('/analytics/doctor/me/patients');
    return res.data;
  },
  radiologist: async (): Promise<RadiologistAnalytics> => {
    const res = await apiClient.get('/analytics/radiologist/me/workload');
    return res.data;
  },
  lab: async (): Promise<LabAnalytics> => {
    const res = await apiClient.get('/analytics/lab/me/workload');
    return res.data;
  },
};

export const notificationsApi = {
  list: async (): Promise<Notification[]> => {
    const res = await apiClient.get('/notifications');
    return res.data;
  },
  markRead: async (id: string): Promise<void> => {
    await apiClient.patch(`/notifications/${id}/read`);
  },
};

export const reportsApi = {
  create: async (patientId: string, studyId?: string, predictionId?: string): Promise<ClinicalReport> => {
    const res = await apiClient.post('/reports', { patient_id: patientId, study_id: studyId, prediction_id: predictionId });
    return res.data;
  },
  list: async (patientId?: string): Promise<ClinicalReport[]> => {
    const res = await apiClient.get('/reports', { params: { patient_id: patientId } });
    return res.data;
  },
  getById: async (id: string): Promise<ClinicalReport> => {
    const res = await apiClient.get(`/reports/${id}`);
    return res.data;
  },
};

export const patientApi = {
  list: async (): Promise<unknown[]> => {
    const res = await apiClient.get('/doctors/me/patients');
    return res.data;
  },
  getById: async (id: string): Promise<unknown> => {
    const res = await apiClient.get(`/patients/${id}`);
    return res.data;
  },
  getProfile: async (): Promise<unknown> => {
    const res = await apiClient.get('/patients/me/profile');
    return res.data;
  },
  getMedicalHistory: async (patientId: string): Promise<unknown> => {
    const res = await apiClient.get(`/patients/${patientId}/medical-history`);
    return res.data;
  },
  getMedications: async (patientId: string): Promise<unknown[]> => {
    const res = await apiClient.get(`/patients/${patientId}/medications`);
    return res.data;
  },
};

export const labApi = {
  getScanOrders: async (): Promise<unknown[]> => {
    const res = await apiClient.get('/lab/scan-orders');
    return res.data;
  },
};
