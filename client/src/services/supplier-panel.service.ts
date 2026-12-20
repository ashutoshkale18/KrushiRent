import { apiClient, apiFetch } from '../lib/apiClient';
import type {
  Supplier,
  SupplierUser,
  Equipment,
  RentalDeal,
  PaginationMeta,
  Availability,
} from '../types';

export const supplierPanelService = {
  login: async (phone: string, password: string): Promise<{
    supplier: SupplierUser;
    accessToken: string;
    refreshToken: string;
  }> => {
    const res = await apiFetch<{
      supplier: SupplierUser;
      accessToken: string;
      refreshToken: string;
    }>(apiClient.post('/supplier-panel/login', { phone, password }));
    return res.data!;
  },

  register: async (payload: {
    supplierName: string;
    ownerName: string;
    phone: string;
    password: string;
    whatsappNumber?: string;
    village: string;
    taluka: string;
    address: { line1: string; line2?: string; landmark?: string };
    otpToken?: string;
    captchaToken?: string;
  }): Promise<{
    supplier: SupplierUser;
    accessToken: string;
    refreshToken: string;
  }> => {
    const res = await apiFetch<{
      supplier: SupplierUser;
      accessToken: string;
      refreshToken: string;
    }>(apiClient.post('/supplier-panel/register', payload));
    return res.data!;
  },

  getProfile: async (): Promise<Supplier> => {
    const res = await apiFetch<Supplier>(apiClient.get('/supplier-panel/profile'));
    return res.data!;
  },

  updateProfile: async (
    payload: Partial<Supplier> & { businessName?: string; coordinates?: [number, number] }
  ): Promise<Supplier> => {
    const res = await apiFetch<Supplier>(
      apiClient.put('/supplier-panel/profile', payload)
    );
    return res.data!;
  },

  getEquipment: async (params?: {
    page?: number;
    limit?: number;
    availability?: string;
  }): Promise<{ equipment: Equipment[]; pagination?: PaginationMeta }> => {
    const res = await apiFetch<Equipment[]>(
      apiClient.get('/supplier-panel/equipment', { params })
    );
    return { equipment: res.data || [], pagination: res.pagination };
  },

  getEquipmentById: async (id: string): Promise<Equipment> => {
    const res = await apiFetch<Equipment>(
      apiClient.get(`/supplier-panel/equipment/${id}`)
    );
    return res.data!;
  },

  createEquipment: async (payload: Partial<Equipment>): Promise<Equipment> => {
    const res = await apiFetch<Equipment>(
      apiClient.post('/supplier-panel/equipment', payload)
    );
    return res.data!;
  },

  updateEquipment: async (
    id: string,
    payload: Partial<Equipment>
  ): Promise<Equipment> => {
    const res = await apiFetch<Equipment>(
      apiClient.put(`/supplier-panel/equipment/${id}`, payload)
    );
    return res.data!;
  },

  deleteEquipment: async (id: string): Promise<void> => {
    await apiClient.delete(`/supplier-panel/equipment/${id}`);
  },

  toggleAvailability: async (
    id: string,
    availability: Availability
  ): Promise<Equipment> => {
    const res = await apiFetch<Equipment>(
      apiClient.patch(`/supplier-panel/equipment/${id}/availability`, {
        availability,
      })
    );
    return res.data!;
  },

  updateBlockouts: async (
    id: string,
    bookedDates: { startDate: string | Date; endDate: string | Date }[]
  ): Promise<Equipment> => {
    const res = await apiFetch<Equipment>(
      apiClient.patch(`/supplier-panel/equipment/${id}/blockouts`, {
        bookedDates,
      })
    );
    return res.data!;
  },

  getDeals: async (params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    deals: RentalDeal[];
    pagination?: PaginationMeta;
    counts?: Record<string, number>;
  }> => {
    const res = await apiClient.get('/supplier-panel/deals', { params });
    return {
      deals: res.data?.data || [],
      pagination: res.data?.pagination,
      counts: res.data?.counts,
    };
  },

  confirmDeal: async (id: string, note?: string): Promise<RentalDeal> => {
    const res = await apiFetch<RentalDeal>(
      apiClient.patch(`/supplier-panel/deals/${id}/confirm`, { note })
    );
    return res.data!;
  },

  rejectDeal: async (id: string, rejectionReason?: string): Promise<RentalDeal> => {
    const res = await apiFetch<RentalDeal>(
      apiClient.patch(`/supplier-panel/deals/${id}/reject`, { rejectionReason })
    );
    return res.data!;
  },

  completeDeal: async (
    id: string,
    finalTotal?: number,
    note?: string
  ): Promise<RentalDeal> => {
    const res = await apiFetch<RentalDeal>(
      apiClient.patch(`/supplier-panel/deals/${id}/complete`, {
        finalTotal,
        note,
      })
    );
    return res.data!;
  },

  getAnalytics: async (): Promise<{
    overview: {
      totalEquipment: number;
      availableEquipment: number;
      busyEquipment: number;
      equipmentViews?: number;
      profileViews?: number;
      contactClicks?: number;
      requests?: number;
      confirmedRentals?: number;
      completedRentals?: number;
      cancelledRentals?: number;
      rejectedRentals?: number;
      totalRevenue: number;
      completedRentalsCount?: number;
      pendingRequests: number;
      confirmationRate: number;
    };
    deals: Record<string, number>;
    recentDeals: any[];
  }> => {
    const res = await apiFetch<any>(apiClient.get('/supplier-panel/analytics'));
    return res.data!;
  },
};
