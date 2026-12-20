import { apiClient, apiFetch } from '../lib/apiClient';
import type {
  Equipment,
  SearchParams,
  PaginationMeta,
} from '../types';

export interface EquipmentListResponse {
  data: Equipment[];
  pagination: PaginationMeta;
}

export const equipmentService = {
  /** Public search — used by farmer search results page */
  search: async (params: SearchParams): Promise<EquipmentListResponse> => {
    const res = await apiFetch<Equipment[]>(
      apiClient.get('/equipment', { params })
    );
    return {
      data: res.data ?? [],
      pagination: res.pagination ?? { page: 1, limit: 20, total: 0, totalPages: 0 },
    };
  },

  /** Get a single equipment by ID */
  getById: async (id: string): Promise<Equipment> => {
    const res = await apiFetch<Equipment>(apiClient.get(`/equipment/${id}`));
    if (!res.data) throw new Error('Equipment not found');
    return res.data;
  },

  // ----- Admin -----

  listAdmin: async (params: { page?: number; limit?: number; search?: string }) => {
    const res = await apiFetch<Equipment[]>(
      apiClient.get('/equipment/admin/all', { params })
    );
    return { data: res.data ?? [], pagination: res.pagination };
  },

  create: async (data: any) => {
    const res = await apiFetch<Equipment>(apiClient.post('/equipment', data));
    return res.data;
  },

  update: async (id: string, data: Partial<Equipment>) => {
    const res = await apiFetch<Equipment>(apiClient.put(`/equipment/${id}`, data));
    return res.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/equipment/${id}`);
  },
};
