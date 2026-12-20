/**
 * FarmerNotificationBell — lightweight in-app bell for public farmers.
 * Polls /api/notifications?phone=<phone> every 30s.
 * Only renders when kr_farmer_phone is present in localStorage.
 * Uses the user's current language for notification titles/messages.
 */
import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Clock, X } from 'lucide-react';
import { notificationService } from '@/services/notification.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { useTranslation } from 'react-i18next';
import { t as tl } from '@/lib/utils';
import type { NotificationItem } from '@/types';

const ICON_MAP: Record<string, string> = {
  deal_requested:  '📋',
  deal_confirmed:  '✅',
  deal_rejected:   '❌',
  deal_completed:  '🎉',
  deal_cancelled:  '🚫',
  system:          '🔔',
};

export function FarmerNotificationBell() {
  const phone = localStorage.getItem('kr_farmer_phone') || '';
  // Do not render at all for anonymous users
  if (!phone) return null;

  return <FarmerNotificationBellInner phone={phone} />;
}

function FarmerNotificationBellInner({ phone }: { phone: string }) {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data, refetch } = useQuery({
    queryKey: ['farmer-notifications', phone],
    queryFn: () => notificationService.getNotifications({ phone, limit: 20 }),
    refetchInterval: 30_000,
    staleTime: 25_000,
    enabled: !!phone,
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllAsRead(phone),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['farmer-notifications'] }),
  });

  const markSingleMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['farmer-notifications'] }),
  });

  // Close on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const notifications: NotificationItem[] = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const getLocalizedText = (field: NotificationItem['title'] | undefined, fallback = '') => {
    if (!field) return fallback;
    return tl(field, lang) || field.en || fallback;
  };

  const relativeTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" });
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell icon button */}
      <button
        id="farmer-notification-bell"
        type="button"
        aria-label={t('notifications.title', { defaultValue: 'Notifications' })}
        onClick={() => { setIsOpen((v) => !v); refetch(); }}
        className="relative p-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors active:scale-95"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[9px] font-black h-4 w-4 rounded-full flex items-center justify-center shadow animate-bounce">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {isOpen && (
        <div
          id="farmer-notification-dropdown"
          className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden"
          style={{ animation: 'fadeInSlide 0.15s ease' }}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
            <div className="flex items-center gap-2">
              <Bell size={14} className="text-brand-600" />
              <span className="font-bold text-sm text-gray-900">
                {t('notifications.title', { defaultValue: 'Notifications' })}
              </span>
              {unreadCount > 0 && (
                <span className="bg-red-100 text-red-700 text-[10px] font-black px-2 py-0.5 rounded-full">
                  {unreadCount} {t('notifications.new', { defaultValue: 'new' })}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllMutation.mutate()}
                  className="text-[11px] font-semibold text-brand-700 hover:text-brand-900 flex items-center gap-1 active:scale-95"
                  aria-label={t('notifications.mark_all_read', { defaultValue: 'Mark all read' })}
                >
                  <CheckCheck size={13} />
                  {t('notifications.mark_all_read', { defaultValue: 'Mark all read' })}
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-lg transition-colors"
                aria-label="Close"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Notification list */}
          <div className="max-h-96 overflow-y-auto divide-y divide-gray-50">
            {notifications.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-2xl mb-1">🔔</p>
                <p className="text-xs text-gray-400 font-medium">
                  {t('notifications.empty', { defaultValue: 'No notifications yet' })}
                </p>
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => {
                    if (!n.read) markSingleMutation.mutate(n._id);
                  }}
                  className={`w-full text-left px-4 py-3 transition-colors hover:bg-gray-50 ${!n.read ? 'bg-brand-50/50' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    {/* Icon */}
                    <span className="text-lg leading-none mt-0.5 shrink-0">
                      {ICON_MAP[n.type] || '🔔'}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-bold text-gray-900 leading-snug ${!n.read ? 'font-black' : ''}`}>
                        {getLocalizedText(n.title)}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed line-clamp-2">
                        {getLocalizedText(n.message)}
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        <Clock size={10} className="text-gray-300" />
                        <span className="text-[10px] text-gray-400">{relativeTime(n.createdAt)}</span>
                        {!n.read && (
                          <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-600 inline-block" />
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
