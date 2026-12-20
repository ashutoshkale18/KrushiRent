import { apiClient, apiFetch } from '../lib/apiClient';
import type { NotificationItem } from '../types';

export const notificationService = {
  getNotifications: async (params?: {
    unread?: boolean;
    phone?: string;
    limit?: number;
  }): Promise<{ notifications: NotificationItem[]; unreadCount: number }> => {
    const res = await apiFetch<{
      notifications: NotificationItem[];
      unreadCount: number;
    }>(apiClient.get('/notifications', { params }));
    return res.data || { notifications: [], unreadCount: 0 };
  },

  markAsRead: async (id: string): Promise<NotificationItem> => {
    const res = await apiFetch<NotificationItem>(
      apiClient.patch(`/notifications/${id}/read`)
    );
    return res.data!;
  },

  markAllAsRead: async (phone?: string): Promise<{ success: boolean }> => {
    const res = await apiFetch<{ success: boolean }>(
      apiClient.patch('/notifications/read-all', { phone })
    );
    return res.data || { success: true };
  },
};
