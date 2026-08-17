import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Bot, Search, X, CheckCircle, AlertTriangle, Info, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { notificationsApi } from '@/api/analytics';
import type { Notification, UserRole } from '@/types';

const dashboardPath: Record<UserRole, string> = {
  PATIENT: '/patient/dashboard',
  DOCTOR: '/doctor/dashboard',
  RADIOLOGIST: '/radiologist/dashboard',
  LAB_TECHNICIAN: '/lab/dashboard',
};

const assistantPath: Record<UserRole, string> = {
  PATIENT: '/patient/assistant',
  DOCTOR: '/doctor/assistant',
  RADIOLOGIST: '/radiologist/assistant',
  LAB_TECHNICIAN: '/lab/profile',
};

interface TopBarProps {
  sidebarCollapsed: boolean;
  title?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ sidebarCollapsed, title }) => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    notificationsApi.list().then(setNotifications).catch(() => {});
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const priorityIcon = (p: Notification['priority']) => {
    switch (p) {
      case 'CRITICAL': return <AlertCircle size={14} className="text-danger" />;
      case 'HIGH': return <AlertTriangle size={14} className="text-warning" />;
      case 'NORMAL': return <Info size={14} className="text-primary" />;
      default: return <CheckCircle size={14} className="text-success" />;
    }
  };

  return (
    <header
      className={`fixed top-0 right-0 z-40 h-16 bg-bg-surface border-b border-border
        flex items-center justify-between px-6 transition-all duration-300
        ${sidebarCollapsed ? 'left-[68px]' : 'left-64'}`}
    >
      {/* Left: Page title / breadcrumb */}
      <div className="flex items-center gap-3">
        {title && (
          <h1 className="text-base font-semibold text-text-primary">{title}</h1>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1">
        {/* AI Assistant shortcut */}
        {user && (
          <button
            onClick={() => navigate(assistantPath[user.role])}
            className="btn-icon relative group"
            title="Open AI Medical Assistant"
          >
            <Bot size={18} />
            <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-dark-800 text-white text-xs px-2 py-1 rounded-md
              opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
              AI Assistant
            </span>
          </button>
        )}

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setShowNotifications((v) => !v)}
            className="btn-icon relative"
            title="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-danger rounded-full border-2 border-bg-surface" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-bg-surface rounded-xl border border-border shadow-xl z-50 animate-in">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <span className="text-sm font-semibold text-text-primary">
                  Notifications {unreadCount > 0 && (
                    <span className="ml-1.5 badge badge-red">{unreadCount} new</span>
                  )}
                </span>
                <button onClick={() => setShowNotifications(false)} className="btn-icon !w-6 !h-6">
                  <X size={14} />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-sm text-text-muted">No notifications</div>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <div
                      key={n.id}
                      className={`flex gap-3 px-4 py-3 border-b border-border last:border-0 hover:bg-bg-muted cursor-pointer
                        ${!n.is_read ? 'bg-primary-50/50' : ''}`}
                      onClick={() => notificationsApi.markRead(n.id).catch(() => {})}
                    >
                      <div className="mt-0.5 shrink-0">{priorityIcon(n.priority)}</div>
                      <div>
                        <div className="text-sm font-medium text-text-primary leading-tight">{n.title}</div>
                        <div className="text-xs text-text-muted mt-0.5 line-clamp-2">{n.message}</div>
                      </div>
                      {!n.is_read && (
                        <div className="ml-auto mt-1 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User avatar shortcut */}
        {user && (
          <div
            className="w-8 h-8 rounded-full bg-primary flex items-center justify-center cursor-pointer ml-1"
            onClick={() => navigate(dashboardPath[user.role])}
          >
            <span className="text-white text-sm font-bold">
              {user.full_name.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
      </div>
    </header>
  );
};
