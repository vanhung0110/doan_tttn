'use client';

import { Bell, Search, Wifi, WifiOff } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export function TopBar() {
  const { user } = useAuthStore();
  const [networkOk, setNetworkOk] = useState<boolean | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    // Check IP whitelist status
    const checkNetwork = async () => {
      try {
        await api.get('/auth/me');
        setNetworkOk(true);
      } catch (err: any) {
        setNetworkOk(err.response?.status !== 403);
      }
    };

    // Load unread count
    const loadNotifs = async () => {
      try {
        const res = await api.get('/notifications?limit=1');
        // Count unread — simplified
        setUnreadCount(0);
      } catch {}
    };

    if (user) {
      checkNetwork();
      loadNotifs();
    }
  }, [user]);

  const roleLabels: Record<string, string> = {
    SYSTEM_OWNER: '🔑 System Owner',
    ADMIN: '👑 Admin',
    MANAGER: '👔 Quản lý',
    STAFF: '👤 Nhân viên',
    KITCHEN: '🍳 Bếp',
  };

  return (
    <header className="h-14 flex items-center justify-between px-6 bg-[#0d0d22] border-b border-white/5">
      {/* Left */}
      <div className="flex items-center gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-1.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-violet-500/50 w-64"
            placeholder="Tìm kiếm..."
          />
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        {/* Network status */}
        {user?.role !== 'SYSTEM_OWNER' && networkOk !== null && (
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium
            ${networkOk
              ? 'bg-green-500/15 text-green-400 border border-green-500/30'
              : 'bg-red-500/15 text-red-400 border border-red-500/30'
            }`}
          >
            {networkOk ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {networkOk ? 'Đang ở quán' : 'Ngoài mạng'}
          </div>
        )}

        {/* Notifications */}
        <button className="relative p-2 hover:bg-white/5 rounded-xl transition-colors">
          <Bell className="w-5 h-5 text-white/60" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Role badge */}
        <div className="badge badge-purple">
          {roleLabels[user?.role || ''] || user?.role}
        </div>
      </div>
    </header>
  );
}
