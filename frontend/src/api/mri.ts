import apiClient from './client';
import type { MRIStudy, MRIImage, BrainVisualization, BrainSlice } from '@/types';

export const mriApi = {
  createStudy: async (patientId: string, studyType: string, notes?: string): Promise<MRIStudy> => {
    const res = await apiClient.post('/mri/studies', { patient_id: patientId, study_type: studyType, notes });
    return res.data;
  },

  listForPatient: async (patientId: string): Promise<MRIStudy[]> => {
    const res = await apiClient.get(`/mri/studies/patient/${patientId}`);
    return res.data;
  },

  getStudy: async (studyId: string): Promise<MRIStudy> => {
    const res = await apiClient.get(`/mri/studies/${studyId}`);
    return res.data;
  },

  uploadImage: async (studyId: string, file: File, onProgress?: (pct: number) => void): Promise<MRIImage> => {
    const form = new FormData();
    form.append('file', file);
    const res = await apiClient.post(`/mri/studies/${studyId}/images`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total));
      },
    });
    return res.data;
  },

  getImageFile: (imagePath: string): string => `/api/v1/documents/file?path=${encodeURIComponent(imagePath)}`,
};

export const brainApi = {
  getVisualization: async (studyId: string, predictionId?: string): Promise<BrainVisualization> => {
    const params = predictionId ? { prediction_id: predictionId } : {};
    const res = await apiClient.get(`/brain/${studyId}/visualization`, { params });
    return res.data;
  },

  getSlices: async (studyId: string, plane: string = 'AXIAL'): Promise<{ slices: BrainSlice[] }> => {
    const res = await apiClient.get(`/brain/${studyId}/slices`, { params: { plane } });
    return res.data;
  },
};
