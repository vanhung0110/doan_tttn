'use client';

import { useState } from 'react';
import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { format, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import {
  Building2, Users, TrendingUp, AlertTriangle, CheckCircle,
  XCircle, Clock, Plus, Search, RefreshCcw, Lock, Unlock, LogOut,
  Trash2, Edit, BarChart3, Shield, Crown, ChevronRight,
  MoreVertical, ExternalLink, Activity, Globe, Loader2,
  LayoutDashboard, CreditCard, Settings, BellRing
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { BillingTab } from './components/BillingTab';
import { ConfigTab } from './components/ConfigTab';
import { BroadcastTab } from './components/BroadcastTab';
import { LeadsTab } from './components/LeadsTab';
import { PlatformAnalyticsTab } from './components/PlatformAnalyticsTab';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';

interface Tenant {
  id: string;
  name: string;
  brandName: string;
  slug: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';
  plan: 'BASIC' | 'PRO' | 'ENTERPRISE';
  serviceEndAt: string;
  daysRemaining: number;
  logoUrl?: string;
  _count: { users: number };
}

interface SystemStats {
  totalActive: number;
  totalSuspended: number;
  totalExpired: number;
  revenueThisMonth: number;
  monthlyGrowth: { month: string; count: number }[];
}

const STATUS_CONFIG: Record<string, { label: string; variant: any; icon: any }> = {
  ACTIVE: { label: 'Hoạt động', variant: 'success', icon: CheckCircle },
  SUSPENDED: { label: 'Tạm khóa', variant: 'warning', icon: Lock },
  EXPIRED: { label: 'Hết hạn', variant: 'destructive', icon: AlertTriangle },
};

const PLAN_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  ENTERPRISE: { label: 'Enterprise', color: 'text-amber-400', bg: 'bg-amber-500/10' },
  PRO: { label: 'Pro', color: 'text-violet-400', bg: 'bg-violet-500/10' },
  BASIC: { label: 'Basic', color: 'text-slate-400', bg: 'bg-slate-400/10' },
  FREE: { label: 'Free', color: 'text-zinc-400', bg: 'bg-zinc-500/10' },
};

export default function SystemOwnerPage() {
  const qc = useQueryClient();
  const router = useRouter();
  const { user } = useAuthStore();

  useEffect(() => {
    if (!user || user.role !== 'SYSTEM_OWNER') {
      router.push('/login');
    }
  }, [user, router]);
  const [activeTab, setActiveTab] = useState('tenants');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [onboardLead, setOnboardLead] = useState<any>(null);
  const [renewModal, setRenewModal] = useState<Tenant | null>(null);
  const [usersModal, setUsersModal] = useState<Tenant | null>(null);

  const { data: stats, isLoading: isStatsLoading } = useQuery<SystemStats>({
    queryKey: ['system-stats'],
    queryFn: () => api.get('/tenants/stats').then(r => r.data),
  });

  const { data: tenantsData, isLoading } = useQuery<{ tenants: Tenant[]; total: number }>({
    queryKey: ['tenants', search, statusFilter, planFilter],
    queryFn: () =>
      api.get('/tenants', { params: { search, status: statusFilter, plan: planFilter, limit: 50 } }).then(r => r.data),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/tenants/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tenants'] });
      toast.success('Cập nhật trạng thái thành công');
    },
  });

  const tenants = tenantsData?.tenants || [];

  if (!user || user.role !== 'SYSTEM_OWNER') return null;

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-white p-4 lg:p-8 space-y-8 pb-20">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-xl shadow-primary/20">
            <Crown className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Hệ thống SaaS</h1>
            <p className="text-muted-foreground flex items-center gap-2 mt-1">
              <Activity className="w-3.5 h-3.5 text-emerald-500" />
              Quản trị toàn bộ nền tảng & Doanh nghiệp
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="sm" 
            className="hidden sm:flex gap-2 border-white/5 bg-white/5"
            onClick={() => {
              qc.invalidateQueries();
              toast.success('Đã làm mới dữ liệu');
            }}
          >
            <RefreshCcw className="w-4 h-4" /> Làm mới
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="hidden sm:flex gap-2 border-rose-500/30 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20"
            onClick={async () => {
              try {
                await api.post('/auth/logout');
              } catch (e) {}
              useAuthStore.getState().logout();
              window.location.href = '/login';
            }}
          >
            <LogOut className="w-4 h-4" /> Đăng xuất
          </Button>
          <Button onClick={() => setShowCreate(true)} className="gap-2 shadow-lg shadow-primary/20 h-11 px-6">
            <Plus className="w-4 h-4" /> Tạo doanh nghiệp
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {[
          { label: 'Hoạt động', value: stats?.totalActive ?? 0, icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { label: 'Tạm khóa', value: stats?.totalSuspended ?? 0, icon: Lock, color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { label: 'Hết hạn', value: stats?.totalExpired ?? 0, icon: XCircle, color: 'text-rose-400', bg: 'bg-rose-500/10' },
          { label: 'Doanh thu tháng', value: `${((stats?.revenueThisMonth ?? 0) / 1e6).toFixed(1)}M`, icon: TrendingUp, color: 'text-violet-400', bg: 'bg-violet-500/10' },
        ].map((item) => (
          <Card key={item.label} className="border-white/5 bg-card/40 hover:border-white/10 transition-colors">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{item.label}</p>
                <div className={cn("p-2 rounded-lg", item.bg)}>
                  <item.icon className={cn("w-4 h-4", item.color)} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight">{item.value}</span>
                {item.label === 'Hoạt động' && <span className="text-[10px] text-emerald-500 font-bold tracking-tighter uppercase">Online</span>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs Navigation */}
      <div className="flex overflow-x-auto gap-2 pb-2 border-b border-white/5 hide-scrollbar">
        {[
          { id: 'tenants', label: 'Quản lý doanh nghiệp', icon: LayoutDashboard },
          { id: 'leads', label: 'Khách hàng tiềm năng', icon: Users },
          { id: 'analytics', label: 'Thống kê nền tảng', icon: BarChart3 },
          { id: 'billing', label: 'Xét duyệt thanh toán', icon: CreditCard },
          { id: 'config', label: 'Cấu hình gói dịch vụ', icon: Settings },
          { id: 'broadcast', label: 'Thông báo hệ thống', icon: BellRing },
        ].map(tab => (
          <Button
            key={tab.id}
            variant={activeTab === tab.id ? 'primary' : 'ghost'}
            className={cn(
              "gap-2 h-10 px-4 whitespace-nowrap rounded-t-lg rounded-b-none border-b-2 border-transparent transition-all",
              activeTab === tab.id ? "border-primary bg-white/5" : "hover:bg-white/5"
            )}
            onClick={() => setActiveTab(tab.id)}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
          </Button>
        ))}
      </div>

      {/* Main Tab Content */}
      {activeTab === 'tenants' && (
        <Card className="border-white/5 bg-card/40 backdrop-blur-sm overflow-hidden animate-fade-in">
        <CardHeader className="border-b border-white/5 p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardTitle className="text-xl">Danh sách doanh nghiệp</CardTitle>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              <div className="relative w-full sm:w-80">
                <Input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Tìm theo tên, slug..."
                  className="h-10 bg-white/5 border-none"
                  icon={<Search className="w-4 h-4" />}
                />
              </div>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="w-full sm:w-auto px-4 h-10 bg-white/5 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all outline-none"
              >
                <option value="" className="bg-slate-900">Tất cả trạng thái</option>
                <option value="ACTIVE" className="bg-slate-900">Đang hoạt động</option>
                <option value="SUSPENDED" className="bg-slate-900">Tạm khóa</option>
                <option value="EXPIRED" className="bg-slate-900">Hết hạn</option>
              </select>
              <select
                value={planFilter}
                onChange={e => setPlanFilter(e.target.value)}
                className="w-full sm:w-auto px-4 h-10 bg-white/5 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all outline-none"
              >
                <option value="" className="bg-slate-900">Tất cả gói</option>
                <option value="ENTERPRISE" className="bg-slate-900">Gói Enterprise</option>
                <option value="PRO" className="bg-slate-900">Gói Pro</option>
                <option value="BASIC" className="bg-slate-900">Gói Basic</option>
                <option value="FREE" className="bg-slate-900">Gói Free (chưa mua)</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5 text-muted-foreground text-[10px] font-bold uppercase tracking-widest">
                <th className="px-6 py-4 text-left">Doanh nghiệp</th>
                <th className="px-6 py-4 text-left">Gói dịch vụ</th>
                <th className="px-6 py-4 text-left">Trạng thái</th>
                <th className="px-6 py-4 text-left">Cơ sở dữ liệu</th>
                <th className="px-6 py-4 text-left">Hết hạn</th>
                <th className="px-6 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center opacity-30">
                      <Loader2 className="w-8 h-8 animate-spin mb-4" />
                      <p className="text-sm font-medium">Đang tải dữ liệu doanh nghiệp...</p>
                    </div>
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center opacity-20">
                      <Globe className="w-12 h-12 mb-4" />
                      <p className="text-sm italic">Không tìm thấy doanh nghiệp nào</p>
                    </div>
                  </td>
                </tr>
              ) : tenants.map((t) => {
                const days = differenceInDays(new Date(t.serviceEndAt), new Date());
                const isExpiringSoon = days <= 7 && days >= 0 && t.status === 'ACTIVE';
                const status = STATUS_CONFIG[t.status];
                const plan = PLAN_CONFIG[t.plan];

                return (
                  <tr key={t.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-white/10 to-white/5 border border-white/10 flex items-center justify-center text-sm font-bold group-hover:border-primary/50 transition-colors">
                          {t.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-white text-sm truncate">{t.name}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Globe className="w-3 h-3" /> {t.slug}.fnb.com
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={cn("inline-flex items-center px-2.5 py-1 rounded-lg border border-white/5 text-[11px] font-bold", plan.bg, plan.color)}>
                        {plan.label}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={status.variant} className="gap-1.5 font-bold uppercase text-[9px] px-2 py-0.5">
                        <status.icon className="w-3 h-3" />
                        {status.label}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-400">
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 opacity-50" />
                        {t._count.users} nhân viên
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-xs font-bold text-white">{format(new Date(t.serviceEndAt), 'dd/MM/yyyy')}</p>
                        <p className={cn(
                          "text-[10px] mt-0.5 font-medium uppercase tracking-tighter",
                          isExpiringSoon ? "text-amber-500" : days < 0 ? "text-rose-500" : "text-emerald-500"
                        )}>
                          {days < 0 ? 'Đã hết hạn' : isExpiringSoon ? `Còn ${days} ngày` : `${days} ngày hoạt động`}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-indigo-400 hover:bg-indigo-500/10"
                          onClick={() => setUsersModal(t)}
                          title="Xem tài khoản"
                        >
                          <Shield className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-primary hover:bg-primary/10"
                          onClick={() => window.open(`http://${t.slug}.localhost:3000`, '_blank')}
                          title="Truy cập doanh nghiệp"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-emerald-500 hover:bg-emerald-500/10"
                          onClick={() => setRenewModal(t)}
                          title="Gia hạn dịch vụ"
                        >
                          <Clock className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-amber-500 hover:bg-amber-500/10"
                          onClick={() => statusMutation.mutate({ id: t.id, status: t.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED' })}
                          title={t.status === 'SUSPENDED' ? "Mở khóa" : "Khóa"}
                        >
                          {t.status === 'SUSPENDED' ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      )}

      {activeTab === 'leads' && (
        <div className="animate-fade-in">
          <LeadsTab
            onCreateTenantClick={(lead) => {
              setOnboardLead(lead);
              setShowCreate(true);
            }}
          />
        </div>
      )}
      {activeTab === 'analytics' && <div className="animate-fade-in"><PlatformAnalyticsTab /></div>}
      {activeTab === 'billing' && <div className="animate-fade-in"><BillingTab /></div>}
      {activeTab === 'config' && <div className="animate-fade-in"><ConfigTab /></div>}
      {activeTab === 'broadcast' && <div className="animate-fade-in"><BroadcastTab /></div>}

      {/* Modal overlays will go here... */}
      {showCreate && (
        <CreateTenantModal
          prefillData={onboardLead}
          onClose={() => {
            setShowCreate(false);
            setOnboardLead(null);
          }}
          onSuccess={() => {
            setShowCreate(false);
            setOnboardLead(null);
            qc.invalidateQueries({ queryKey: ['tenants'] });
            qc.invalidateQueries({ queryKey: ['system-leads'] });
          }}
        />
      )}
      {renewModal && <RenewTenantModal tenant={renewModal} onClose={() => setRenewModal(null)} onSuccess={() => { setRenewModal(null); qc.invalidateQueries({ queryKey: ['tenants'] }); }} />}
      {usersModal && <TenantUsersModal tenant={usersModal} onClose={() => setUsersModal(null)} />}
    </div>
  );
}

function CreateTenantModal({ onClose, onSuccess, prefillData }: { onClose: () => void; onSuccess: () => void; prefillData?: any }) {
  const [form, setForm] = useState({
    businessName: prefillData?.businessName || '',
    brandName: prefillData?.businessName ? prefillData.businessName.split(' ')[0] : '',
    adminEmail: prefillData?.email || '',
    adminPhone: prefillData?.phone || '',
    adminName: prefillData?.fullName || '',
    tempPassword: '',
    plan: 'BASIC',
    months: 1
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post('/tenants', data);
      if (prefillData?.id) {
        try {
          await api.patch(`/system/leads/${prefillData.id}/status`, { status: 'CONTACTED' });
        } catch (e) {
          console.error('Failed to update lead status:', e);
        }
      }
      return res.data;
    },
    onSuccess: () => {
      toast.success('Tạo doanh nghiệp thành công');
      onSuccess();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra');
    }
  });

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <Card className="w-full max-w-lg border-white/10 shadow-2xl animate-fade-in">
        <CardHeader className="pb-4">
          <CardTitle>Tạo doanh nghiệp mới</CardTitle>
          <CardDescription>Cung cấp thông tin để khởi tạo một Tenant mới trên hệ thống.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Tên kinh doanh</label>
              <Input value={form.businessName} onChange={set('businessName')} placeholder="VD: Highland Coffee" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Tên thương hiệu</label>
              <Input value={form.brandName} onChange={set('brandName')} placeholder="VD: Highland" />
            </div>
          </div>
          
          <div className="h-px bg-white/5 my-2" />
          
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Họ tên quản trị viên</label>
              <Input value={form.adminName} onChange={set('adminName')} placeholder="Nguyễn Văn A" icon={<Users className="w-4 h-4" />} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Email quản trị</label>
                <Input value={form.adminEmail} onChange={set('adminEmail')} placeholder="admin@gmail.com" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Mật khẩu tạm thời</label>
                <Input value={form.tempPassword} onChange={set('tempPassword')} type="password" placeholder="••••••••" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Gói dịch vụ</label>
              <select value={form.plan} onChange={set('plan')} className="w-full px-4 h-11 bg-white/5 border border-white/10 rounded-xl text-sm outline-none">
                <option value="BASIC" className="bg-slate-900">BASIC</option>
                <option value="PRO" className="bg-slate-900">PRO</option>
                <option value="ENTERPRISE" className="bg-slate-900">ENTERPRISE</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Thời hạn ban đầu</label>
              <select value={form.months} onChange={set('months')} className="w-full px-4 h-11 bg-white/5 border border-white/10 rounded-xl text-sm outline-none">
                <option value="1" className="bg-slate-900">1 tháng</option>
                <option value="3" className="bg-slate-900">3 tháng</option>
                <option value="6" className="bg-slate-900">6 tháng</option>
                <option value="12" className="bg-slate-900">12 tháng</option>
              </select>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex gap-3">
          <Button variant="ghost" onClick={onClose} className="flex-1">Hủy bỏ</Button>
          <Button 
            onClick={() => mutation.mutate(form)} 
            className="flex-1 shadow-lg shadow-primary/20"
            isLoading={mutation.isPending}
          >
            Khởi tạo ngay
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

function RenewTenantModal({ tenant, onClose, onSuccess }: { tenant: Tenant; onClose: () => void; onSuccess: () => void }) {
  const [months, setMonths] = useState(1);
  const [amount, setAmount] = useState(0);

  const mutation = useMutation({
    mutationFn: (data: any) => api.post(`/tenants/${tenant.id}/renew`, data),
    onSuccess: () => {
      toast.success('Gia hạn doanh nghiệp thành công');
      onSuccess();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra');
    }
  });

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <Card className="w-full max-w-md border-white/10 shadow-2xl animate-fade-in">
        <CardHeader className="pb-4">
          <CardTitle>Gia hạn dịch vụ</CardTitle>
          <CardDescription>Gia hạn thời gian sử dụng cho doanh nghiệp <strong className="text-white">{tenant.name}</strong></CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Số tháng gia hạn</label>
            <select 
              value={months} 
              onChange={(e) => setMonths(Number(e.target.value))} 
              className="w-full px-4 h-11 bg-white/5 border border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            >
              <option value="1" className="bg-slate-900">1 tháng</option>
              <option value="3" className="bg-slate-900">3 tháng</option>
              <option value="6" className="bg-slate-900">6 tháng</option>
              <option value="12" className="bg-slate-900">12 tháng</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Số tiền thanh toán (VNĐ)</label>
            <Input 
              type="number" 
              value={amount || ''} 
              onChange={(e) => setAmount(Number(e.target.value))} 
              placeholder="VD: 500000" 
            />
          </div>
        </CardContent>
        <CardFooter className="flex gap-3">
          <Button variant="ghost" onClick={onClose} className="flex-1">Hủy bỏ</Button>
          <Button 
            onClick={() => mutation.mutate({ months, amount })} 
            className="flex-1 shadow-lg shadow-primary/20"
            isLoading={mutation.isPending}
          >
            Xác nhận gia hạn
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

function TenantUsersModal({ tenant, onClose }: { tenant: Tenant; onClose: () => void }) {
  const qc = useQueryClient();
  const [showPwd, setShowPwd] = useState<Record<string, boolean>>({});

  const { data: users, isLoading } = useQuery({
    queryKey: ['tenant-users', tenant.id],
    queryFn: () => api.get(`/system/tenants/${tenant.id}/users`).then(r => r.data),
  });

  const resetPwd = useMutation({
    mutationFn: (userId: string) => api.post(`/system/users/${userId}/reset-password`),
    onSuccess: (data: any) => {
      toast.success('Đã đặt lại mật khẩu thành công');
      qc.invalidateQueries({ queryKey: ['tenant-users', tenant.id] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra')
  });

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <Card className="w-full max-w-3xl border-white/10 shadow-2xl animate-fade-in flex flex-col max-h-[90vh]">
        <CardHeader className="pb-4 shrink-0">
          <CardTitle>Tài khoản hệ thống</CardTitle>
          <CardDescription>Danh sách nhân viên và quản lý của doanh nghiệp <strong className="text-white">{tenant.name}</strong></CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 overflow-auto min-h-[300px]">
          {isLoading ? (
            <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5 text-muted-foreground text-[10px] font-bold uppercase tracking-widest text-left">
                  <th className="py-3">Tên & Vai trò</th>
                  <th className="py-3">Liên hệ</th>
                  <th className="py-3">Mật khẩu</th>
                  <th className="py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users?.map((u: any) => (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="py-3">
                      <p className="font-bold text-white text-sm">{u.fullName}</p>
                      <Badge variant="outline" className="text-[9px] px-1 py-0 border-white/10">{u.role}</Badge>
                    </td>
                    <td className="py-3 text-xs text-muted-foreground">
                      <p>{u.email || 'N/A'}</p>
                      <p>{u.phone || 'N/A'}</p>
                    </td>
                    <td className="py-3 text-xs font-mono">
                      <div className="flex items-center gap-2">
                        {showPwd[u.id] ? (
                          <span className="text-emerald-400 font-bold">{u.passwordText || 'N/A'}</span>
                        ) : (
                          <span className="text-muted-foreground tracking-widest">••••••••</span>
                        )}
                        {u.passwordText && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-muted-foreground hover:text-white"
                            onClick={() => setShowPwd(p => ({ ...p, [u.id]: !p[u.id] }))}
                          >
                            {showPwd[u.id] ? <Shield className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          </Button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="h-8 text-rose-400 hover:bg-rose-500/10 text-xs"
                        onClick={() => {
                          if (confirm(`Đặt lại mật khẩu cho ${u.fullName}?`)) {
                            resetPwd.mutate(u.id);
                          }
                        }}
                        isLoading={resetPwd.isPending}
                      >
                        <RefreshCcw className="w-3 h-3 mr-1" /> Reset Pwd
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
        <CardFooter className="border-t border-white/5 p-6 flex justify-end shrink-0">
          <Button variant="ghost" onClick={onClose}>Đóng</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
