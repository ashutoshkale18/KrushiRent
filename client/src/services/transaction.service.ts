import { apiClient, apiFetch } from '../lib/apiClient';
import type { Transaction, ApiResponse } from '../types';

export interface CreateTransactionPayload {
  equipmentId: string;
  farmerName?: string;
  farmerPhone?: string;
  farmerVillage?: string | null;
  farmerTaluka?: string | null;
  startDate: string;
  endDate: string;
  durationHours?: number;
  durationAcres?: number;
  quantity?: number;
  rateType?: string;
  agreedRate: number;
  estimatedTotal?: number;
  farmerNotes?: string;
  location?: {
    villageName?: string;
    talukaName?: string;
    district?: string;
    state?: string;
  };
}

export interface SupplierRequestsResponse {
  requests: Transaction[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: Record<string, number>;
}

export interface AdminTransactionParams {
  status?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  village?: string;
  taluka?: string;
  supplierId?: string;
  page?: number;
  limit?: number;
}

export interface AdminTransactionSummary {
  totalRevenue: number;
  completedCount: number;
  confirmedCount: number;
  pendingCount: number;
  cancelledCount: number;
  rejectedCount: number;
}

export interface AdminTransactionResponse {
  transactions: Transaction[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  statusCounts: Record<string, number>;
  summary: AdminTransactionSummary;
}

export const transactionService = {
  // Create a new rental transaction
  async create(payload: CreateTransactionPayload): Promise<Transaction> {
    const res = await apiFetch<Transaction>(
      apiClient.post('/transactions', payload)
    );
    return res.data!;
  },

  // Farmer views own transactions
  async getMyTransactions(params?: {
    status?: string;
    page?: number;
    limit?: number;
    phone?: string;
  }): Promise<{ transactions: Transaction[]; pagination: any }> {
    const res = await apiClient.get<ApiResponse<Transaction[]>>('/transactions/my', {
      params,
    });
    return {
      transactions: res.data.data || [],
      pagination: res.data.pagination,
    };
  },

  // Get transaction by ID
  async getById(id: string): Promise<Transaction> {
    const res = await apiFetch<Transaction>(apiClient.get(`/transactions/${id}`));
    return res.data!;
  },

  // Farmer cancels transaction
  async cancel(id: string, reason?: string, phone?: string): Promise<Transaction> {
    const res = await apiFetch<Transaction>(
      apiClient.post(`/transactions/${id}/cancel`, {
        reason,
        cancellationReason: reason,
        phone,
      })
    );
    return res.data!;
  },

  // Farmer confirms completion
  async confirmCompletion(id: string, note?: string): Promise<Transaction> {
    const res = await apiFetch<Transaction>(
      apiClient.post(`/transactions/${id}/confirm-completion`, { note })
    );
    return res.data!;
  },

  // Supplier views incoming requests
  async getSupplierRequests(params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<SupplierRequestsResponse> {
    const res = await apiClient.get('/supplier/requests', { params });
    return {
      requests: res.data.data || [],
      pagination: res.data.pagination,
      counts: res.data.counts || {},
    };
  },

  // Supplier views confirmed / completed transactions
  async getSupplierTransactions(params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ transactions: Transaction[]; pagination: any }> {
    const res = await apiClient.get<ApiResponse<Transaction[]>>('/supplier/transactions', {
      params,
    });
    return {
      transactions: res.data.data || [],
      pagination: res.data.pagination,
    };
  },

  // Supplier confirms transaction
  async confirm(id: string, note?: string): Promise<Transaction> {
    const res = await apiFetch<Transaction>(
      apiClient.post(`/transactions/${id}/confirm`, { note })
    );
    return res.data!;
  },

  // Supplier rejects transaction
  async reject(id: string, reason?: string): Promise<Transaction> {
    const res = await apiFetch<Transaction>(
      apiClient.post(`/transactions/${id}/reject`, {
        reason,
        rejectionReason: reason,
      })
    );
    return res.data!;
  },

  // Supplier completes transaction
  async complete(id: string, finalTotal?: number, note?: string): Promise<Transaction> {
    const res = await apiFetch<Transaction>(
      apiClient.post(`/transactions/${id}/complete`, { finalTotal, note })
    );
    return res.data!;
  },

  // ---- Admin-only methods ----

  async getAdminTransactions(params: AdminTransactionParams): Promise<AdminTransactionResponse> {
    const res = await apiClient.get('/admin/transactions', { params });
    return {
      transactions: res.data.data || [],
      pagination: res.data.pagination,
      statusCounts: res.data.statusCounts || {},
      summary: res.data.summary || {},
    };
  },

  async getAdminCompletedTransactions(params: AdminTransactionParams): Promise<AdminTransactionResponse> {
    const res = await apiClient.get('/admin/transactions/completed', { params });
    return {
      transactions: res.data.data || [],
      pagination: res.data.pagination,
      statusCounts: res.data.statusCounts || {},
      summary: res.data.summary || {},
    };
  },

  /** Downloads a file (xlsx/csv/pdf) directly in the browser using an anchor tag. */
  async exportAdminTransactions(
    params: AdminTransactionParams & { format?: 'xlsx' | 'csv' | 'pdf' }
  ): Promise<void> {
    const format = params.format || 'xlsx';
    // Build query string
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.search) qs.set('search', params.search);
    if (params.village) qs.set('village', params.village);
    if (params.taluka) qs.set('taluka', params.taluka);
    if (params.supplierId) qs.set('supplierId', params.supplierId);
    qs.set('format', format);

    const token = localStorage.getItem('kr_access_token');
    const res = await fetch(`/api/admin/transactions/export?${qs.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (!res.ok) throw new Error('Export failed');

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    a.href = url;
    a.download = `krushirent_transactions_${dateStr}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};
