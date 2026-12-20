import { apiClient, apiFetch } from '../lib/apiClient';
import type { AdminUser, EquipmentRequest, AdminDashboardData } from '../types';

export const authService = {
  login: async (email: string, password: string) => {
    const res = await apiFetch<{
      admin: AdminUser;
      accessToken: string;
      refreshToken: string;
    }>(apiClient.post('/auth/admin/login', { email, password }));
    return res.data!;
  },
};

export const searchService = {
  log: async (payload: {
    query: string;
    language: string;
    categoryId?: string;
    village?: string;
    taluka?: string;
    resultsFound: number;
  }) => {
    await apiClient.post('/search/log', payload).catch(() => {
      // Silently fail — logging should never break UX
    });
  },
};

export const otpService = {
  send: async (phone: string, purpose: 'supplier_register' | 'farmer_request') => {
    const res = await apiFetch<{
      phone: string;
      purpose: string;
      expiresInSeconds: number;
      provider: string;
      devOtp?: string;
    }>(apiClient.post('/auth/otp/send', { phone, purpose }));
    return res.data!;
  },

  verify: async (phone: string, code: string, purpose: 'supplier_register' | 'farmer_request') => {
    const res = await apiFetch<{ verified: boolean; otpToken: string }>(
      apiClient.post('/auth/otp/verify', { phone, code, purpose })
    );
    return res.data!;
  },
};

export const requestService = {
  create: async (data: {
    equipmentName: string;
    description?: string;
    userName?: string;
    userPhone?: string;
    village?: string;
    taluka?: string;
    website?: string;
    captchaToken?: string;
  }) => {
    const res = await apiFetch<EquipmentRequest>(
      apiClient.post('/equipment-requests', data)
    );
    return res.data;
  },

  list: async (params?: { page?: number; limit?: number }) => {
    const res = await apiFetch<EquipmentRequest[]>(
      apiClient.get('/equipment-requests', { params })
    );
    return { data: res.data ?? [], pagination: res.pagination };
  },

  updateStatus: async (id: string, status: string, adminNotes?: string) => {
    const res = await apiFetch<EquipmentRequest>(
      apiClient.patch(`/equipment-requests/${id}/status`, { status, adminNotes })
    );
    return res.data;
  },
};

export const adminService = {
  getDashboard: async (): Promise<AdminDashboardData> => {
    const res = await apiFetch<AdminDashboardData>(apiClient.get('/admin/dashboard'));
    return res.data!;
  },
  getAnalytics: async (): Promise<any> => {
    const res = await apiFetch<any>(apiClient.get('/admin/analytics'));
    return res.data!;
  },
};

export const uploadService = {
  uploadImage: async (file: File): Promise<{ url: string; public_id: string }> => {
    const form = new FormData();
    form.append('image', file);
    const res = await apiFetch<{ url: string; public_id: string }>(
      apiClient.post('/upload/image', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
    return res.data!;
  },
};

export const importService = {
  upload: async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await apiFetch<any>(
      apiClient.post('/admin/import/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60_000, // Allow 60s for large files
      })
    );
    return res.data;
  },

  revalidate: async (rows: any[], importLogId: string) => {
    const res = await apiFetch<any>(
      apiClient.post('/admin/import/revalidate', { rows, importLogId })
    );
    return res.data;
  },

  confirm: async (rows: any[], importLogId: string) => {
    const res = await apiFetch<any>(
      apiClient.post('/admin/import/confirm', { rows, importLogId })
    );
    return res.data;
  },

  getHistory: async (page = 1, limit = 20) => {
    const res = await apiFetch<any>(
      apiClient.get('/admin/import/history', { params: { page, limit } })
    );
    return res.data;
  },

  getDetail: async (id: string) => {
    const res = await apiFetch<any>(
      apiClient.get(`/admin/import/history/${id}`)
    );
    return res.data;
  },
};

export const contactService = {
  logContact: async (data: {
    supplierId: string;
    equipmentId?: string;
    contactType: 'call' | 'whatsapp';
    language?: string;
    source?: 'equipment_detail' | 'equipment_card' | 'supplier_profile';
  }) => {
    try {
      await apiClient.post('/contact/log', data);
    } catch {
      // Non-blocking: analytics failures should never interrupt farmer contact flows
    }
  },

  getAnalytics: async () => {
    const res = await apiFetch<any>(apiClient.get('/contact/analytics'));
    return res.data;
  },
};

