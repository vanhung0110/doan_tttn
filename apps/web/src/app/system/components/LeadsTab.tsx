'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  Users, Mail, Phone, Briefcase, MessageSquare, Clock, CheckCircle,
  XCircle, Loader2, ArrowRight, Check, Play, Edit3, HeartHandshake
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Lead {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  businessName: string;
  industry: string;
  notes?: string;
  status: 'NEW' | 'CONTACTED' | 'NEGOTIATING' | 'PAYMENT' | 'REJECTED';
  createdAt: string;
}

const LEAD_STATUS_CONFIG: Record<string, { label: string; variant: any; color: string; bg: string }> = {
  NEW: { label: 'Đăng ký mới', variant: 'secondary', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  CONTACTED: { label: 'Đã liên hệ', variant: 'outline', color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
  NEGOTIATING: { label: 'Đang thương thảo', variant: 'warning', color: 'text-amber-400', bg: 'bg-amber-500/10' },
  PAYMENT: { label: 'Chờ thanh toán', variant: 'primary', color: 'text-violet-400', bg: 'bg-violet-500/10' },
  REJECTED: { label: 'Từ chối', variant: 'destructive', color: 'text-rose-400', bg: 'bg-rose-500/10' },
};

export function LeadsTab({ onCreateTenantClick }: { onCreateTenantClick: (lead: Lead) => void }) {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const limit = 15;

  const { data, isLoading } = useQuery<{ items: Lead[]; total: number }>({
    queryKey: ['system-leads', statusFilter, page],
    queryFn: () =>
      api
        .get('/system/leads', { params: { status: statusFilter || undefined, page, limit } })
        .then(r => r.data),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/system/leads/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['system-leads'] });
      toast.success('Cập nhật trạng thái lead thành công');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể cập nhật trạng thái');
    },
  });

  const leads = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);

  return (
    <Card className="border-white/5 bg-card/40 backdrop-blur-sm overflow-hidden animate-fade-in">
      <CardHeader className="border-b border-white/5 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Users className="w-5 h-5 text-violet-400" />
              Khách hàng tiềm năng (Leads)
            </CardTitle>
            <CardDescription>
              Quản lý danh sách đối tác đăng ký dùng thử dịch vụ từ Landing Page / About.
            </CardDescription>
          </div>
          <div>
            <select
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-auto px-4 h-10 bg-white/5 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all outline-none"
            >
              <option value="" className="bg-slate-900">Tất cả trạng thái</option>
              <option value="NEW" className="bg-slate-900">Đăng ký mới</option>
              <option value="CONTACTED" className="bg-slate-900">Đã liên hệ</option>
              <option value="NEGOTIATING" className="bg-slate-900">Đang thương thảo</option>
              <option value="PAYMENT" className="bg-slate-900">Chờ thanh toán</option>
              <option value="REJECTED" className="bg-slate-900">Từ chối</option>
            </select>
          </div>
        </div>
      </CardHeader>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5 text-muted-foreground text-[10px] font-bold uppercase tracking-widest text-left">
              <th className="px-6 py-4">Khách hàng / Doanh nghiệp</th>
              <th className="px-6 py-4">Liên hệ</th>
              <th className="px-6 py-4">Ngành nghề</th>
              <th className="px-6 py-4">Trạng thái</th>
              <th className="px-6 py-4">Ghi chú</th>
              <th className="px-6 py-4">Ngày đăng ký</th>
              <th className="px-6 py-4 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-6 py-20 text-center">
                  <div className="flex flex-col items-center opacity-30">
                    <Loader2 className="w-8 h-8 animate-spin mb-4" />
                    <p className="text-sm font-medium">Đang tải danh sách leads...</p>
                  </div>
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-20 text-center">
                  <div className="flex flex-col items-center opacity-20">
                    <Users className="w-12 h-12 mb-4" />
                    <p className="text-sm italic">Không có khách hàng tiềm năng nào</p>
                  </div>
                </td>
              </tr>
            ) : (
              leads.map(lead => {
                const cfg = LEAD_STATUS_CONFIG[lead.status] || LEAD_STATUS_CONFIG.NEW;
                return (
                  <tr key={lead.id} className="hover:bg-white/[0.01] transition-colors group">
                    <td className="px-6 py-4">
                      <p className="font-bold text-white text-sm">{lead.fullName}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Briefcase className="w-3 h-3 text-violet-400/70" />
                        {lead.businessName}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs space-y-0.5">
                      <p className="flex items-center gap-1.5 text-white/70">
                        <Mail className="w-3 h-3 opacity-60" /> {lead.email}
                      </p>
                      <p className="flex items-center gap-1.5 text-white/70">
                        <Phone className="w-3 h-3 opacity-60" /> {lead.phone}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-sm text-white/70">{lead.industry}</td>
                    <td className="px-6 py-4">
                      <div className={`inline-flex items-center px-2.5 py-1 rounded-lg border border-white/5 text-[10px] font-bold uppercase ${cfg.bg} ${cfg.color}`}>
                        {cfg.label}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-white/50 max-w-[200px] truncate" title={lead.notes}>
                      {lead.notes ? (
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3 h-3 opacity-50 shrink-0" />
                          {lead.notes}
                        </span>
                      ) : (
                        <span className="italic opacity-30">Không có</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-white/60 font-medium">
                      <p className="flex items-center gap-1">
                        <Clock className="w-3 h-3 opacity-50" />
                        {format(new Date(lead.createdAt), 'dd/MM/yyyy HH:mm')}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Status update selector */}
                        <select
                          value={lead.status}
                          onChange={e =>
                            updateStatusMutation.mutate({ id: lead.id, status: e.target.value })
                          }
                          className="h-8 px-2 bg-white/5 border border-white/10 rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary/50 text-white/80"
                        >
                          <option value="NEW" className="bg-slate-900">Mới</option>
                          <option value="CONTACTED" className="bg-slate-900">Liên hệ</option>
                          <option value="NEGOTIATING" className="bg-slate-900">Thảo luận</option>
                          <option value="PAYMENT" className="bg-slate-900">Chờ tiền</option>
                          <option value="REJECTED" className="bg-slate-900">Từ chối</option>
                        </select>

                        {/* Approve & Onboard Button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-3 text-emerald-400 hover:bg-emerald-500/10 flex items-center gap-1 text-xs"
                          onClick={() => onCreateTenantClick(lead)}
                          title="Duyệt & Tạo doanh nghiệp"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Duyệt kích hoạt
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-white/5 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Hiển thị {leads.length} trên tổng số {total} leads
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="border-white/5 bg-white/5"
            >
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page === totalPages}
              onClick={() => setPage(p => p + 1)}
              className="border-white/5 bg-white/5"
            >
              Sau
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
