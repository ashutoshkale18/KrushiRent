import { apiClient, apiFetch } from '../lib/apiClient';
import type { AdminUser } from '../types';

export const adminUserService = {
  list: async (): Promise<AdminUser[]> => {
    const res = await apiFetch<AdminUser[]>(apiClient.get('/admin/users'));
    return res.data || [];
  },

  create: async (payload: {
    name: string;
    email: string;
    password: string;
    role?: string;
  }): Promise<AdminUser> => {
    const res = await apiFetch<AdminUser>(apiClient.post('/admin/users', payload));
    return res.data!;
  },

  update: async (
    id: string,
    payload: {
      name?: string;
      email?: string;
      password?: string;
      role?: string;
      active?: boolean;
    }
  ): Promise<AdminUser> => {
    const res = await apiFetch<AdminUser>(apiClient.patch(`/admin/users/${id}`, payload));
    return res.data!;
  },

  delete: async (id: string): Promise<{ message: string }> => {
    const res = await apiFetch<{ message: string }>(
      apiClient.delete(`/admin/users/${id}`)
    );
    return res.data!;
  },
};
