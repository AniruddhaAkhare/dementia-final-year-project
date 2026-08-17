import apiClient from './client';
import type { TokenResponse, User, RegistrationForm } from '@/types';

export const authApi = {
  login: async (
    email: string,
    password: string
  ): Promise<TokenResponse> => {
    const res = await apiClient.post('/auth/login', {
      email,
      password,
    });

    return res.data;
  },

  register: async (form: RegistrationForm): Promise<User> => {
    const res = await apiClient.post('/auth/register', form);
    return res.data;
  },

  me: async (): Promise<User> => {
    const res = await apiClient.get('/users/me');
    return res.data;
  },

  refreshToken: async (
    refreshToken: string
  ): Promise<TokenResponse> => {
    const res = await apiClient.post('/auth/refresh', {
      refresh_token: refreshToken,
    });

    return res.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout').catch(() => { });

    localStorage.removeItem('access_token');
    localStorage.removeItem('user_data');
  },
};