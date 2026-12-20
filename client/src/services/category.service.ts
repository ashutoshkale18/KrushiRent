import { apiClient, apiFetch } from '../lib/apiClient';
import type { EquipmentCategory } from '../types';

export const categoryService = {
  list: async (): Promise<EquipmentCategory[]> => {
    const res = await apiFetch<EquipmentCategory[]>(apiClient.get('/categories'));
    return res.data ?? [];
  },

  create: async (data: Partial<EquipmentCategory>) => {
    const res = await apiFetch<EquipmentCategory>(apiClient.post('/categories', data));
    return res.data;
  },

  update: async (id: string, data: Partial<EquipmentCategory>) => {
    const res = await apiFetch<EquipmentCategory>(apiClient.put(`/categories/${id}`, data));
    return res.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/categories/${id}`);
  },
};
