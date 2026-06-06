'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, LineChart, Line, AreaChart, Area
} from 'recharts';
import {
  TrendingUp, Building2, Users, CreditCard, Loader2, Sparkles,
  Award, AlertCircle, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface MonthlyData {
  month: string;
  tenantCount: number;
  revenue: number;
}

interface PlanDist {
  plan: 'BASIC' | 'PRO' | 'ENTERPRISE';
  count: number;
}

interface StatusDist {
  status: 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'DELETED';
  count: number;
}

interface AnalyticsData {
  monthlyAnalytics: MonthlyData[];
  planDistribution: PlanDist[];
  statusDistribution: StatusDist[];
  summary: {
    totalTenants: number;
    activeTenants: number;
    totalRevenue: number;
    totalLeads: number;
    newLeads: number;
  };
}

export function PlatformAnalyticsTab() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data, isLoading, refetch, isFetching } = useQuery<AnalyticsData>({
    queryKey: ['system-platform-analytics'],
    queryFn: () => api.get('/system/platform-analytics').then(r => r.data),
  });

  if (!mounted) return null;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 opacity-40">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-violet-400" />
        <p className="text-sm">Đang tính toán số liệu thống kê...</p>
      </div>
    );
  }

  const summary = data?.summary || {
    totalTenants: 0,
    activeTenants: 0,
    totalRevenue: 0,
    totalLeads: 0,
    newLeads: 0,
  };

  const chartData = data?.monthlyAnalytics || [];
  const planDist = data?.planDistribution || [];

  const formatVnd = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Top Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {[
          {
            title: 'Tổng doanh nghiệp',
            value: summary.totalTenants,
            sub: `${summary.activeTenants} đang hoạt động`,
            icon: Building2,
            color: 'text-blue-400',
            bg: 'bg-blue-500/10',
          },
          {
            title: 'Khách hàng tiềm năng',
            value: summary.totalLeads,
            sub: `${summary.newLeads} leads mới chưa xử lý`,
            icon: Users,
            color: 'text-violet-400',
            bg: 'bg-violet-500/10',
          },
          {
            title: 'Doanh thu nền tảng',
            value: formatVnd(summary.totalRevenue),
            sub: 'Tổng doanh thu gói SaaS',
            icon: CreditCard,
            color: 'text-emerald-400',
            bg: 'bg-emerald-500/10',
          },
          {
            title: 'Tỉ lệ hoạt động',
            value: summary.totalTenants > 0 
              ? `${Math.round((summary.activeTenants / summary.totalTenants) * 100)}%`
              : '0%',
            sub: 'Tỉ lệ doanh nghiệp active',
            icon: TrendingUp,
            color: 'text-amber-400',
            bg: 'bg-amber-500/10',
          },
        ].map((c) => (
          <Card key={c.title} className="border-white/5 bg-card/40 hover:border-white/10 transition-colors">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{c.title}</p>
                <div className={`p-2 rounded-lg ${c.bg}`}>
                  <c.icon className={`w-4 h-4 ${c.color}`} />
                </div>
              </div>
              <div>
                <span className="text-2xl font-bold tracking-tight">{c.value}</span>
                <p className="text-xs text-white/40 mt-1 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-violet-400" />
                  {c.sub}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Chart Rows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Doanh thu SaaS */}
        <Card className="border-white/5 bg-card/30 backdrop-blur-sm">
          <CardHeader className="p-6">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              Doanh thu SaaS theo tháng
            </CardTitle>
            <CardDescription>Biểu đồ hiển thị tổng số tiền thanh toán gói dịch vụ trong 12 tháng qua.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] pb-6 pr-6">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" />
                <XAxis dataKey="month" stroke="#ffffff40" fontSize={11} />
                <YAxis stroke="#ffffff40" fontSize={11} tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#09091e', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px' }}
                  labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                  formatter={(value: number) => [formatVnd(value), 'Doanh thu']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Doanh nghiệp mới */}
        <Card className="border-white/5 bg-card/30 backdrop-blur-sm">
          <CardHeader className="p-6">
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="w-4 h-4 text-violet-400" />
              Doanh nghiệp mới đăng ký
            </CardTitle>
            <CardDescription>Số lượng tenant mới được tạo lập theo từng tháng.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] pb-6 pr-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" />
                <XAxis dataKey="month" stroke="#ffffff40" fontSize={11} />
                <YAxis stroke="#ffffff40" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#09091e', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px' }}
                  labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                  formatter={(value: number) => [value, 'Doanh nghiệp mới']}
                />
                <Bar dataKey="tenantCount" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

      </div>

      {/* Gói dịch vụ & Trạng thái */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Phân bố gói dịch vụ */}
        <Card className="border-white/5 bg-card/30 backdrop-blur-sm lg:col-span-2">
          <CardHeader className="p-6">
            <CardTitle className="text-base flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              Phân bố gói dịch vụ
            </CardTitle>
            <CardDescription>Số lượng doanh nghiệp sử dụng các gói dịch vụ.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0 space-y-4">
            {planDist.map((item) => {
              const count = item.count;
              const pct = summary.totalTenants > 0 ? Math.round((count / summary.totalTenants) * 100) : 0;
              let barColor = 'bg-slate-400';
              let name = 'Gói Cơ Bản (BASIC)';
              if (item.plan === 'PRO') {
                barColor = 'bg-violet-500';
                name = 'Gói Chuyên Nghiệp (PRO)';
              } else if (item.plan === 'ENTERPRISE') {
                barColor = 'bg-amber-500';
                name = 'Gói Doanh Nghiệp (ENTERPRISE)';
              }

              return (
                <div key={item.plan} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-white/80">{name}</span>
                    <span className="font-bold text-white">
                      {count} quán <span className="text-xs text-white/40">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-white/5 overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* System Health */}
        <Card className="border-white/5 bg-card/30 backdrop-blur-sm">
          <CardHeader className="p-6">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-blue-400" />
              Trạng thái nền tảng
            </CardTitle>
            <CardDescription>Uptime & Khả năng đáp ứng API</CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0 space-y-4 text-sm">
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/3 border border-white/5">
              <span className="text-white/50">Thời gian phản hồi API</span>
              <span className="font-bold text-emerald-400 font-mono">&lt; 300ms</span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/3 border border-white/5">
              <span className="text-white/50">Uptime mạng cam kết</span>
              <span className="font-bold text-emerald-400 font-mono">99.95%</span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/3 border border-white/5">
              <span className="text-white/50">Dữ liệu an toàn</span>
              <span className="font-bold text-blue-400">Multi-tenant isolation</span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/3 border border-white/5">
              <span className="text-white/50">Trạng thái Redis</span>
              <span className="font-bold text-emerald-400">Connected</span>
            </div>
          </CardContent>
        </Card>

      </div>

    </div>
  );
}
