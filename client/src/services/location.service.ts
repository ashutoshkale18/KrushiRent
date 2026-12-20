import { apiClient, apiFetch } from '../lib/apiClient';
import type { Location } from '../types';

export const locationService = {
  listTalukas: async (): Promise<Location[]> => {
    const res = await apiFetch<Location[]>(
      apiClient.get('/locations/talukas', { params: { _v: 2 } })
    );
    return res.data ?? [];
  },

  listVillagesByTaluka: async (talukaId: string): Promise<Location[]> => {
    const res = await apiFetch<Location[]>(
      apiClient.get(`/locations/villages/${talukaId}`, { params: { _v: 2 } })
    );
    return res.data ?? [];
  },
};
