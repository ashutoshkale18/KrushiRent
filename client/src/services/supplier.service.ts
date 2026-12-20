import { apiClient, apiFetch } from '../lib/apiClient';
import type { Supplier } from '../types';

export const supplierService = {
  getById: async (id: string): Promise<Supplier> => {
    const res = await apiFetch<Supplier>(apiClient.get(`/suppliers/${id}`));
    if (!res.data) throw new Error('Supplier not found');
    return res.data;
  },

  listAdmin: async (params: { page?: number; limit?: number; search?: string }) => {
    const res = await apiFetch<Supplier[]>(apiClient.get('/suppliers', { params }));
    return { data: res.data ?? [], pagination: res.pagination };
  },

  create: async (data: Partial<Supplier>) => {
    const res = await apiFetch<Supplier>(apiClient.post('/suppliers', data));
    return res.data;
  },

  update: async (id: string, data: Partial<Supplier>) => {
    const res = await apiFetch<Supplier>(apiClient.put(`/suppliers/${id}`, data));
    return res.data;
  },

  updateStatus: async (
    id: string,
    status: 'Pending' | 'Verified' | 'Suspended',
    active?: boolean
  ) => {
    const res = await apiFetch<Supplier>(
      apiClient.patch(`/suppliers/${id}/status`, { status, active })
    );
    return res.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/suppliers/${id}`);
  },
};
