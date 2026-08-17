import apiClient from './client';
import type { VaultItem } from '@/types';

export const vaultApi = {
  upload: async (
    file: File,
    meta: { category: string; name: string; description?: string; document_date?: string; doctor_name?: string; hospital_name?: string; tags?: string[] },
    onProgress?: (pct: number) => void
  ): Promise<VaultItem> => {
    const form = new FormData();
    form.append('file', file);
    form.append('category', meta.category);
    form.append('name', meta.name);
    if (meta.description) form.append('description', meta.description);
    if (meta.document_date) form.append('document_date', meta.document_date);
    if (meta.doctor_name) form.append('doctor_name', meta.doctor_name);
    if (meta.hospital_name) form.append('hospital_name', meta.hospital_name);
    form.append('tags', JSON.stringify(meta.tags || []));

    const res = await apiClient.post('/medical-vault/items', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total));
      },
    });
    return res.data;
  },

  list: async (category?: string, search?: string): Promise<VaultItem[]> => {
    const res = await apiClient.get('/medical-vault/items', { params: { category, search } });
    return res.data;
  },

  delete: async (itemId: string): Promise<void> => {
    await apiClient.delete(`/medical-vault/items/${itemId}`);
  },

  getFileUrl: (path: string): string => `/api/v1/documents/file?path=${encodeURIComponent(path)}`,
};
