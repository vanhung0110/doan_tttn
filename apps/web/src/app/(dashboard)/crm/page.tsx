'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatCurrency, cn } from '@/lib/utils';
import { 
  Search, Users, Phone, Star, TrendingUp, 
  Calendar, ShoppingBag, Award, Loader2, 
  ChevronRight, History, Crown, Info
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

function getCustomerTier(totalSpent: number) {
  if (totalSpent >= 5000000) return { label: 'VIP', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', icon: Crown };
  if (totalSpent >= 1000000) return { label: 'Thân thiết', color: 'text-violet-400', bg: 'bg-violet-500/10 border-violet-500/20', icon: Star };
  return { label: 'Thường xuyên', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20', icon: Users };
}

export default function CrmPage() {
  const [search, setSearch] = useState('');
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Top customers
  const { data: topCustomers = [], isLoading: topLoading } = useQuery({
    queryKey: ['crm', 'top'],
    queryFn: () => api.get('/crm/customers/top?limit=20').then(r => r.data),
  });

  // Search results
  const { data: searchResults = [], isLoading: searchLoading } = useQuery({
    queryKey: ['crm', 'search', debouncedSearch],
    queryFn: () => api.get(`/crm/customers?q=${debouncedSearch}`).then(r => r.data),
    enabled: debouncedSearch.length >= 2,
  });

  // Customer detail
  const { data: customerDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['crm', 'detail', selectedPhone],
    queryFn: () => api.get(`/crm/customers/${selectedPhone}`).then(r => r.data),
    enabled: !!selectedPhone,
  });

  const handleSearch = (val: string) => {
    setSearch(val);
    clearTimeout((window as any).__crmSearchTimer);
    (window as any).__crmSearchTimer = setTimeout(() => setDebouncedSearch(val), 400);
  };

  const displayList = debouncedSearch.length >= 2 ? searchResults : topCustomers;
  const isListLoading = debouncedSearch.length >= 2 ? searchLoading : topLoading;

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black italic text-white tracking-tight uppercase">
            CRM — Khách hàng
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Tra cứu lịch sử & hành vi khách hàng theo số điện thoại
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left: Customer List */}
        <div className="xl:col-span-1 space-y-4">
          <div className="relative">
            <Input
              value={search}
              onChange={e => handleSearch(e.target.value)}
              placeholder="Tìm theo tên hoặc SĐT..."
              className="bg-white/5 border-white/10 h-12"
              icon={<Search className="w-4 h-4" />}
            />
          </div>

          <div className="space-y-2">
            {isListLoading ? (
              <div className="py-12 text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary opacity-50" />
              </div>
            ) : displayList.length === 0 ? (
              <div className="py-12 text-center opacity-30">
                <Users className="w-12 h-12 mx-auto mb-3" />
                <p className="text-sm italic">Chưa có khách hàng nào</p>
              </div>
            ) : displayList.map((c: any) => {
              const tier = getCustomerTier(c.totalSpent || 0);
              const TierIcon = tier.icon;
              return (
                <button
                  key={c.phone}
                  onClick={() => setSelectedPhone(c.phone)}
                  className={cn(
                    "w-full text-left p-4 rounded-2xl border transition-all",
                    selectedPhone === c.phone
                      ? "bg-primary/10 border-primary/30"
                      : "bg-white/3 border-white/5 hover:bg-white/5 hover:border-white/10"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-indigo-500/20 border border-primary/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-black text-primary">
                        {(c.name || c.customerName || '?').charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white truncate">{c.name || c.customerName}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Phone className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[10px] text-muted-foreground font-mono">{c.phone || c.customerPhone}</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-black text-primary">{formatCurrency(c.totalSpent || 0)}</p>
                      <p className="text-[10px] text-muted-foreground">{c.visitCount} lần</p>
                    </div>
                  </div>
                  <div className={cn("mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-widest", tier.bg, tier.color)}>
                    <TierIcon className="w-2.5 h-2.5" />
                    {tier.label}
                  </div>
                </button>
              );
            })}
          </div>

          {!debouncedSearch && (
            <p className="text-[10px] text-center text-muted-foreground font-medium uppercase tracking-widest">
              Top {topCustomers.length} khách chi tiêu nhiều nhất
            </p>
          )}
        </div>

        {/* Right: Customer Detail */}
        <div className="xl:col-span-2">
          {!selectedPhone ? (
            <div className="h-full flex flex-col items-center justify-center py-24 opacity-20">
              <Info className="w-16 h-16 mb-4" />
              <p className="text-lg italic font-bold uppercase tracking-widest">
                Chọn khách hàng để xem chi tiết
              </p>
            </div>
          ) : detailLoading ? (
            <div className="py-24 text-center">
              <Loader2 className="w-10 h-10 animate-spin mx-auto text-primary opacity-50" />
            </div>
          ) : customerDetail ? (
            <div className="space-y-6">
              {/* Customer overview */}
              <Card className="border-white/5 bg-card/40 overflow-hidden">
                <div className="h-1.5 bg-gradient-to-r from-primary to-indigo-500 w-full" />
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                    <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/30 to-indigo-500/30 border border-primary/30 flex items-center justify-center text-3xl font-black text-white flex-shrink-0">
                      {(customerDetail.customer?.name || customerDetail.phone || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <h2 className="text-2xl font-black text-white">
                        {customerDetail.customer?.name || 'Khách hàng'}
                      </h2>
                      <div className="flex items-center gap-2 mt-1">
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-mono text-muted-foreground">{customerDetail.phone}</span>
                      </div>
                      {(() => {
                        const tier = getCustomerTier(customerDetail.totalSpent);
                        const TierIcon = tier.icon;
                        return (
                          <div className={cn("mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black uppercase tracking-widest", tier.bg, tier.color)}>
                            <TierIcon className="w-3 h-3" />
                            {tier.label}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/5">
                    <div className="text-center">
                      <p className="text-2xl font-black text-primary">{formatCurrency(customerDetail.totalSpent)}</p>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1">Tổng chi tiêu</p>
                    </div>
                    <div className="text-center border-x border-white/5">
                      <p className="text-2xl font-black text-white">{customerDetail.visitCount}</p>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1">Lần ghé thăm</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-black text-white">
                        {customerDetail.lastVisit
                          ? new Date(customerDetail.lastVisit).toLocaleDateString('vi-VN')
                          : '—'}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1">Lần cuối</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Favorite items */}
              {customerDetail.favoriteItems?.length > 0 && (
                <Card className="border-white/5 bg-card/40">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-400" />
                      Món yêu thích
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex flex-wrap gap-2">
                      {customerDetail.favoriteItems.map((item: any, i: number) => (
                        <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                          <span className="text-xs font-bold text-white">{item.name}</span>
                          <Badge variant="outline" className="text-[9px] font-black border-primary/30 text-primary">
                            ×{item.count}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Order history */}
              <Card className="border-white/5 bg-card/40">
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                    <History className="w-4 h-4 text-primary" />
                    Lịch sử đơn hàng
                  </CardTitle>
                  <span className="text-[10px] text-muted-foreground font-bold uppercase">{customerDetail.orders?.length || 0} đơn</span>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2">
                    {customerDetail.orders?.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic text-center py-6">Chưa có lịch sử đơn hàng</p>
                    ) : customerDetail.orders?.map((o: any) => (
                      <div key={o.id} className="flex items-center justify-between p-3 rounded-xl bg-white/3 border border-white/5 hover:border-white/10 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                            <ShoppingBag className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white">{o.table}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <Calendar className="w-3 h-3 text-muted-foreground" />
                              <span className="text-[10px] text-muted-foreground">
                                {new Date(o.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black text-primary">{formatCurrency(o.total)}</p>
                          <p className="text-[10px] text-muted-foreground">{o.itemCount} món</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
