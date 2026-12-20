import { apiClient, apiFetch } from '../lib/apiClient';
import type { RentalDeal, PaginationMeta } from '../types';

export const dealService = {
  // Farmer submits a new deal request
  create: async (payload: {
    equipmentId: string;
    farmerName: string;
    farmerPhone: string;
    farmerVillage?: string | null;
    farmerTaluka?: string | null;
    startDate: string;
    endDate: string;
    durationHours?: number;
    durationAcres?: number;
    rateType?: string;
    agreedRate: number;
    estimatedTotal?: number;
    farmerNotes?: string;
  }): Promise<RentalDeal> => {
    const res = await apiFetch<RentalDeal>(apiClient.post('/rental-deals', payload));
    return res.data!;
  },

  // Farmer looks up their deals by phone number
  getMyDeals: async (
    phone: string,
    page = 1,
    limit = 10
  ): Promise<{ deals: RentalDeal[]; pagination?: PaginationMeta }> => {
    const res = await apiFetch<RentalDeal[]>(
      apiClient.get('/rental-deals/my-deals', {
        params: { phone, page, limit },
      })
    );
    return { deals: res.data || [], pagination: res.pagination };
  },

  // Get single deal
  getById: async (id: string): Promise<RentalDeal> => {
    const res = await apiFetch<RentalDeal>(apiClient.get(`/rental-deals/${id}`));
    return res.data!;
  },

  // Farmer cancels pending deal
  cancel: async (id: string, phone: string, reason?: string): Promise<RentalDeal> => {
    const res = await apiFetch<RentalDeal>(
      apiClient.patch(`/rental-deals/${id}/cancel`, { phone, reason })
    );
    return res.data!;
  },

  // Admin gets all transactions
  getAdminTransactions: async (params: {
    status?: string;
    taluka?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    transactions: RentalDeal[];
    pagination?: PaginationMeta;
    summary?: {
      totalRevenue: number;
      completedCount: number;
      confirmedCount: number;
      requestedCount: number;
    };
  }> => {
    const res = await apiClient.get('/admin/transactions', { params });
    return {
      transactions: res.data?.data || [],
      pagination: res.data?.pagination,
      summary: res.data?.summary,
    };
  },

  // Admin export transactions to Excel
  exportTransactions: async (params: { status?: string; taluka?: string }) => {
    const res = await apiClient.get('/admin/transactions/export', {
      params,
      responseType: 'blob',
    });
    const blob = new Blob([res.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `krushirent_transactions_${new Date().toISOString().split('T')[0]}.xlsx`
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
};
