'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, UtensilsCrossed, ShoppingCart, ChefHat,
  Package, Users, Clock, DollarSign, MessageSquare,
  BarChart3, Settings, Coffee, Shield,
  LogOut, ChevronLeft, ChevronRight, Table2, Menu, X, Megaphone, UserSearch, History
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '../ui/button';

const navItems = [
  { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard, roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { href: '/announcements', label: 'Thông báo', icon: Megaphone, roles: ['ADMIN', 'MANAGER', 'STAFF', 'KITCHEN'] },
  { href: '/tables', label: 'Bàn & QR', icon: Table2, roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { href: '/orders', label: 'Đơn hàng', icon: ShoppingCart, roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { href: '/kitchen', label: 'Màn hình bếp', icon: ChefHat, roles: ['ADMIN', 'MANAGER', 'KITCHEN'] },
  { href: '/menu', label: 'Menu', icon: UtensilsCrossed, roles: ['ADMIN', 'MANAGER'] },
  { href: '/inventory', label: 'Kho hàng', icon: Package, roles: ['ADMIN', 'MANAGER'] },
  { href: '/staff', label: 'Nhân viên', icon: Users, roles: ['ADMIN', 'MANAGER'] },
  { href: '/attendance', label: 'Điểm danh', icon: Clock, roles: ['ADMIN', 'MANAGER', 'STAFF', 'KITCHEN'] },
  { href: '/payroll', label: 'Lương', icon: DollarSign, roles: ['ADMIN'] },
  { href: '/analytics', label: 'Báo cáo', icon: BarChart3, roles: ['ADMIN', 'MANAGER'] },
  { href: '/crm', label: 'Khách hàng CRM', icon: UserSearch, roles: ['ADMIN', 'MANAGER'] },
  { href: '/chat', label: 'Chat nội bộ', icon: MessageSquare, roles: ['ADMIN', 'MANAGER', 'STAFF', 'KITCHEN'] },
  { href: '/audit', label: 'Nhật ký', icon: History, roles: ['ADMIN', 'SYSTEM_OWNER'] },
  { href: '/settings', label: 'Cài đặt', icon: Settings, roles: ['ADMIN'] },
  { href: '/system', label: 'Admin hệ thống', icon: Shield, roles: ['SYSTEM_OWNER'] },
];

export function Sidebar({ mobileOpen, setMobileOpen }: { mobileOpen?: boolean; setMobileOpen?: (open: boolean) => void }) {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);

  const filteredNav = navItems.filter(item => item.roles.includes(user?.role || ''));

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    logout();
    window.location.href = '/login';
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-card border-r border-white/5 relative z-50">
      {/* Logo */}
      <div className={cn('flex items-center gap-3 p-6 border-b border-white/5', collapsed && 'justify-center px-0')}>
        <div className="w-10 h-10 bg-gradient-to-br from-primary to-indigo-600 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary/20">
          <Coffee className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="animate-fade-in">
            <p className="text-white font-bold text-lg leading-none tracking-tight">FNB SaaS</p>
            <p className="text-muted-foreground text-[10px] mt-1 font-medium uppercase tracking-widest">
              {user?.role === 'SYSTEM_OWNER' ? 'Quản trị hệ thống' : 'Quản trị doanh nghiệp'}
            </p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
        {filteredNav.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen?.(false)}
              className={cn(
                'sidebar-item group',
                active && 'active',
                collapsed && 'justify-center px-0'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={cn("w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110", active && "text-primary")} />
              {!collapsed && <span>{item.label}</span>}
              {active && !collapsed && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
            </Link>
          );
        })}
      </nav>

      {/* User + Logout */}
      <div className="p-4 border-t border-white/5 space-y-4">
        {!collapsed && (
          <div className="flex items-center gap-3 px-3 py-3 rounded-2xl bg-white/5 border border-white/5">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-500 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
              {user?.fullName?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-bold truncate">{user?.fullName}</p>
              <p className="text-muted-foreground text-[10px] font-medium truncate uppercase">{user?.role}</p>
            </div>
          </div>
        )}
        
        <div className="flex gap-2">
          {!collapsed && (
            <Button 
              variant="ghost" 
              className="flex-1 justify-start text-red-400 hover:text-red-300 hover:bg-red-500/10 px-3"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5 mr-3" />
              <span>Đăng xuất</span>
            </Button>
          )}
          
          <Button
            variant="secondary"
            size="icon"
            className={cn("rounded-xl border-white/5", !collapsed && "w-10")}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={cn(
        'hidden lg:block transition-all duration-300 ease-in-out h-screen sticky top-0',
        collapsed ? 'w-20' : 'w-72',
      )}>
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar (Drawer) */}
      <div className={cn(
        "fixed inset-0 z-[100] lg:hidden transition-opacity duration-300",
        mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      )}>
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen?.(false)} />
        <div className={cn(
          "absolute inset-y-0 left-0 w-72 transition-transform duration-300 ease-in-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          {SidebarContent}
          <button 
            className="absolute top-4 right-[-50px] w-10 h-10 bg-card border border-white/10 rounded-xl flex items-center justify-center text-white shadow-xl"
            onClick={() => setMobileOpen?.(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </>
  );
}
