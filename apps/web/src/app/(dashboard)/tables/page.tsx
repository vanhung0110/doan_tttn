'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { 
  Plus, QrCode, Trash2, Edit, Table2, 
  Search, Grid, List, MoreVertical, 
  Loader2, UserCheck, Clock, ExternalLink, ChevronRight,
  Download, Merge, GitMerge
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { cn } from '@/lib/utils';

interface Table {
  id: string;
  name: string;
  capacity: number;
  status: 'EMPTY' | 'SERVING' | 'BILLING' | 'CLEANING' | 'RESERVED';
  qrToken: string;
  location?: string;
}

const STATUS_CONFIG: Record<string, { label: string; variant: any; icon: any }> = {
  EMPTY: { label: 'Trống', variant: 'outline', icon: Grid },
  SERVING: { label: 'Đang phục vụ', variant: 'success', icon: UserCheck },
  BILLING: { label: 'Chờ thanh toán', variant: 'warning', icon: Clock },
  CLEANING: { label: 'Đang dọn', variant: 'secondary', icon: Loader2 },
  RESERVED: { label: 'Đặt trước', variant: 'default', icon: Clock },
};

export default function TablesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showQr, setShowQr] = useState<Table | null>(null);
  const [showMerge, setShowMerge] = useState(false);
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [mergeSourceId, setMergeSourceId] = useState('');
  const [form, setForm] = useState({ name: '', capacity: 4, location: 'Tầng 1' });

  const { data: tables = [], isLoading } = useQuery<Table[]>({
    queryKey: ['tables'],
    queryFn: () => api.get('/tables').then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/tables', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] });
      setShowAdd(false);
      setForm({ name: '', capacity: 4, location: 'Tầng 1' });
      toast.success('Thêm bàn mới thành công');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tables/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] });
      toast.success('Xóa bàn thành công');
    },
  });

  // [L] Batch QR export — opens print window with all QR codes
  const exportAllQR = () => {
    const origin = window.location.origin;
    const html = `
      <!DOCTYPE html>
      <html>
        <head><title>QR Bàn - In hàng loạt</title>
        <style>body{margin:0;padding:20px;background:#fff;font-family:Arial,sans-serif} .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:20px} .card{text-align:center;padding:16px;border:2px solid #e5e7eb;border-radius:12px;page-break-inside:avoid} h3{margin:8px 0 4px;font-size:16px} p{margin:0;font-size:11px;color:#6b7280} @media print{button{display:none}} </style></head>
        <body>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
            <h1 style="margin:0;font-size:20px">QR Đặt món - Tất cả bàn</h1>
            <button onclick="window.print()" style="padding:8px 16px;background:#6366f1;color:#fff;border:none;border-radius:8px;cursor:pointer">In ngay</button>
          </div>
          <div class="grid">
            ${tables.map(t => `
              <div class="card">
                <img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${origin}/order/${t.qrToken}" width="180" height="180" />
                <h3>${t.name}</h3>
                <p>${t.location || 'Khu vực chung'} • ${t.capacity} chỗ</p>
              </div>
            `).join('')}
          </div>
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    win?.document.write(html);
    win?.document.close();
  };

  // [A] Merge table
  const mergeMutation = useMutation({
    mutationFn: ({ sourceId, targetId }: { sourceId: string; targetId: string }) => 
      api.patch(`/tables/${sourceId}/merge`, { targetTableId: targetId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] });
      setShowMerge(false);
      toast.success('Đã gộp bàn thành công');
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Lỗi khi gộp bàn'),
  });

  const filteredTables = tables.filter(t => 
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.location?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Sơ đồ bàn & QR Order</h1>
          <p className="text-sm text-muted-foreground mt-1">Quản lý không gian phục vụ và mã gọi món tại bàn</p>
        </div>
        <div className="flex gap-2">
          {tables.length > 0 && (
            <Button onClick={exportAllQR} variant="outline" className="gap-2 border-white/5 bg-white/5">
              <Download className="w-4 h-4" /> Xuất QR hàng loạt
            </Button>
          )}
          {tables.length >= 2 && (
            <Button onClick={() => setShowMerge(true)} variant="outline" className="gap-2 border-amber-500/20 bg-amber-500/5 text-amber-400 hover:bg-amber-500 hover:text-white">
              <GitMerge className="w-4 h-4" /> Gộp bàn
            </Button>
          )}
          <Button onClick={() => setShowAdd(true)} className="gap-2 shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4" /> Thêm bàn mới
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <Card className="border-white/5 bg-card/40">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm theo tên bàn hoặc khu vực..."
              className="bg-white/5 border-none h-11"
              icon={<Search className="w-4 h-4" />}
            />
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="icon" className="h-11 w-11"><Grid className="w-4 h-4" /></Button>
            <Button variant="ghost" size="icon" className="h-11 w-11"><List className="w-4 h-4" /></Button>
          </div>
        </CardContent>
      </Card>

      {/* Tables Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <div key={i} className="h-[200px] rounded-2xl bg-white/5 animate-pulse border border-white/5" />
          ))}
        </div>
      ) : filteredTables.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 opacity-20">
          <Table2 className="w-16 h-16 mb-4" />
          <p className="text-lg italic font-medium">Chưa có bàn nào được cấu hình</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredTables.map((table) => {
            const status = STATUS_CONFIG[table.status];
            return (
              <Card key={table.id} className="group border-white/5 hover:border-primary/20 transition-all hover:translate-y-[-4px] overflow-visible">
                <CardContent className="p-6 relative">
                  <div className="absolute top-4 right-4 flex gap-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-lg text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => setShowQr(table)}
                    >
                      <QrCode className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-lg text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-500/10"
                      onClick={() => { if(confirm('Xác nhận xóa bàn?')) deleteMutation.mutate(table.id); }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="mb-6">
                    <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors">
                      <Table2 className="w-6 h-6 text-white/40 group-hover:text-primary transition-colors" />
                    </div>
                    <h3 className="text-2xl font-black text-white italic tracking-tighter">{table.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1 font-bold uppercase tracking-widest">{table.location || 'Khu vực chung'} • {table.capacity} chỗ</p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/5">
                    <Badge variant={status.variant} className="gap-1.5 font-bold uppercase text-[9px] px-2 py-0.5">
                      <status.icon className="w-3 h-3" />
                      {status.label}
                    </Badge>
                    <Button variant="ghost" size="sm" className="h-8 text-[10px] uppercase font-black italic tracking-widest text-primary gap-1">
                      Chi tiết <ChevronRight className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      <Modal 
        isOpen={showAdd} 
        onClose={() => setShowAdd(false)} 
        title="Thêm bàn mới"
        description="Bàn mới sẽ được tạo cùng với một mã QR gọi món duy nhất."
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowAdd(false)}>Hủy</Button>
            <Button onClick={() => createMutation.mutate(form)} isLoading={createMutation.isPending}>Tạo bàn</Button>
          </>
        }
      >
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Tên bàn *</label>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="VD: Bàn 01, VIP 01..." />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Khu vực</label>
              <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="VD: Tầng 1" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Sức chứa</label>
              <Input type="number" value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: +e.target.value }))} />
            </div>
          </div>
        </div>
      </Modal>

      {/* QR Modal */}
      <Modal
        isOpen={!!showQr}
        onClose={() => setShowQr(null)}
        title={`Mã QR - ${showQr?.name}`}
        maxWidth="sm"
      >
        <div className="flex flex-col items-center py-6 text-center">
          <div className="p-4 bg-white rounded-3xl mb-6 shadow-2xl">
            {showQr && (
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${window.location.origin}/order/${showQr.qrToken}`} 
                alt="QR Code" 
                className="w-48 h-48"
              />
            )}
          </div>
          <p className="text-sm text-muted-foreground mb-6 px-4 leading-relaxed">
            Khách hàng quét mã này bằng camera điện thoại để xem menu và đặt món trực tiếp tại bàn.
          </p>
          <div className="flex gap-2 w-full">
            <Button variant="secondary" className="flex-1 gap-2" onClick={() => {
              const link = document.createElement('a');
              link.download = `QR-${showQr?.name}.png`;
              link.href = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${window.location.origin}/order/${showQr?.qrToken}`;
              link.click();
            }}>
              <Download className="w-4 h-4" /> Tải QR
            </Button>
            <Button 
              className="flex-1 gap-2"
              onClick={() => {
                const url = `${window.location.origin}/order/${showQr?.qrToken}`;
                window.open(url, '_blank');
              }}
            >
              <ExternalLink className="w-4 h-4" /> Mở Link
            </Button>
          </div>
        </div>
      </Modal>

      {/* [A] Merge Table Modal */}
      <Modal
        isOpen={showMerge}
        onClose={() => setShowMerge(false)}
        title="Gộp bàn"
        description="Chuyển toàn bộ đơn hàng từ bàn nguồn sang bàn đích, rồi đánh dấu bàn nguồn là trống."
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowMerge(false)}>Hủy</Button>
            <Button
              className="bg-amber-500 hover:bg-amber-600 text-black font-bold gap-2"
              isLoading={mergeMutation.isPending}
              onClick={() => {
                if (!mergeSourceId || !mergeTargetId) { toast.error('Vui lòng chọn đủ 2 bàn'); return; }
                if (mergeSourceId === mergeTargetId) { toast.error('Bàn nguồn và bàn đích không được trùng nhau'); return; }
                if (confirm(`Gộp ${tables.find(t => t.id === mergeSourceId)?.name} vào ${tables.find(t => t.id === mergeTargetId)?.name}?`)) {
                  mergeMutation.mutate({ sourceId: mergeSourceId, targetId: mergeTargetId });
                }
              }}
            >
              <GitMerge className="w-4 h-4" /> Xác nhận gộp bàn
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Bàn nguồn (sẽ được làm trống)</label>
            <select
              value={mergeSourceId}
              onChange={e => setMergeSourceId(e.target.value)}
              className="w-full h-11 bg-white/5 border border-white/10 rounded-lg px-4 text-white outline-none focus:border-primary transition-colors"
            >
              <option value="" className="bg-slate-900">-- Chọn bàn nguồn --</option>
              {tables.filter(t => t.status === 'SERVING').map(t => (
                <option key={t.id} value={t.id} className="bg-slate-900">{t.name} ({t.location})</option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-center py-2 text-2xl text-muted-foreground">→</div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Bàn đích (nhận đơn hàng)</label>
            <select
              value={mergeTargetId}
              onChange={e => setMergeTargetId(e.target.value)}
              className="w-full h-11 bg-white/5 border border-white/10 rounded-lg px-4 text-white outline-none focus:border-primary transition-colors"
            >
              <option value="" className="bg-slate-900">-- Chọn bàn đích --</option>
              {tables.filter(t => t.id !== mergeSourceId).map(t => (
                <option key={t.id} value={t.id} className="bg-slate-900">{t.name} ({t.status === 'SERVING' ? 'Đang phục vụ' : 'Trống'})</option>
              ))}
            </select>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400">
            ⚠️ Tất cả đơn hàng của bàn nguồn sẽ được chuyển sang bàn đích. Thao tác này không thể hoàn tác.
          </div>
        </div>
      </Modal>
    </div>
  );
}
