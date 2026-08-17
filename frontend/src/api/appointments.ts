import apiClient from './client';
import type { Appointment, FollowUp, Provider } from '@/types';

export const appointmentsApi = {
  book: async (data: {
    doctor_id?: string;
    appointment_datetime: string;
    appointment_type: string;
    notes?: string;
    patient_id?: string;
  }): Promise<Appointment> => {
    const res = await apiClient.post('/appointments', data);
    return res.data;
  },

  list: async (): Promise<Appointment[]> => {
    const res = await apiClient.get('/appointments');
    return res.data;
  },

  cancel: async (id: string): Promise<Appointment> => {
    const res = await apiClient.patch(`/appointments/${id}/cancel`);
    return res.data;
  },
};

export const followupsApi = {
  listForPatient: async (patientId: string): Promise<FollowUp[]> => {
    const res = await apiClient.get(`/followups/patient/${patientId}`);
    return res.data;
  },
};

export const discoveryApi = {
  findNearby: async (lat: number, lon: number, radiusKm: number = 50, specialty?: string): Promise<Provider[]> => {
    const res = await apiClient.get('/providers/nearby', {
      params: { latitude: lat, longitude: lon, radius_km: radiusKm, specialty },
    });
    return res.data;
  },
};
