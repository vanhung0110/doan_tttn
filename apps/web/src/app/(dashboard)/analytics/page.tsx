'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { Loader2, Download, ChevronLeft, ChevronRight, TrendingUp, ShoppingBag, Users, DollarSign, TrendingDown, Coins, Percent, FileText } from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';
import dayjs from 'dayjs';

const COLORS = ['#7c3aed', '#a855f7', '#c084fc', '#ddd6fe', '#6d28d9', '#8b5cf6'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#1a1a2e] border border-white/10 rounded-xl p-3">
      <p className="text-white/60 text-xs mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} className="text-white text-sm font-semibold">
          <span style={{ color: p.color }}>{p.name}: </span>
          {typeof p.value === 'number' && p.value > 1000 ? formatCurrency(p.value) : p.value}
        </p>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState({ from: dayjs().subtract(30, 'day').format('YYYY-MM-DD'), to: dayjs().format('YYYY-MM-DD') });

  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ['analytics', 'overview', dateRange],
    queryFn: () => api.get('/analytics/overview', { params: dateRange }).then(r => r.data),
  });

  const { data: revenueChart } = useQuery({
    queryKey: ['analytics', 'revenue-daily', dateRange],
    queryFn: () => api.get('/analytics/revenue-daily', { params: dateRange }).then(r => r.data),
  });

  const { data: topItems } = useQuery({
    queryKey: ['analytics', 'top-items', dateRange],
    queryFn: () => api.get('/analytics/top-items', { params: dateRange }).then(r => r.data),
  });

  const { data: hourlyData } = useQuery({
    queryKey: ['analytics', 'hourly-traffic'],
    queryFn: () => api.get('/analytics/hourly-traffic').then(r => r.data),
  });

  // [M] Financial Analytics state & query
  const [finMonth, setFinMonth] = useState({ month: dayjs().month() + 1, year: dayjs().year() });
  const { data: financialOverview, isLoading: finLoading } = useQuery({
    queryKey: ['analytics', 'financial', finMonth],
    queryFn: () => api.get(`/analytics/financial?month=${finMonth.month}&year=${finMonth.year}`).then(r => r.data),
  });

  const exportRevenue = async () => {
    const res = await api.get('/export/revenue', { params: { startDate: dateRange.from, endDate: dateRange.to }, responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `doanhthu-${dateRange.from}-${dateRange.to}.xlsx`;
    a.click();
  };

  const stats = [
    { label: 'Doanh thu', value: formatCurrency(overview?.totalRevenue || 0), icon: <DollarSign className="w-5 h-5" />, color: 'text-violet-400', change: overview?.revenueChange },
    { label: 'Đơn hàng', value: overview?.totalOrders || 0, icon: <ShoppingBag className="w-5 h-5" />, color: 'text-blue-400', change: overview?.ordersChange },
    { label: 'Trung bình đơn', value: formatCurrency(overview?.avgOrderValue || 0), icon: <TrendingUp className="w-5 h-5" />, color: 'text-green-400' },
    { label: 'Khách hàng', value: overview?.uniqueCustomers || 0, icon: <Users className="w-5 h-5" />, color: 'text-orange-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Báo cáo & Phân tích</h1>
          <p className="text-white/40 text-sm mt-1">Tổng quan kinh doanh</p>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" className="input-base text-sm py-1.5 w-auto" value={dateRange.from} onChange={e => setDateRange(p => ({ ...p, from: e.target.value }))} />
          <span className="text-white/40 text-sm">đến</span>
          <input type="date" className="input-base text-sm py-1.5 w-auto" value={dateRange.to} onChange={e => setDateRange(p => ({ ...p, to: e.target.value }))} />
          <button onClick={exportRevenue} className="btn-secondary py-1.5"><Download className="w-4 h-4" /> Excel</button>
        </div>
      </div>

      {/* Stats */}
      {overviewLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-violet-400" /></div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(s => (
            <div key={s.label} className="glass rounded-2xl p-5">
              <div className={cn('w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center mb-3', s.color)}>{s.icon}</div>
              <p className="text-white font-bold text-2xl">{s.value}</p>
              <p className="text-white/40 text-sm mt-0.5">{s.label}</p>
              {s.change !== undefined && (
                <p className={cn('text-xs mt-1 font-medium', s.change >= 0 ? 'text-green-400' : 'text-red-400')}>
                  {s.change >= 0 ? '↑' : '↓'} {Math.abs(s.change)}% so kỳ trước
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Revenue chart */}
      <div className="glass rounded-2xl p-5">
        <h3 className="text-white font-semibold mb-5">Doanh thu theo ngày</h3>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={revenueChart || []}>
            <defs>
              <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v / 1000)}k`} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="revenue" name="Doanh thu" stroke="#7c3aed" strokeWidth={2} fill="url(#revenueGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly traffic */}
        <div className="glass rounded-2xl p-5">
          <h3 className="text-white font-semibold mb-5">Lưu lượng theo giờ</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={hourlyData || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="hour" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={h => `${h}h`} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="orders" name="Đơn hàng" fill="#7c3aed" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top items */}
        <div className="glass rounded-2xl p-5">
          <h3 className="text-white font-semibold mb-5">Top món bán chạy</h3>
          {topItems && topItems.length > 0 ? (
            <div className="space-y-3">
              {(topItems.slice(0, 8)).map((item: any, i: number) => (
                <div key={item.menuItemId} className="flex items-center gap-3">
                  <span className="text-white/30 text-xs w-5 text-right">{i + 1}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-white text-sm font-medium truncate">{item?.name || 'Món không tên'}</p>
                      <p className="text-white/60 text-xs">{item?.totalQty || 0} món</p>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                      <div className="h-full rounded-full bg-violet-600" style={{ width: `${((item?.totalQty || 0) / (topItems[0]?.totalQty || 1)) * 100}%` }} />
                    </div>
                  </div>
                  <p className="text-violet-400 text-xs w-20 text-right">{formatCurrency(item?.totalRevenue || 0)}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 opacity-20">
              <ShoppingBag className="w-10 h-10 mb-2" />
              <p className="text-xs italic">Chưa có dữ liệu bán hàng</p>
            </div>
          )}
        </div>
      </div>

      {/* [M] Báo cáo Hiệu quả Tài chính & Lợi nhuận (Labor & Overhead Costs) */}
      <div className="glass rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4 border-b border-white/5 pb-4">
          <div>
            <h3 className="text-white font-bold text-lg flex items-center gap-2">
              <Coins className="w-5 h-5 text-emerald-400" /> Báo cáo Hiệu quả Tài chính
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Phân tích Doanh thu, Chi phí nhân lực (Lương) và Chi phí vận hành (Overhead)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setFinMonth(m => ({ ...m, month: m.month === 1 ? 12 : m.month - 1, year: m.month === 1 ? m.year - 1 : m.year }))} 
              className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors text-white"
            >
              ‹
            </button>
            <span className="font-bold text-white text-sm px-2">Tháng {finMonth.month}/{finMonth.year}</span>
            <button 
              onClick={() => setFinMonth(m => ({ ...m, month: m.month === 12 ? 1 : m.month + 1, year: m.month === 12 ? m.year + 1 : m.year }))} 
              className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors text-white"
            >
              ›
            </button>
          </div>
        </div>

        {finLoading ? (
          <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-violet-400" /></div>
        ) : !financialOverview ? (
          <p className="text-sm text-center text-muted-foreground italic py-6">Không thể tải dữ liệu tài chính</p>
        ) : (
          <div className="space-y-6">
            {/* Financial Overview Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">Tổng doanh thu</p>
                <p className="text-xl font-black text-white mt-1">{formatCurrency(financialOverview.totalRevenue)}</p>
                <p className="text-[10px] text-muted-foreground mt-2">Dựa trên đơn hoàn thành</p>
              </div>

              <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/10">
                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Lương nhân viên</p>
                <p className="text-xl font-black text-white mt-1">{formatCurrency(financialOverview.laborCost)}</p>
                <p className="text-[10px] text-muted-foreground mt-2">Tổng bảng lương đã tính ({financialOverview.payrollCount} NV)</p>
              </div>

              <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/10">
                <p className="text-[10px] font-bold uppercase tracking-widest text-rose-400">Chi phí vận hành</p>
                <p className="text-xl font-black text-white mt-1">{formatCurrency(financialOverview.overheadCost)}</p>
                <p className="text-[10px] text-muted-foreground mt-2">Chi phí phát sinh trong tháng</p>
              </div>

              <div className="p-4 rounded-xl bg-violet-500/5 border border-violet-500/10">
                <p className="text-[10px] font-bold uppercase tracking-widest text-violet-400">Lợi nhuận gộp</p>
                <p className="text-xl font-black text-white mt-1">{formatCurrency(financialOverview.grossProfit)}</p>
                <p className="text-[10px] text-muted-foreground mt-2 font-bold">Tỉ suất: {financialOverview.profitMargin.toFixed(1)}%</p>
              </div>
            </div>

            {/* Expenses breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              <div className="p-5 rounded-2xl bg-white/3 border border-white/5 space-y-4">
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">Cơ cấu chi phí vận hành</h4>
                {Object.keys(financialOverview.costByCategory || {}).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-6 text-center">Chưa có chi tiết chi phí phát sinh nào</p>
                ) : (
                  <div className="space-y-3">
                    {Object.entries(financialOverview.costByCategory).map(([cat, amt]: any) => {
                      const percent = financialOverview.overheadCost > 0 ? (amt / financialOverview.overheadCost) * 100 : 0;
                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-white/80 capitalize">
                              {cat === 'rent' ? 'Thuê mặt bằng' : cat === 'utilities' ? 'Điện/Nước' : cat === 'ingredients' ? 'Nguyên liệu' : cat === 'equipment' ? 'Thiết bị' : cat === 'marketing' ? 'Marketing' : 'Chung'}
                            </span>
                            <span className="font-bold text-white">{formatCurrency(amt)} ({percent.toFixed(1)}%)</span>
                          </div>
                          <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                            <div className="h-full bg-rose-500 rounded-full" style={{ width: `${percent}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-5 rounded-2xl bg-white/3 border border-white/5 flex flex-col justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Hiệu suất tài chính</h4>
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Tổng doanh thu</span>
                      <span className="font-bold text-white">{formatCurrency(financialOverview.totalRevenue)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Tổng chi phí (Nhân sự + Vận hành)</span>
                      <span className="font-bold text-rose-400">- {formatCurrency(financialOverview.totalCost)}</span>
                    </div>
                    <div className="border-t border-white/5 my-2"></div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Lợi nhuận ròng tạm tính</span>
                      <span className={cn('font-black text-sm', financialOverview.grossProfit >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
                        {financialOverview.grossProfit >= 0 ? '+' : ''}{formatCurrency(financialOverview.grossProfit)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 p-4 rounded-xl bg-violet-600/10 border border-violet-500/20 text-xs text-violet-300 leading-relaxed">
                  💡 <strong>Gợi ý vận hành:</strong> Tỷ lệ chi phí nhân sự đề xuất trong F&B nên duy trì ở mức 20% - 25% doanh thu. Tỉ suất lợi nhuận gộp hiện tại của bạn đạt <strong>{financialOverview.profitMargin.toFixed(1)}%</strong>.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
