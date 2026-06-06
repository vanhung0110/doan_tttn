'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatCurrency, cn } from '@/lib/utils';
import { 
  Package, Search, Plus, Filter, AlertTriangle, 
  ArrowUpRight, ArrowDownRight, History, Edit, 
  Trash2, Loader2, Database, Layers, TrendingDown, ArrowRight,
  ClipboardList, CheckCircle2, XCircle
} from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { toast } from 'sonner';
import { Textarea } from '@/components/ui/textarea';
import dayjs from 'dayjs';

interface InventoryItem {
  id: string;
  name: string;
  sku?: string;
  currentStock: number;
  minStockAlert: number;
  unit: string;
  avgCostPrice: number;
  category?: string;
}

export default function InventoryPage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';
  const isManager = user?.role === 'MANAGER';
  
  const [tab, setTab] = useState<'items' | 'proposals'>('items');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showImport, setShowImport] = useState<InventoryItem | null>(null);
  const [importQty, setImportQty] = useState(0);
  const [addForm, setAddForm] = useState({ name: '', unit: '', category: '', avgCostPrice: 0, minStockAlert: 10, reason: '' });

  const { data: items = [], isLoading } = useQuery<InventoryItem[]>({
    queryKey: ['inventory'],
    queryFn: () => api.get('/inventory').then(r => r.data),
  });

  const { data: proposals = [], isLoading: proposalsLoading } = useQuery({
    queryKey: ['inventory', 'proposals'],
    queryFn: () => api.get('/inventory/proposals').then(r => r.data),
    enabled: tab === 'proposals',
  });

  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ['inventory', 'history'],
    queryFn: () => api.get('/inventory/imports').then(r => r.data),
    enabled: showHistory,
  });

  const addMutation = useMutation({
    mutationFn: (data: typeof addForm) => {
      if (isAdmin) {
        if (editingItem) return api.put(`/inventory/${editingItem.id}`, data);
        return api.post('/inventory', data);
      } else {
        // Manager proposes
        return api.post('/inventory/proposals', {
          inventoryItemId: editingItem?.id,
          type: editingItem ? 'UPDATE' : 'CREATE',
          data: { ...data, reason: undefined },
          reason: data.reason || (editingItem ? 'Cập nhật thông tin mặt hàng' : 'Thêm mặt hàng mới'),
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['inventory', 'proposals'] });
      setShowAdd(false);
      setEditingItem(null);
      setAddForm({ name: '', unit: '', category: '', avgCostPrice: 0, minStockAlert: 10, reason: '' });
      toast.success(isAdmin ? (editingItem ? 'Cập nhật thành công' : 'Thêm mặt hàng thành công') : 'Đã gửi đề xuất cho Admin phê duyệt');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/inventory/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Xóa mặt hàng thành công');
    },
  });

  const importMutation = useMutation({
    mutationFn: (data: { itemId: string; quantity: number; avgCostPrice: number }) => 
      api.post('/inventory/imports', {
        importDate: new Date().toISOString(),
        note: 'Nhập kho thủ công',
        lines: [
          {
            inventoryItemId: data.itemId,
            quantity: data.quantity,
            unitCost: data.avgCostPrice
          }
        ]
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['inventory', 'history'] });
      setShowImport(null);
      setImportQty(0);
      toast.success('Nhập kho thành công');
    },
  });

  const lowStockItems = items.filter(i => i.currentStock <= i.minStockAlert);
  const totalValue = items.reduce((s, i) => s + (i.currentStock * i.avgCostPrice), 0);

  const filteredItems = items.filter(i => 
    i.name.toLowerCase().includes(search.toLowerCase()) || 
    i.sku?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Quản lý Kho hàng</h1>
          <p className="text-sm text-muted-foreground mt-1">Kiểm soát tồn kho, nguyên liệu và giá vốn</p>
        </div>
        <div className="flex gap-2">
          <div className="flex gap-1 bg-white/5 p-1 rounded-2xl mr-4">
            <button
              onClick={() => setTab('items')}
              className={cn(
                'flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all',
                tab === 'items' ? 'bg-card text-primary shadow-lg border border-white/5' : 'text-muted-foreground hover:text-white'
              )}
            >
              <Package className="w-4 h-4" /> Kho hàng
            </button>
            <button
              onClick={() => setTab('proposals')}
              className={cn(
                'flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all relative',
                tab === 'proposals' ? 'bg-card text-primary shadow-lg border border-white/5' : 'text-muted-foreground hover:text-white'
              )}
            >
              <ClipboardList className="w-4 h-4" /> Đề xuất
              {proposals.filter((p: any) => p.status === 'PENDING').length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-[8px] flex items-center justify-center rounded-full border border-slate-900 animate-pulse">
                  {proposals.filter((p: any) => p.status === 'PENDING').length}
                </span>
              )}
            </button>
          </div>
          <Button variant="outline" className="gap-2 border-white/5 bg-white/5" onClick={() => setShowHistory(true)}>
            <History className="w-4 h-4" /> Lịch sử
          </Button>
          <Button onClick={() => setShowAdd(true)} className="gap-2 shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4" /> {isAdmin ? 'Thêm mặt hàng' : 'Đề xuất thêm'}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {[
          { label: 'Tổng mặt hàng', value: items.length, icon: Database, color: 'text-blue-400', bg: 'bg-blue-500/10' },
          { label: 'Sắp hết hàng', value: lowStockItems.length, icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { label: 'Tổng giá trị kho', value: formatCurrency(totalValue), icon: Layers, color: 'text-violet-400', bg: 'bg-violet-500/10' },
          { label: 'Biến động tồn', value: '-12%', icon: TrendingDown, color: 'text-rose-400', bg: 'bg-rose-500/10' },
        ].map((item) => (
          <Card key={item.label} className="border-white/5 bg-card/40">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{item.label}</p>
                <div className={cn("p-2 rounded-lg", item.bg)}>
                  <item.icon className={cn("w-4 h-4", item.color)} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight text-white">{item.value}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <Card className="border-white/5 bg-card/40">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm theo tên sản phẩm, SKU..."
              className="bg-white/5 border-none h-11"
              icon={<Search className="w-4 h-4" />}
            />
          </div>
          <Button variant="ghost" size="icon" className="h-11 w-11 border border-white/5">
            <Filter className="w-4 h-4" />
          </Button>
        </CardContent>
      </Card>

      {/* Table Area */}
      {tab === 'items' ? (
        <Card className="border-white/5 bg-card/40 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/5 bg-white/3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  <th className="px-6 py-4">Sản phẩm</th>
                  <th className="px-6 py-4">Tồn kho</th>
                  <th className="px-6 py-4">Định mức</th>
                  <th className="px-6 py-4">Giá vốn</th>
                  <th className="px-6 py-4">Giá trị tồn</th>
                  <th className="px-6 py-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-white/5 rounded-xl shrink-0" />
                          <div className="space-y-2">
                            <div className="h-4 w-32 bg-white/5 rounded-lg" />
                            <div className="h-3 w-16 bg-white/5 rounded-lg" />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4"><div className="h-5 w-16 bg-white/5 rounded-lg" /></td>
                      <td className="px-6 py-4"><div className="h-4 w-20 bg-white/5 rounded-lg" /></td>
                      <td className="px-6 py-4"><div className="h-4 w-20 bg-white/5 rounded-lg" /></td>
                      <td className="px-6 py-4"><div className="h-5 w-24 bg-white/5 rounded-lg" /></td>
                      <td className="px-6 py-4 text-right"><div className="h-8 w-20 bg-white/5 rounded-lg ml-auto" /></td>
                    </tr>
                  ))
                ) : filteredItems.length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-20 text-center opacity-20"><Package className="w-12 h-12 mx-auto mb-4" /><p className="italic font-medium">Kho hàng trống</p></td></tr>
                ) : (
                  filteredItems.map((item) => {
                  const isLow = item.currentStock <= item.minStockAlert;
                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 group-hover:text-primary transition-colors">
                            <Package className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-white">{item.name}</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">{item.sku || 'N/A'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className={cn("text-sm font-black italic", isLow ? "text-rose-500" : "text-white")}>
                            {item.currentStock} {item.unit}
                          </span>
                          {isLow && <Badge variant="destructive" className="text-[8px] h-4 px-1 leading-none uppercase font-black">Cảnh báo</Badge>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-white/40">
                        Tối thiểu {item.minStockAlert} {item.unit}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-white/60">
                        {formatCurrency(item.avgCostPrice)}
                      </td>
                      <td className="px-6 py-4 text-sm font-black italic text-primary">
                        {formatCurrency(item.currentStock * item.avgCostPrice)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-emerald-400 hover:bg-emerald-500/10"
                            onClick={() => setShowImport(item)}
                            title="Nhập kho"
                          >
                            <ArrowUpRight className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-primary hover:bg-primary/10"
                            onClick={() => {
                              setEditingItem(item);
                              setAddForm({
                                name: item.name,
                                unit: item.unit,
                                category: item.category || '',
                                avgCostPrice: item.avgCostPrice,
                                minStockAlert: item.minStockAlert,
                                reason: ''
                              });
                              setShowAdd(true);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          {isAdmin && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-rose-400 hover:bg-rose-500/10"
                              onClick={() => {
                                if (window.confirm('Bạn có chắc muốn xóa mặt hàng này?')) {
                                  deleteMutation.mutate(item.id);
                                }
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {proposalsLoading ? (
            <div className="md:col-span-2 py-20 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary opacity-50" /></div>
          ) : proposals.length === 0 ? (
            <div className="md:col-span-2 py-20 text-center opacity-20"><ClipboardList className="w-12 h-12 mx-auto mb-4" /><p className="italic font-medium">Không có đề xuất nào</p></div>
          ) : proposals.map((p: any) => (
            <Card key={p.id} className="border-white/5 bg-card/40 overflow-hidden relative group">
              <div className="absolute top-0 right-0 p-4">
                <Badge variant={p.status === 'PENDING' ? 'warning' : p.status === 'APPROVED' ? 'success' : 'destructive'} className="font-black italic uppercase text-[9px]">
                  {p.status}
                </Badge>
              </div>
              <CardHeader className="flex flex-row items-center gap-4 border-b border-white/5 pb-4">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center border",
                  p.type === 'CREATE' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" :
                  p.type === 'UPDATE' ? "bg-blue-500/10 border-blue-500/20 text-blue-400" : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                )}>
                  {p.type === 'CREATE' ? <Plus className="w-6 h-6" /> : p.type === 'UPDATE' ? <Edit className="w-6 h-6" /> : <Trash2 className="w-6 h-6" />}
                </div>
                <div>
                  <CardTitle className="text-white text-base">
                    {p.type === 'CREATE' ? 'Đề xuất thêm mới' : p.type === 'UPDATE' ? 'Đề xuất cập nhật' : 'Đề xuất xóa'}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground font-bold uppercase tracking-tighter">
                    {p.createdBy.fullName} • {dayjs(p.createdAt).format('DD/MM/YYYY HH:mm')}
                  </p>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/5 mb-4">
                   <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Thông tin thay đổi</p>
                   <div className="space-y-1">
                      {p.inventoryItem && <p className="text-sm font-bold text-white">Mặt hàng: {p.inventoryItem.name}</p>}
                      {Object.entries(p.data).map(([k, v]: any) => (
                        v !== undefined && k !== 'reason' && (
                          <p key={k} className="text-xs text-white/60 capitalize">{k}: <span className="text-primary font-bold">{typeof v === 'number' && k.includes('Price') ? formatCurrency(v) : v}</span></p>
                        )
                      ))}
                   </div>
                </div>

                <div className="mb-6">
                   <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Lý do đề xuất</p>
                   <p className="text-sm italic text-white/70">"{p.reason}"</p>
                </div>

                {isAdmin && p.status === 'PENDING' && (
                  <div className="flex gap-3 pt-4 border-t border-white/5">
                    <Button 
                      variant="ghost" 
                      className="flex-1 text-rose-500 hover:bg-rose-500/10 gap-2 font-bold uppercase text-xs"
                      onClick={() => {
                        const note = prompt('Lý do từ chối:');
                        if (note !== null) {
                          api.patch(`/inventory/proposals/${p.id}/approve`, { approved: false, note }).then(() => {
                            qc.invalidateQueries({ queryKey: ['inventory'] });
                            toast.success('Đã từ chối đề xuất');
                          });
                        }
                      }}
                    >
                      <XCircle className="w-4 h-4" /> Từ chối
                    </Button>
                    <Button 
                      className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white gap-2 shadow-lg shadow-emerald-500/20 font-bold uppercase text-xs"
                      onClick={() => {
                        api.patch(`/inventory/proposals/${p.id}/approve`, { approved: true }).then(() => {
                          qc.invalidateQueries({ queryKey: ['inventory'] });
                          toast.success('Đã duyệt đề xuất');
                        });
                      }}
                    >
                      <CheckCircle2 className="w-4 h-4" /> Duyệt & Áp dụng
                    </Button>
                  </div>
                )}
                
                {p.status !== 'PENDING' && (
                  <div className="pt-4 border-t border-white/5">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                      Người duyệt: {p.approvedBy?.fullName || 'N/A'}
                    </p>
                    {p.approvedNote && <p className="text-xs italic text-white/40 mt-1">Ghi chú: {p.approvedNote}</p>}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Import Modal */}
      <Modal
        isOpen={!!showImport}
        onClose={() => setShowImport(null)}
        title={`Nhập kho: ${showImport?.name}`}
        description="Cập nhật số lượng tồn kho mới từ phiếu nhập."
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowImport(null)}>Hủy</Button>
            <Button 
              onClick={() => importMutation.mutate({ itemId: showImport!.id, quantity: importQty, avgCostPrice: showImport!.avgCostPrice })} 
              isLoading={importMutation.isPending}
            >Xác nhận nhập</Button>
          </>
        }
      >
        <div className="space-y-4 pt-2">
           <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex items-center justify-between mb-4">
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Tồn hiện tại</p>
                <p className="text-xl font-black italic text-white">{showImport?.currentStock} {showImport?.unit}</p>
              </div>
              <ArrowRight className="w-6 h-6 text-white/20" />
              <div className="text-right">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Tồn sau nhập</p>
                <p className="text-xl font-black italic text-primary">{(showImport?.currentStock || 0) + importQty} {showImport?.unit}</p>
              </div>
           </div>

           <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Số lượng nhập thêm</label>
            <Input 
              type="number" 
              value={importQty} 
              onChange={e => setImportQty(+e.target.value)} 
              placeholder="0"
              className="h-14 text-2xl font-black italic text-center"
            />
          </div>
        </div>
      </Modal>

      {/* Add Item Modal */}
      <Modal
        isOpen={showAdd}
        onClose={() => { setShowAdd(false); setEditingItem(null); setAddForm({ name: '', unit: '', category: '', avgCostPrice: 0, minStockAlert: 10, reason: '' }); }}
        title={editingItem ? "Sửa mặt hàng" : "Thêm mặt hàng mới"}
        description="Điền thông tin nguyên liệu hoặc hàng hóa mới để theo dõi trong kho."
        footer={
          <>
            <Button variant="ghost" onClick={() => { setShowAdd(false); setEditingItem(null); setAddForm({ name: '', unit: '', category: '', avgCostPrice: 0, minStockAlert: 10, reason: '' }); }}>Hủy</Button>
            <Button onClick={() => addMutation.mutate(addForm)} isLoading={addMutation.isPending}>
              {editingItem ? "Lưu thay đổi" : "Thêm mới"}
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Tên mặt hàng *</label>
            <Input value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} placeholder="VD: Sườn bò mỹ" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Đơn vị tính *</label>
              <Input value={addForm.unit} onChange={e => setAddForm(f => ({ ...f, unit: e.target.value }))} placeholder="VD: kg, lít, hộp" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Danh mục</label>
              <Input value={addForm.category} onChange={e => setAddForm(f => ({ ...f, category: e.target.value }))} placeholder="VD: Thực phẩm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Giá vốn trung bình *</label>
              <Input type="number" value={addForm.avgCostPrice} onChange={e => setAddForm(f => ({ ...f, avgCostPrice: +e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Cảnh báo tồn kho tối thiểu</label>
              <Input type="number" value={addForm.minStockAlert} onChange={e => setAddForm(f => ({ ...f, minStockAlert: +e.target.value }))} />
            </div>
          </div>
          {!isAdmin && (
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Lý do đề xuất (Gửi Admin)</label>
              <Textarea 
                value={addForm.reason} 
                onChange={e => setAddForm(f => ({ ...f, reason: e.target.value }))} 
                placeholder="VD: Nhập thêm hàng mới phục vụ tết" 
                className="bg-white/5 border-white/10 h-24 resize-none"
              />
            </div>
          )}
        </div>
      </Modal>

      {/* History Modal */}
      <Modal
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        title="Lịch sử nhập xuất kho"
        description="Xem chi tiết các phiếu nhập và lịch sử xuất tiêu hao nguyên liệu."
        maxWidth="2xl"
      >
        <div className="space-y-4 pt-4">
          <div className="rounded-xl border border-white/5 bg-white/5 overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Ngày nhập</th>
                  <th className="px-4 py-3">Người/Nhà CC</th>
                  <th className="px-4 py-3">Mặt hàng (SL)</th>
                  <th className="px-4 py-3">Tổng tiền</th>
                  <th className="px-4 py-3">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {historyLoading ? (
                  <tr><td colSpan={5} className="p-10 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></td></tr>
                ) : historyData?.imports?.length === 0 ? (
                  <tr><td colSpan={5} className="p-10 text-center text-muted-foreground">Chưa có dữ liệu</td></tr>
                ) : (
                  historyData?.imports?.map((record: any) => (
                    <tr key={record.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-medium">{new Date(record.importDate).toLocaleString('vi-VN')}</td>
                      <td className="px-4 py-3">{record.supplier?.name || record.createdById?.substring(0, 8) || 'N/A'}</td>
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          {record.lines.map((l: any, i: number) => (
                            <div key={i} className="text-xs text-white/70">
                              <span className="font-semibold text-primary/80">+{l.quantity}</span> {l.inventoryItem?.unit} {l.inventoryItem?.name}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-400">{formatCurrency(record.totalCost)}</td>
                      <td className="px-4 py-3 text-white/50 text-xs max-w-[150px] truncate">{record.note || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>
    </div>
  );
}
