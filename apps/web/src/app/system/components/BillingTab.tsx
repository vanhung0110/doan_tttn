'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { format } from 'date-fns';
import { CheckCircle, XCircle, Clock, Loader2, DollarSign, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export function BillingTab() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await api.get('/export/payment-history', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `lich-su-thanh-toan.xlsx`;
      a.click();
      toast.success('Xuất file thành công');
    } catch (err) {
      toast.error('Lỗi khi xuất file Excel');
    } finally {
      setIsExporting(false);
    }
  };

  const { data, isLoading } = useQuery({
    queryKey: ['system-payments', page],
    queryFn: () => api.get('/system/payments/pending', { params: { page } }).then(r => r.data),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/system/payments/${id}/approve`),
    onSuccess: () => {
      toast.success('Đã duyệt yêu cầu gia hạn');
      qc.invalidateQueries({ queryKey: ['system-payments'] });
      qc.invalidateQueries({ queryKey: ['tenants'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra')
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/system/payments/${id}/reject`),
    onSuccess: () => {
      toast.success('Đã từ chối yêu cầu gia hạn');
      qc.invalidateQueries({ queryKey: ['system-payments'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra')
  });

  const payments = data?.items || [];

  return (
    <Card className="border-white/5 bg-card/40 backdrop-blur-sm overflow-hidden">
      <CardHeader className="border-b border-white/5 p-6 flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="text-xl flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-amber-500" /> 
            Xét duyệt thanh toán
          </CardTitle>
          <CardDescription>Danh sách các yêu cầu gia hạn đang chờ xác nhận chuyển khoản.</CardDescription>
        </div>
        <Button onClick={handleExport} isLoading={isExporting} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
          <Download className="w-4 h-4" /> Xuất Excel lịch sử
        </Button>
      </CardHeader>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5 text-muted-foreground text-[10px] font-bold uppercase tracking-widest bg-black/20">
              <th className="px-6 py-4 text-left">Doanh nghiệp</th>
              <th className="px-6 py-4 text-left">Gói / Thời gian</th>
              <th className="px-6 py-4 text-left">Số tiền</th>
              <th className="px-6 py-4 text-left">Ngày yêu cầu</th>
              <th className="px-6 py-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-6 py-20 text-center text-muted-foreground">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" /> Đang tải...
                </td>
              </tr>
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-20 text-center text-muted-foreground italic">
                  Không có yêu cầu thanh toán nào đang chờ duyệt.
                </td>
              </tr>
            ) : payments.map((p: any) => (
              <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-6 py-4">
                  <p className="font-bold text-white text-sm">{p.tenant.name}</p>
                  <p className="text-xs text-muted-foreground">{p.tenant.slug}.fnb.com</p>
                </td>
                <td className="px-6 py-4">
                  <Badge variant="outline" className="font-bold border-white/10 text-xs">
                    {p.plan} - {p.period} tháng
                  </Badge>
                </td>
                <td className="px-6 py-4 font-mono font-bold text-emerald-400">
                  {p.amount.toLocaleString()} đ
                </td>
                <td className="px-6 py-4 text-xs text-muted-foreground">
                  {format(new Date(p.createdAt), 'dd/MM/yyyy HH:mm')}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="h-8 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10"
                      onClick={() => approveMutation.mutate(p.id)}
                      isLoading={approveMutation.isPending}
                    >
                      <CheckCircle className="w-4 h-4 mr-1.5" /> Đã nhận tiền
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="h-8 text-rose-500 hover:bg-rose-500/10"
                      onClick={() => rejectMutation.mutate(p.id)}
                      isLoading={rejectMutation.isPending}
                    >
                      <XCircle className="w-4 h-4 mr-1.5" /> Từ chối
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
