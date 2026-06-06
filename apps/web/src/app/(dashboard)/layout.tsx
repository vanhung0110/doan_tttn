'use client';

import { useState } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { useAuthStore } from '@/store/auth.store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Menu, Bell, Search, User, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AnnouncementSystem from '@/components/announcement-system';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      router.push('/login');
    } else if (user.role === 'SYSTEM_OWNER') {
      router.push('/system');
    } else if (user.tenant?.plan === 'FREE') {
      router.push('/about');
    }
  }, [user, router]);

  if (!user || user.role === 'SYSTEM_OWNER' || user.tenant?.plan === 'FREE') return null;

  return (
    <div className="flex min-h-screen bg-[#0a0a1a]">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 border-b border-white/5 bg-card/50 backdrop-blur-xl sticky top-0 z-40 px-4 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-4 flex-1">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="flex gap-2 bg-white/5 border-white/5 hover:bg-white/10 text-muted-foreground hover:text-white"
              onClick={() => router.back()}
            >
              <ChevronLeft className="w-4 h-4" /> <span className="hidden sm:inline">Quay lại</span>
            </Button>

            <div className="max-w-md w-full hidden md:block">
              <Input 
                placeholder="Tìm kiếm..." 
                className="h-9 bg-white/5 border-none"
                icon={<Search className="w-4 h-4" />}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-4">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5 text-muted-foreground" />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-primary rounded-full border-2 border-card" />
            </Button>
            
            <div className="h-8 w-px bg-white/10 mx-1 hidden sm:block" />
            
            <div className="flex items-center gap-3 pl-1">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-white leading-none">{user.fullName}</p>
                <p className="text-[10px] text-muted-foreground mt-1 uppercase font-bold tracking-tighter">
                  {user.role === 'ADMIN' ? 'Quản trị' : 
                   user.role === 'MANAGER' ? 'Quản lý' : 
                   user.role === 'KITCHEN' ? 'Đầu bếp' : 
                   user.role === 'STAFF' ? 'Nhân viên' : 
                   user.role === 'SYSTEM_OWNER' ? 'Admin Hệ Thống' : user.role}
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-indigo-500/20 border border-primary/20 flex items-center justify-center">
                <User className="w-5 h-5 text-primary" />
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 p-4 lg:p-8 overflow-x-hidden">
          <div className="max-w-7xl mx-auto animate-fade-in">
            {children}
          </div>
        </div>
      </main>
      <AnnouncementSystem />
    </div>
  );
}
