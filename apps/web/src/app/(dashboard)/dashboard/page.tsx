'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { formatCurrency, orderStatusLabel, cn } from '@/lib/utils';
import {
  TrendingUp, ShoppingCart, Table2, Package,
  ArrowUpRight, ArrowDownRight, Clock, ChevronRight,
  Zap, Calendar, Activity, Loader2
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function DashboardPage() {
  const router = useRouter();
  const { data: analytics, isLoading: isStatsLoading } = useQuery({
    queryKey: ['analytics', 'today'],
    queryFn: () => api.get('/analytics/today').then(r => r.data),
    refetchInterval: 30000,
  });

  const { data: recentOrders, isLoading: isOrdersLoading } = useQuery({
    queryKey: ['orders', 'recent'],
    queryFn: () => api.get('/orders?limit=5&page=1').then(r => r.data),
    refetchInterval: 15000,
  });

  const stats = analytics || {
    revenueToday: 0, ordersToday: 0, tablesActive: 0, inventoryAlerts: 0,
    revenueChange: 0, ordersChange: 0, hourlyRevenue: [],
  };

  const statCards = [
    {
      label: 'Doanh thu hôm nay',
      value: formatCurrency(stats.revenueToday),
      change: stats.revenueChange,
      icon: TrendingUp,
      color: 'text-violet-400',
      bg: 'bg-violet-500/10',
    },
    {
      label: 'Đơn hàng mới',
      value: stats.ordersToday,
      change: stats.ordersChange,
      icon: ShoppingCart,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
    },
    {
      label: 'Bàn đang mở',
      value: stats.tablesActive,
      icon: Zap,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
    },
    {
      label: 'Cảnh báo kho',
      value: stats.inventoryAlerts,
      icon: Package,
      color: 'text-rose-400',
      bg: 'bg-rose-500/10',
    },
  ];

  if (isStatsLoading) {
    return (
      <div className="space-y-8 pb-10 animate-pulse">
        {/* Welcome Header Skeleton */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-8 w-48 bg-white/5 rounded-xl" />
            <div className="h-4 w-64 bg-white/5 rounded-xl" />
          </div>
          <div className="h-10 w-40 bg-white/5 rounded-xl animate-pulse" />
        </div>

        {/* Stat Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="border-white/5 bg-card/40">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 bg-white/5 rounded-xl" />
                  <div className="w-12 h-6 bg-white/5 rounded-lg" />
                </div>
                <div className="h-8 w-28 bg-white/5 rounded-xl" />
                <div className="h-3 w-20 bg-white/5 rounded-lg" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Section Skeleton */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          <Card className="xl:col-span-2 border-white/5 bg-card/40">
            <CardHeader className="space-y-2">
              <div className="h-6 w-32 bg-white/5 rounded-lg" />
              <div className="h-3 w-56 bg-white/5 rounded-lg" />
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full bg-white/3 rounded-2xl" />
            </CardContent>
          </Card>
          <Card className="border-white/5 bg-card/40">
            <CardHeader className="space-y-2">
              <div className="h-6 w-24 bg-white/5 rounded-lg" />
            </CardHeader>
            <CardContent className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white/5 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 bg-white/5 rounded-lg" />
                    <div className="h-3 w-20 bg-white/5 rounded-lg" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Xin chào! 👋</h1>
          <p className="text-muted-foreground mt-1">Chúc bạn một ngày kinh doanh hồng phát.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="px-3 py-1.5 gap-2 font-medium">
            <Calendar className="w-3.5 h-3.5" />
            {new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </Badge>
          <div className="h-8 w-px bg-white/10 mx-1" />
          <Button 
            variant="outline" 
            size="sm" 
            className="gap-2"
            onClick={() => router.push('/analytics')}
          >
            <Activity className="w-4 h-4" /> Báo cáo chi tiết
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="group border-white/5 hover:border-white/10 transition-all hover:translate-y-[-2px]">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={cn("p-2.5 rounded-xl transition-colors", stat.bg)}>
                    <Icon className={cn("w-5 h-5", stat.color)} />
                  </div>
                  {stat.change !== undefined && (
                    <div className={cn(
                      "text-[11px] font-bold px-2 py-1 rounded-lg flex items-center gap-1",
                      stat.change >= 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                    )}>
                      {stat.change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {Math.abs(stat.change)}%
                    </div>
                  )}
                </div>
                <h3 className="text-2xl font-bold text-white tracking-tight">{stat.value}</h3>
                <p className="text-sm text-muted-foreground font-medium mt-1 uppercase tracking-wider text-[10px]">{stat.label}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
        {/* Main Chart */}
        <Card className="xl:col-span-2 border-white/5 bg-card/40 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-8">
            <div>
              <CardTitle className="text-lg">Hiệu suất doanh thu</CardTitle>
              <p className="text-xs text-muted-foreground mt-1">Dữ liệu doanh thu theo giờ trong ngày hôm nay</p>
            </div>
            <select className="bg-white/5 border border-white/10 rounded-lg text-xs px-2 py-1 outline-none">
              <option>Hôm nay</option>
              <option>Hôm qua</option>
            </select>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.hourlyRevenue || []} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis 
                    dataKey="hour" 
                    stroke="rgba(255,255,255,0.3)" 
                    tick={{ fontSize: 10, fontWeight: 500 }} 
                    axisLine={false} 
                    tickLine={false}
                    tickFormatter={(h) => `${h}h`}
                  />
                  <YAxis 
                    stroke="rgba(255,255,255,0.3)" 
                    tick={{ fontSize: 10, fontWeight: 500 }}
                    axisLine={false} 
                    tickLine={false}
                    tickFormatter={(v) => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}K` : v}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.03)', radius: 8 }}
                    contentStyle={{ 
                      background: 'rgba(15,15,35,0.95)', 
                      border: '1px solid rgba(255,255,255,0.1)', 
                      borderRadius: 16,
                      boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
                      backdropFilter: 'blur(10px)'
                    }}
                    itemStyle={{ color: '#fff', fontSize: 12, fontWeight: 600 }}
                    labelStyle={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, marginBottom: 4 }}
                    formatter={(v: any) => [formatCurrency(v), 'Doanh thu']}
                  />
                  <Bar dataKey="revenue" radius={[6, 6, 0, 0]} barSize={24}>
                    {(stats.hourlyRevenue || []).map((entry: any, index: number) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={index === (stats.hourlyRevenue?.length || 0) - 1 ? 'hsl(var(--primary))' : 'rgba(124, 58, 237, 0.4)'} 
                        className="transition-all duration-300"
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="border-white/5 bg-card/40 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Đơn mới nhất</CardTitle>
            <Button variant="ghost" size="sm" className="text-xs group">
              Xem tất cả <ChevronRight className="w-3 h-3 ml-1 transition-transform group-hover:translate-x-1" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isOrdersLoading ? (
                <div className="flex flex-col items-center py-10 opacity-30">
                  <Loader2 className="w-5 h-5 animate-spin mb-2" />
                  <p className="text-xs">Đang tải đơn hàng...</p>
                </div>
              ) : recentOrders?.orders?.length > 0 ? (
                recentOrders.orders.slice(0, 6).map((order: any, i: number) => (
                  <div key={order.id} className="flex items-center gap-4 group cursor-pointer">
                    <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center flex-shrink-0 group-hover:border-primary/30 transition-colors">
                      <ShoppingCart className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-white truncate">{order.table?.name || 'Mang về'}</p>
                        <p className="text-xs font-bold text-white">{formatCurrency(order.totalAmount)}</p>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-[9px] h-4 font-bold border-white/5 bg-white/5 py-0 px-1.5">
                          #{order.id.slice(-4)}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          {new Date(order.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-4 border border-dashed border-white/10">
                    <ShoppingCart className="w-6 h-6 text-muted-foreground opacity-20" />
                  </div>
                  <p className="text-sm text-muted-foreground italic">Chưa có đơn hàng nào</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
