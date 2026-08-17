import apiClient from './client';
import type { Prediction, XAIResult } from '@/types';

export const predictionsApi = {
  create: async (studyId: string, mriImageId: string): Promise<Prediction> => {
    const res = await apiClient.post('/predictions', { study_id: studyId, mri_image_id: mriImageId });
    return res.data;
  },

  getById: async (id: string): Promise<Prediction> => {
    const res = await apiClient.get(`/predictions/${id}`);
    return res.data;
  },

  listForPatient: async (patientId: string): Promise<Prediction[]> => {
    const res = await apiClient.get(`/patients/${patientId}/predictions`);
    return res.data;
  },
};

export const xaiApi = {
  generate: async (predictionId: string): Promise<XAIResult> => {
    const res = await apiClient.post(`/xai/predictions/${predictionId}`);
    return res.data;
  },
  getById: async (predictionId: string): Promise<XAIResult> => {
    const res = await apiClient.get(`/xai/predictions/${predictionId}`);
    return res.data;
  },
};
