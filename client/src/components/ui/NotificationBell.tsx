import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Clock } from 'lucide-react';
import { notificationService } from '@/services/notification.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { useTranslation } from 'react-i18next';
import { t as tl } from '@/lib/utils';
import type { NotificationItem } from '@/types';

interface NotificationBellProps {
  phone?: string;
  className?: string;
}

export function NotificationBell({ phone, className = '' }: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const lang = useTranslatedLanguage();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data, refetch } = useQuery({
    queryKey: ['notifications', phone],
    queryFn: () => notificationService.getNotifications({ phone, limit: 15 }),
    refetchInterval: 25_000,
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllAsRead(phone),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markSingleMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          refetch();
        }}
        className="relative p-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors active:scale-95"
        title="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black h-5 w-5 rounded-full flex items-center justify-center shadow-xs animate-bounce">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-gray-200 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="p-3.5 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-gray-900">
                {t('notifications.title', { defaultValue: 'Notifications' })}
              </span>
              {unreadCount > 0 && (
                <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">
                  {unreadCount} {t('notifications.new', { defaultValue: 'new' })}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllMutation.mutate()}
                className="text-xs font-semibold text-brand-700 hover:text-brand-900 flex items-center gap-1 active:scale-95"
              >
                <CheckCheck size={14} />
                {t('notifications.mark_all_read', { defaultValue: 'Mark all read' })}
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-gray-400 text-xs">
                {t('notifications.empty', { defaultValue: 'No notifications yet.' })}
              </div>
            ) : (
              notifications.map((n: NotificationItem) => (
                <div
                  key={n._id}
                  onClick={() => {
                    if (!n.read) markSingleMutation.mutate(n._id);
                  }}
                  className={`p-3 text-left transition-colors cursor-pointer ${
                    n.read ? 'bg-white hover:bg-gray-50' : 'bg-emerald-50/60 hover:bg-emerald-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-xs font-bold leading-tight ${n.read ? 'text-gray-800' : 'text-emerald-950 font-black'}`}>
                      {tl(n.title, lang)}
                    </p>
                    {!n.read && (
                      <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    {tl(n.message, lang)}
                  </p>
                  <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-1.5">
                    <Clock size={10} />
                    <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
