'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatCurrency, cn, orderStatusLabel } from '@/lib/utils';
import { 
  Search, Filter, Eye, CheckCircle, XCircle, 
  Clock, ShoppingBag, Loader2, Calendar, 
  ChevronLeft, ChevronRight, MoreHorizontal,
  ArrowRight, Download, Printer, User,
  RefreshCcw, Table as TableIcon, CreditCard,
  QrCode, ChevronDown, ChevronUp, Gift
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/auth.store';

const STATUS_VARIANTS: Record<string, any> = {
  PENDING_CONFIRMATION: 'warning',
  CONFIRMED: 'default',
  IN_PROGRESS: 'default',
  COMPLETED: 'success',
  CANCELLED: 'destructive',
  REJECTED: 'destructive',
};

export default function OrdersPage() {
  const qc = useQueryClient();
  const { user: currentUser } = useAuthStore();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [billingTableId, setBillingTableId] = useState<string | null>(null);
  const isAdminOrManager = ['ADMIN', 'MANAGER'].includes(currentUser?.role || '');

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['orders', search, status],
    queryFn: () => api.get('/orders', { params: { limit: 100, search, status } }).then(r => r.data),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => {
      const endpoint = status === 'CONFIRMED' ? 'confirm' : status === 'REJECTED' ? 'reject' : 'status';
      // For confirm/reject, the body should be empty or contain other DTO fields, not 'status'
      return api.patch(`/orders/${id}/${endpoint}`, status === 'REJECTED' ? { reason: 'Staff rejected' } : {});
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Cập nhật trạng thái thành công');
      setSelectedOrder(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Có lỗi khi cập nhật trạng thái');
    }
  });

  const cancelItemMutation = useMutation({
    mutationFn: (itemId: string) => api.patch(`/orders/items/${itemId}/cancel`, { reason: 'Staff cancelled' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Đã hủy món thành công');
      // Update selectedOrder locally to reflect changes immediately
      if (selectedOrder) {
        const nextItems = selectedOrder.items.map((it: any) => 
          it.id === cancelItemMutation.variables ? { ...it, status: 'CANCELLED' } : it
        );
        setSelectedOrder({ ...selectedOrder, items: nextItems });
      }
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Lỗi khi hủy món'),
  });

  const confirmAllMutation = useMutation({
    mutationFn: (tableId: string) => api.patch(`/orders/tables/${tableId}/confirm-all`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Đã xác nhận tất cả đơn hàng của bàn');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Lỗi khi xác nhận'),
  });

  const waiveOrderMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => api.patch(`/orders/${id}/waive`, { note }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      toast.success('✅ Đã miễn phí đơn hàng thành công');
      setSelectedOrder(null);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Lỗi khi miễn phí đơn'),
  });

  const waiveItemMutation = useMutation({
    mutationFn: ({ itemId, note }: { itemId: string; note: string }) => api.patch(`/orders/items/${itemId}/waive`, { note }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      toast.success('✅ Đã miễn phí món thành công');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Lỗi khi miễn phí món'),
  });

  const orders = data?.orders || [];

  // Group orders by table
  const groupedOrders = useMemo(() => {
    const groups: Record<string, { table: any; orders: any[]; total: number }> = {};
    
    orders.forEach((order: any) => {
      const tableId = order.tableId || 'takeaway';
      if (!groups[tableId]) {
        groups[tableId] = {
          table: order.table || { name: 'Mang về / Vãng lai' },
          orders: [],
          total: 0,
        };
      }
      groups[tableId].orders.push(order);
      // Include all non-cancelled/rejected orders in the running total
      if (!['COMPLETED', 'CANCELLED', 'REJECTED'].includes(order.status)) {
        groups[tableId].total += order.totalAmount || 0;
      }
    });

    return Object.entries(groups).sort((a, b) => {
      if (a[0] === 'takeaway') return 1;
      if (b[0] === 'takeaway') return -1;
      return a[1].table.name.localeCompare(b[1].table.name);
    });
  }, [orders]);

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black italic text-white tracking-tight uppercase">Quản lý Đơn hàng</h1>
          <p className="text-sm text-muted-foreground mt-1">Theo dõi và thanh toán đơn hàng theo từng bàn</p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => refetch()}
            disabled={isFetching}
            className="gap-2 border-white/5 bg-white/5 h-12"
          >
            <RefreshCcw className={cn("w-4 h-4", isFetching && "animate-spin")} /> 
            Làm mới
          </Button>
          <Button className="gap-2 shadow-lg shadow-primary/20 h-12 px-6 font-bold uppercase italic tracking-widest">
            <ShoppingBag className="w-4 h-4" /> Tạo đơn mới
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="border-white/5 bg-card/40">
        <CardContent className="p-4 flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm theo mã đơn, tên bàn..."
              className="bg-white/5 border-none h-12 text-base"
              icon={<Search className="w-5 h-5 text-muted-foreground" />}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
              className="h-12 px-6 bg-white/5 border border-white/10 rounded-xl text-sm font-bold uppercase outline-none focus:ring-2 focus:ring-primary/50 transition-all text-white"
            >
              <option value="" className="bg-slate-900">Tất cả trạng thái</option>
              <option value="PENDING_CONFIRMATION" className="bg-slate-900">Chờ xác nhận</option>
              <option value="CONFIRMED" className="bg-slate-900">Đang phục vụ</option>
              <option value="COMPLETED" className="bg-slate-900">Đã thanh toán</option>
            </select>
            <Button variant="secondary" className="h-12 gap-2 px-6 font-bold">
              <Calendar className="w-4 h-4" /> Hôm nay
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Grouped Content */}
      <div className="space-y-6">
        {isLoading ? (
          <div className="py-20 text-center">
            <Loader2 className="w-10 h-10 animate-spin mx-auto text-primary opacity-50" />
            <p className="mt-4 text-muted-foreground font-medium italic">Đang tải danh sách đơn hàng...</p>
          </div>
        ) : groupedOrders.length === 0 ? (
          <div className="py-20 text-center opacity-20">
            <ShoppingBag className="w-16 h-16 mx-auto mb-4" />
            <p className="italic font-bold text-xl uppercase tracking-widest">Không có đơn hàng nào</p>
          </div>
        ) : groupedOrders.map(([tableId, group]: any) => (
          <Card key={tableId} className={cn(
            "border-white/5 bg-white/2 overflow-hidden transition-all border-l-4",
            tableId === 'takeaway' ? "border-l-slate-500" : "border-l-primary"
          )}>
            <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className={cn(
                  "w-14 h-14 rounded-2xl flex items-center justify-center border",
                  tableId === 'takeaway' ? "bg-slate-500/10 border-slate-500/20 text-slate-400" : "bg-primary/10 border-primary/20 text-primary shadow-lg shadow-primary/5"
                )}>
                  <TableIcon className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-xl font-black italic uppercase text-white tracking-tighter">{group.table.name}</h3>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">
                    {group.orders.filter((o: any) => ['CONFIRMED', 'IN_PROGRESS'].includes(o.status)).length} đơn đang hoạt động
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="px-6 py-2 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-end">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Tổng tạm tính</span>
                  <span className="text-xl font-black italic text-primary">{formatCurrency(group.total)}</span>
                </div>
                {tableId !== 'takeaway' && group.orders.length > 0 && (
                  <div className="flex gap-2">
                    {group.orders.some((o: any) => o.status === 'PENDING_CONFIRMATION') && (
                      <Button 
                        onClick={() => confirmAllMutation.mutate(tableId)}
                        disabled={confirmAllMutation.isPending}
                        variant="outline"
                        className="h-14 px-6 border-primary/20 bg-primary/5 text-primary font-bold uppercase italic tracking-widest hover:bg-primary hover:text-white transition-all gap-2"
                      >
                        <CheckCircle className="w-5 h-5" />
                        Xác nhận toàn bộ
                      </Button>
                    )}
                    <Button 
                      onClick={() => setBillingTableId(tableId)}
                      className="h-14 px-8 bg-emerald-600 hover:bg-emerald-700 text-white font-black italic uppercase tracking-widest shadow-xl shadow-emerald-500/20 gap-3"
                    >
                      <QrCode className="w-5 h-5" />
                      Xem Bill & Thanh toán
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-white/5">
              <table className="w-full text-left">
                <tbody className="divide-y divide-white/5">
                  {group.orders.map((order: any) => (
                    <tr key={order.id} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="pl-6 py-4 w-32 font-mono text-[10px] font-bold text-muted-foreground group-hover:text-primary transition-colors">
                        #{order.id.slice(-6).toUpperCase()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center border border-white/5">
                            <User className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-white leading-none">{order.customerName || 'Khách vãng lai'}</p>
                            <p className="text-[10px] text-muted-foreground font-medium mt-1 uppercase">
                              {new Date(order.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • {order.items.length} món
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-black italic text-white/80 text-sm w-32">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-6 py-4 w-40">
                        <Badge variant={STATUS_VARIANTS[order.status]} className="font-bold text-[9px] uppercase px-2 py-0.5 whitespace-nowrap">
                          {orderStatusLabel(order.status)}
                        </Badge>
                      </td>
                      <td className="pr-6 py-4 text-right">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-9 w-9 text-white/40 hover:text-primary hover:bg-primary/10"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Eye className="w-5 h-5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ))}
      </div>

      {/* Order Detail Modal */}
      <Modal
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        title={`Chi tiết đơn #${selectedOrder?.id?.slice(-6).toUpperCase()}`}
        description={`Bàn: ${selectedOrder?.table?.name || 'Mang về'} | Khách: ${selectedOrder?.customerName || 'Vãng lai'}`}
        maxWidth="xl"
        footer={
          <div className="flex w-full gap-3 flex-wrap">
            <Button 
              variant="outline" 
              className="flex-1 gap-2 border-white/5 bg-white/5 font-bold uppercase italic h-12"
              onClick={() => {
                setBillingTableId(selectedOrder.tableId);
                setSelectedOrder(null);
              }}
            >
              <QrCode className="w-4 h-4" /> Xem Bill
            </Button>
            {isAdminOrManager && selectedOrder?.totalAmount > 0 && (
              <Button
                variant="outline"
                className="flex-1 gap-2 border-amber-500/20 bg-amber-500/5 text-amber-400 hover:bg-amber-500 hover:text-white font-bold uppercase italic h-12"
                onClick={() => {
                  if (confirm('Miễn phí toàn bộ đơn hàng này?')) {
                    waiveOrderMutation.mutate({ id: selectedOrder.id, note: 'Miễn phí (Manager)' });
                  }
                }}
                isLoading={waiveOrderMutation.isPending}
              >
                <Gift className="w-4 h-4" /> Miễn phí đơn
              </Button>
            )}
            {selectedOrder?.status === 'PENDING_CONFIRMATION' && (
              <>
                <Button 
                  variant="destructive" 
                  className="flex-1 font-bold uppercase italic h-12"
                  onClick={() => updateStatusMutation.mutate({ id: selectedOrder.id, status: 'REJECTED' })}
                >Từ chối</Button>
                <Button 
                  className="flex-1 font-bold uppercase italic h-12"
                  onClick={() => updateStatusMutation.mutate({ id: selectedOrder.id, status: 'CONFIRMED' })}
                >Xác nhận</Button>
              </>
            )}
          </div>
        }
      >
        <div className="space-y-6 pt-2">
          {/* Items List */}
          <Card className="border-white/5 bg-white/3">
            <CardContent className="p-0">
              <div className="divide-y divide-white/5">
                {selectedOrder?.items?.map((item: any) => {
                  const isCancelled = item.status === 'CANCELLED';
                  return (
                    <div key={item.id} className={cn("p-4 flex items-center justify-between gap-4 transition-opacity", isCancelled && "opacity-40 grayscale")}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={cn("text-sm font-bold", isCancelled ? "text-muted-foreground line-through" : "text-white")}>{item.menuItemName}</p>
                          {isCancelled && <Badge variant="outline" className="text-[8px] uppercase border-white/10 text-muted-foreground">Đã hủy</Badge>}
                        </div>
                        {item.note && <p className="text-[10px] text-amber-500 font-medium italic mt-1">⚠️ {item.note}</p>}
                      </div>
                      <div className="flex items-center gap-6">
                        <span className="text-xs font-bold text-white opacity-50">×{item.quantity}</span>
                        <span className="text-sm font-black italic text-primary w-24 text-right">
                          {isCancelled ? formatCurrency(0) : formatCurrency(item.menuItemPrice * item.quantity)}
                        </span>
                        {selectedOrder.status === 'PENDING_CONFIRMATION' && !isCancelled && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-rose-500 hover:text-rose-400 hover:bg-rose-500/10"
                            onClick={() => cancelItemMutation.mutate(item.id)}
                            disabled={cancelItemMutation.isPending}
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Summary */}
          <div className="bg-primary/10 rounded-2xl p-5 border border-primary/20 space-y-3">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground font-medium uppercase tracking-widest">Tạm tính:</span>
              <span className="text-white font-bold">{formatCurrency(selectedOrder?.subtotal || 0)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground font-medium uppercase tracking-widest">Thuế VAT:</span>
              <span className="text-white font-bold">{formatCurrency(selectedOrder?.vatAmount || 0)}</span>
            </div>
            <div className="h-px bg-primary/20 my-2" />
            <div className="flex justify-between items-center">
              <span className="text-sm font-black italic uppercase tracking-widest text-white">Tổng cộng:</span>
              <span className="text-2xl font-black italic text-primary tracking-tighter">{formatCurrency(selectedOrder?.totalAmount || 0)}</span>
            </div>
          </div>
        </div>
      </Modal>

      {/* Billing Modal */}
      {billingTableId && (
        <BillModal 
          tableId={billingTableId} 
          onClose={() => setBillingTableId(null)} 
          onSuccess={() => {
            qc.invalidateQueries({ queryKey: ['orders'] });
            setBillingTableId(null);
          }}
        />
      )}
    </div>
  );
}

function BillModal({ tableId, onClose, onSuccess }: { tableId: string; onClose: () => void; onSuccess: () => void }) {
  const [qrFullscreen, setQrFullscreen] = useState(false);

  const { data: bill, isLoading } = useQuery({
    queryKey: ['table-bill', tableId],
    queryFn: () => api.get(`/orders/tables/${tableId}/bill`).then(r => r.data),
  });

  const payMutation = useMutation({
    mutationFn: () => api.post(`/orders/tables/${tableId}/close`),
    onSuccess: () => {
      toast.success('✅ Thanh toán thành công! Bàn đã được giải phóng.');
      onSuccess();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Lỗi xác nhận thanh toán'),
  });

  if (isLoading) return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[100]">
      <Loader2 className="w-10 h-10 animate-spin text-primary" />
    </div>
  );

  // VietQR URL
  const qrUrl = bill?.qrConfig?.bankCode && bill?.qrConfig?.accountNumber
    ? `https://img.vietqr.io/image/${bill.qrConfig.bankCode}-${bill.qrConfig.accountNumber}-${bill.qrConfig.qrTemplate || 'compact2'}.png?amount=${bill.totalAmount}&addInfo=${encodeURIComponent(bill.paymentContent)}&accountName=${encodeURIComponent(bill.qrConfig.accountName || '')}`
    : null;

  // Fullscreen QR overlay — show customer the QR to scan
  if (qrFullscreen && qrUrl) return (
    <div className="fixed inset-0 bg-black z-[200] flex flex-col items-center justify-center gap-6 p-8 cursor-pointer" onClick={() => setQrFullscreen(false)}>
      <p className="text-white/40 text-xs font-bold uppercase tracking-widest">Nhấn bất kỳ đâu để quay lại</p>
      <div className="bg-white p-6 rounded-3xl shadow-2xl shadow-primary/30">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrUrl} alt="QR Thanh toán" className="w-72 h-72 rounded-xl" />
      </div>
      <div className="text-center space-y-2">
        <p className="text-3xl font-black italic text-primary tracking-tighter">{bill ? formatCurrency(bill.totalAmount) : ''}</p>
        <p className="text-white/60 text-sm font-bold uppercase tracking-widest">Nội dung: {bill?.paymentContent}</p>
        <p className="text-white/40 text-xs">{bill?.qrConfig?.bankCode} — {bill?.qrConfig?.accountNumber}</p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[100] p-4 overflow-y-auto">
      <Card className="w-full max-w-3xl border-white/10 shadow-2xl animate-in fade-in zoom-in duration-300">
        <CardHeader className="border-b border-white/5 pb-5">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl font-black italic uppercase text-white tracking-tighter">
                Hóa đơn — {bill?.table?.name}
              </CardTitle>
              <CardDescription className="text-xs uppercase font-bold tracking-widest text-primary mt-1">
                Kiểm tra và xác nhận thanh toán
              </CardDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full h-10 w-10">
              <XCircle className="w-6 h-6 opacity-40 hover:opacity-100 transition-opacity" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* LEFT: Bill Items */}
            <div className="space-y-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Chi tiết đơn hàng</p>
              <div className="rounded-2xl border border-white/5 overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white/5 text-[9px] font-black uppercase tracking-widest text-muted-foreground border-b border-white/5">
                    <tr>
                      <th className="px-4 py-2">Món</th>
                      <th className="px-4 py-2 text-center">SL</th>
                      <th className="px-4 py-2 text-right">Tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {bill?.billItems?.map((item: any, i: number) => (
                      <tr key={i} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5 font-medium text-white text-xs">{item.name}</td>
                        <td className="px-4 py-2.5 text-center text-muted-foreground text-xs">×{item.quantity}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-white text-xs">{formatCurrency(item.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="space-y-2.5 bg-white/3 rounded-2xl p-5 border border-white/5">
                <div className="flex justify-between text-xs font-bold text-muted-foreground uppercase tracking-widest">
                  <span>Tạm tính</span>
                  <span className="text-white">{formatCurrency(bill?.subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-muted-foreground uppercase tracking-widest">
                  <span>VAT ({((bill?.vatRate || 0) * 100).toFixed(0)}%)</span>
                  <span className="text-white">{formatCurrency(bill?.vatAmount)}</span>
                </div>
                {bill?.serviceCharge > 0 && (
                  <div className="flex justify-between text-xs font-bold text-muted-foreground uppercase tracking-widest">
                    <span>Phí phục vụ</span>
                    <span className="text-white">{formatCurrency(bill?.serviceCharge)}</span>
                  </div>
                )}
                <div className="h-px bg-white/5 my-2" />
                <div className="flex justify-between items-center">
                  <span className="text-sm font-black italic uppercase tracking-widest text-white">Tổng cộng</span>
                  <span className="text-2xl font-black italic text-primary tracking-tighter">{formatCurrency(bill?.totalAmount)}</span>
                </div>
              </div>
            </div>

            {/* RIGHT: QR Payment */}
            <div className="space-y-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Thanh toán chuyển khoản</p>
              {qrUrl ? (
                <div className="space-y-4">
                  {/* QR Code - clickable for fullscreen */}
                  <button
                    className="w-full bg-white/5 rounded-2xl border border-primary/20 p-6 flex flex-col items-center gap-4 hover:bg-primary/5 transition-all group cursor-pointer"
                    onClick={() => setQrFullscreen(true)}
                    title="Nhấn để xem toàn màn hình"
                  >
                    <div className="bg-white p-3 rounded-xl shadow-xl shadow-primary/10 group-hover:scale-105 transition-transform">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={qrUrl} alt="VietQR" className="w-40 h-40 rounded-lg" />
                    </div>
                    <p className="text-[10px] text-primary font-bold uppercase tracking-widest opacity-70 group-hover:opacity-100 flex items-center gap-1">
                      <QrCode className="w-3 h-3" /> Nhấn để phóng to cho khách quét
                    </p>
                  </button>

                  {/* Payment details */}
                  <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 space-y-3">
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-primary mb-1">Nội dung chuyển khoản</p>
                      <p className="text-lg font-black italic text-white">{bill.paymentContent}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground uppercase tracking-widest font-bold text-[9px]">Ngân hàng</p>
                        <p className="text-white font-bold">{bill.qrConfig.bankCode}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground uppercase tracking-widest font-bold text-[9px]">Số tài khoản</p>
                        <p className="text-white font-mono font-bold">{bill.qrConfig.accountNumber}</p>
                      </div>
                      <div className="col-span-2 pt-1 border-t border-white/5">
                        <p className="text-muted-foreground uppercase tracking-widest font-bold text-[9px]">Chủ tài khoản</p>
                        <p className="text-white font-bold">{bill.qrConfig.accountName}</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-white/30 text-center italic font-medium">
                    Sau khi khách chuyển khoản thành công, nhấn "Xác nhận thanh toán" bên dưới
                  </p>
                </div>
              ) : (
                <div className="py-12 text-center bg-amber-500/10 border border-amber-500/20 rounded-2xl space-y-4 px-6 flex flex-col items-center justify-center h-full">
                  <QrCode className="w-10 h-10 text-amber-500 opacity-50" />
                  <p className="text-sm font-bold text-amber-200 italic">
                    Chưa cấu hình thông tin ngân hàng.<br />
                    Vào <span className="text-primary">Cài đặt → Thanh toán QR</span> để thiết lập.
                  </p>
                </div>
              )}
            </div>
          </div>
        </CardContent>

        <CardFooter className="p-6 border-t border-white/5 flex gap-3">
          <Button variant="ghost" onClick={onClose} className="h-14 flex-1 font-bold uppercase italic">
            Đóng
          </Button>
          <Button
            onClick={() => payMutation.mutate()}
            isLoading={payMutation.isPending}
            className="h-14 flex-[2] bg-emerald-600 hover:bg-emerald-700 text-white font-black italic uppercase tracking-widest shadow-xl shadow-emerald-500/20"
          >
            <CheckCircle className="w-5 h-5 mr-2" />
            Xác nhận đã thanh toán
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
