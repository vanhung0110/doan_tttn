'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { useState, useEffect } from 'react';
import { Loader2, Save, Shield, Wifi, Percent, Settings, Palette, Globe, BellRing, Phone, MapPin, Check, Crown, QrCode, User, Clock, Laptop, Trash2, Plus, DollarSign, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
const Section = ({ title, description, icon: Icon, children, color }: any) => (
  <Card className="border-white/5 bg-card/40 overflow-hidden h-full">
    <CardHeader className="border-b border-white/5 bg-white/2 pb-6">
      <div className="flex items-center gap-4">
        <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center border border-white/10", color)}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription className="text-xs">{description}</CardDescription>
        </div>
      </div>
    </CardHeader>
    <CardContent className="p-6">
      {children}
    </CardContent>
  </Card>
);

export default function SettingsPage() {
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get('/settings').then(r => r.data),
  });

  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('/users').then(r => r.data),
  });

  const { data: billingInfo } = useQuery({
    queryKey: ['billing-info'],
    queryFn: () => api.get('/settings/billing-info').then(r => r.data),
  });

  // [B] Trusted Devices — fetch per-staff device sessions
  const { data: allUsers = [] } = useQuery({
    queryKey: ['users', 'all'],
    queryFn: () => api.get('/users').then(r => r.data?.users || []),
  });

  // [D] Operational Costs
  const now = new Date();
  const [costsMonth, setCostsMonth] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const { data: costsData, refetch: refetchCosts } = useQuery({
    queryKey: ['costs', costsMonth],
    queryFn: () => api.get(`/settings/costs?month=${costsMonth.month}&year=${costsMonth.year}`).then(r => r.data),
  });
  const [costForm, setCostForm] = useState({ name: '', amount: 0, category: 'general', note: '' });
  const addCostMutation = useMutation({
    mutationFn: (data: any) => api.post('/settings/costs', data),
    onSuccess: () => { refetchCosts(); setCostForm({ name: '', amount: 0, category: 'general', note: '' }); toast.success('Đã thêm chi phí'); },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Lỗi thêm chi phí'),
  });
  const deleteCostMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/settings/costs/${id}`),
    onSuccess: () => { refetchCosts(); toast.success('Đã xóa chi phí'); },
  });

  const [showRenew, setShowRenew] = useState(false);

  const [form, setForm] = useState({
    businessName: '', phone: '', address: '',
    vatRate: 10, serviceCharge: 0,
    wifiIpWhitelist: '', timezone: 'Asia/Ho_Chi_Minh',
    currency: 'VND', primaryColor: '#7c3aed',
    lowStockNotify: true, orderSoundAlert: true,
    bankCode: '', bankAccountName: '', bankAccountNumber: '', qrTemplate: 'compact',
    attendanceExemptRoles: [] as string[],
    attendanceExemptUserIds: [] as string[],
  });

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: (data: any) => api.put('/settings', data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['settings'] }); toast.success('Đã lưu tất cả thay đổi'); },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Lỗi lưu cài đặt'),
  });

  if (isLoading) return <div className="flex justify-center py-24"><Loader2 className="w-10 h-10 animate-spin text-primary opacity-50" /></div>;

  return (
    <div className="space-y-8 pb-20 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black italic tracking-tighter uppercase text-white">Cài đặt hệ thống</h1>
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" />
            Cấu hình tham số vận hành cho toàn bộ doanh nghiệp
          </p>
        </div>
        <Button 
          onClick={() => saveMutation.mutate(form)} 
          isLoading={saveMutation.isPending} 
          className="h-14 px-8 font-black italic uppercase tracking-widest shadow-xl shadow-primary/20"
        >
          {!saveMutation.isPending && <Save className="w-5 h-5 mr-3" />}
          Lưu tất cả cài đặt
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Business info */}
        <Section 
          title="Hồ sơ doanh nghiệp" 
          description="Thông tin cơ bản hiển thị trên hóa đơn và QR portal"
          icon={Settings}
          color="bg-violet-500/10 text-violet-400"
        >
          <div className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Tên doanh nghiệp</label>
              <Input 
                value={form.businessName} 
                onChange={e => setForm(p => ({ ...p, businessName: e.target.value }))} 
                icon={<Settings className="w-4 h-4" />}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Số điện thoại liên hệ</label>
              <Input 
                value={form.phone} 
                onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} 
                icon={<Phone className="w-4 h-4" />}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Địa chỉ trụ sở</label>
              <div className="relative">
                <textarea 
                  className="w-full bg-white/5 border border-white/5 rounded-2xl p-4 pl-12 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all h-24 resize-none" 
                  value={form.address} 
                  onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                />
                <MapPin className="absolute left-4 top-4 w-4 h-4 text-muted-foreground" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Múi giờ</label>
                <select className="w-full h-11 bg-white/5 border border-white/10 rounded-xl text-sm px-4 outline-none text-white font-medium" value={form.timezone} onChange={e => setForm(p => ({ ...p, timezone: e.target.value }))}>
                  <option value="Asia/Ho_Chi_Minh" className="bg-slate-900">Việt Nam (GMT+7)</option>
                  <option value="Asia/Bangkok" className="bg-slate-900">Bangkok (GMT+7)</option>
                  <option value="Asia/Singapore" className="bg-slate-900">Singapore (GMT+8)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Tiền tệ</label>
                <select className="w-full h-11 bg-white/5 border border-white/10 rounded-xl text-sm px-4 outline-none text-white font-medium" value={form.currency} onChange={e => setForm(p => ({ ...p, currency: e.target.value }))}>
                  <option value="VND" className="bg-slate-900">VND - Đồng</option>
                  <option value="USD" className="bg-slate-900">USD - Dollar</option>
                </select>
              </div>
            </div>
          </div>
        </Section>

        {/* Financial settings */}
        <Section 
          title="Cấu hình tài chính" 
          description="Thiết lập thuế và phí phục vụ tự động"
          icon={Percent}
          color="bg-emerald-500/10 text-emerald-400"
        >
          <div className="space-y-6">
            <div className="bg-primary/5 border border-primary/20 p-5 rounded-2xl">
               <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                    <Percent className="w-4 h-4" />
                  </div>
                  <p className="text-sm font-bold text-white uppercase tracking-tighter">Thuế VAT (Giá trị gia tăng)</p>
               </div>
               <Input 
                type="number" 
                min={0} max={100} step={0.5} 
                className="h-14 text-2xl font-black italic"
                value={form.vatRate} 
                onChange={e => setForm(p => ({ ...p, vatRate: +e.target.value }))} 
               />
               <p className="text-[10px] text-muted-foreground mt-2 px-1">Áp dụng trực tiếp vào tổng bill khi thanh toán.</p>
            </div>

            <div className="bg-white/5 border border-white/5 p-5 rounded-2xl">
               <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/40">
                    <Percent className="w-4 h-4" />
                  </div>
                  <p className="text-sm font-bold text-white uppercase tracking-tighter">Phí phục vụ</p>
               </div>
               <Input 
                type="number" 
                min={0} max={50} step={0.5} 
                className="h-14 text-2xl font-black italic"
                value={form.serviceCharge} 
                onChange={e => setForm(p => ({ ...p, serviceCharge: +e.target.value }))} 
               />
            </div>
          </div>
        </Section>

        {/* Security */}
        <Section 
          title="Bảo mật WiFi nội bộ" 
          description="Giới hạn phạm vi điểm danh của nhân viên"
          icon={Shield}
          color="bg-rose-500/10 text-rose-400"
        >
          <div className="space-y-4">
            <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl flex items-start gap-4">
               <Shield className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
               <p className="text-xs text-amber-200/70 leading-relaxed font-medium">
                 Để đảm bảo nhân viên check-in đúng tại cơ sở, hãy liệt kê các địa chỉ IP WiFi nội bộ của bạn. Nhân viên không nằm trong danh sách sẽ bị từ chối điểm danh.
               </p>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">IP Whitelist (Mỗi dòng một IP)</label>
              <textarea
                className="w-full bg-white/5 border border-white/5 rounded-2xl p-4 font-mono text-sm text-primary placeholder:text-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all h-36 resize-none"
                placeholder={'192.168.1.1\n112.78.4.120'}
                value={form.wifiIpWhitelist}
                onChange={e => setForm(p => ({ ...p, wifiIpWhitelist: e.target.value }))}
              />
            </div>
          </div>
        </Section>

        {/* Payment QR Settings */}
        <Section 
          title="Thiết lập thanh toán (QR)" 
          description="Cấu hình tài khoản ngân hàng để nhận thanh toán qua QR"
          icon={QrCode}
          color="bg-sky-500/10 text-sky-400"
        >
          <div className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Ngân hàng (Mã ID - ví dụ: MB, VCB)</label>
              <Input 
                placeholder="Ví dụ: MB, VCB, ACB, TPB..."
                value={form.bankCode} 
                onChange={e => setForm(p => ({ ...p, bankCode: e.target.value }))} 
                icon={<Globe className="w-4 h-4" />}
              />
              <p className="text-[9px] text-muted-foreground mt-1">Xem danh sách mã ngân hàng tại vietqr.io</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Số tài khoản</label>
              <Input 
                placeholder="Nhập số tài khoản ngân hàng"
                value={form.bankAccountNumber} 
                onChange={e => setForm(p => ({ ...p, bankAccountNumber: e.target.value }))} 
                icon={<Shield className="w-4 h-4" />}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Tên chủ tài khoản</label>
              <Input 
                placeholder="Nhập tên chủ tài khoản (KHÔNG DẤU)"
                value={form.bankAccountName} 
                onChange={e => setForm(p => ({ ...p, bankAccountName: e.target.value }))} 
                icon={<User className="w-4 h-4" />}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Mẫu giao diện QR</label>
              <select 
                className="w-full h-11 bg-white/5 border border-white/10 rounded-xl text-sm px-4 outline-none text-white font-medium" 
                value={form.qrTemplate} 
                onChange={e => setForm(p => ({ ...p, qrTemplate: e.target.value }))}
              >
                <option value="compact" className="bg-slate-900">Mẫu gọn (Compact)</option>
                <option value="compact2" className="bg-slate-900">Mẫu gọn 2 (Compact 2)</option>
                <option value="qr_only" className="bg-slate-900">Chỉ mã QR (QR Only)</option>
                <option value="print" className="bg-slate-900">Mẫu in hóa đơn (Print)</option>
              </select>
            </div>
          </div>
        </Section>

        {/* Attendance settings */}
        <Section 
          title="Cấu hình Chấm công" 
          description="Thiết lập đối tượng được miễn điểm danh (vẫn tính đủ công)"
          icon={Clock}
          color="bg-amber-500/10 text-amber-400"
        >
          <div className="space-y-6">
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Miễn điểm danh theo chức vụ</label>
              <div className="grid grid-cols-2 gap-2">
                {['ADMIN', 'MANAGER', 'KITCHEN', 'STAFF'].map(role => {
                  const active = form.attendanceExemptRoles?.includes(role);
                  return (
                    <button
                      key={role}
                      onClick={() => {
                        const current = form.attendanceExemptRoles || [];
                        const next = active ? current.filter(r => r !== role) : [...current, role];
                        setForm(p => ({ ...p, attendanceExemptRoles: next }));
                      }}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border text-left transition-all",
                        active ? "bg-amber-500/10 border-amber-500/30 text-amber-400" : "bg-white/5 border-transparent text-white/40 hover:bg-white/10"
                      )}
                    >
                      <span className="text-xs font-bold uppercase">{role === 'ADMIN' ? 'Quản trị' : role === 'MANAGER' ? 'Quản lý' : role === 'KITCHEN' ? 'Bếp' : 'Nhân viên'}</span>
                      {active && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Miễn điểm danh theo cá nhân</label>
              <div className="max-h-48 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
                {usersData?.users?.map((u: any) => {
                  const active = form.attendanceExemptUserIds?.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      onClick={() => {
                        const current = form.attendanceExemptUserIds || [];
                        const next = active ? current.filter(id => id !== u.id) : [...current, u.id];
                        setForm(p => ({ ...p, attendanceExemptUserIds: next }));
                      }}
                      className={cn(
                        "w-full flex items-center justify-between p-2 rounded-lg transition-all text-left",
                        active ? "bg-amber-500/10 text-amber-400" : "hover:bg-white/5 text-white/40"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded bg-white/10 flex items-center justify-center text-[10px] font-bold">{u.fullName[0]}</div>
                        <span className="text-xs font-medium">{u.fullName}</span>
                      </div>
                      {active && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Section>

        {/* Appearance & Notifications */}
        <Section 
          title="Cá nhân hóa & Thông báo" 
          description="Tùy chỉnh trải nghiệm và âm thanh cảnh báo"
          icon={Palette}
          color="bg-blue-500/10 text-blue-400"
        >
          <div className="space-y-6">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Màu sắc chủ đạo hệ thống</label>
              <div className="flex items-center gap-3">
                <input type="color" className="w-16 h-11 rounded-xl cursor-pointer bg-white/5 border border-white/10 p-1" value={form.primaryColor} onChange={e => setForm(p => ({ ...p, primaryColor: e.target.value }))} />
                <Input className="flex-1 font-mono uppercase font-black" value={form.primaryColor} onChange={e => setForm(p => ({ ...p, primaryColor: e.target.value }))} />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/5">
              {[
                { key: 'lowStockNotify', label: 'Cảnh báo tồn kho', icon: Globe, desc: 'Thông báo khi hàng trong kho dưới mức tối thiểu' },
                { key: 'orderSoundAlert', label: 'Âm báo đơn hàng mới', icon: BellRing, desc: 'Phát âm thanh khi khách đặt món qua QR' },
              ].map(opt => (
                <div 
                  key={opt.key} 
                  className={cn(
                    "flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer group",
                    (form as any)[opt.key] ? "bg-primary/10 border-primary/20" : "bg-white/3 border-white/5 hover:bg-white/5"
                  )}
                  onClick={() => setForm(p => ({ ...p, [opt.key]: !(p as any)[opt.key] }))}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                      (form as any)[opt.key] ? "bg-primary text-white shadow-lg shadow-primary/20" : "bg-white/5 text-muted-foreground"
                    )}>
                      <opt.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white leading-tight">{opt.label}</p>
                      <p className="text-[10px] text-muted-foreground font-medium mt-1">{opt.desc}</p>
                    </div>
                  </div>
                  <div className={cn(
                    "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                    (form as any)[opt.key] ? "bg-primary border-primary scale-110" : "border-white/10"
                  )}>
                    {(form as any)[opt.key] && <Check className="w-3 h-3 text-white stroke-[4]" />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* [D] Chi phí phát sinh */}
        <Section
          title="Chi phí phát sinh"
          description="Theo dõi chi phí vận hành hằng tháng (thuê mặt bằng, điện nước, nguyên liệu...)"
          icon={TrendingDown}
          color="bg-rose-500/10 text-rose-400"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-xs">
              <button onClick={() => setCostsMonth(m => ({ ...m, month: m.month === 1 ? 12 : m.month - 1, year: m.month === 1 ? m.year - 1 : m.year }))} className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors">‹</button>
              <span className="font-bold text-white flex-1 text-center">Tháng {costsMonth.month}/{costsMonth.year}</span>
              <button onClick={() => setCostsMonth(m => ({ ...m, month: m.month === 12 ? 1 : m.month + 1, year: m.month === 12 ? m.year + 1 : m.year }))} className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors">›</button>
            </div>

            {/* Add Cost Form */}
            <div className="p-4 rounded-2xl bg-white/3 border border-white/10 space-y-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Thêm chi phí mới</p>
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Tên chi phí" value={costForm.name} onChange={e => setCostForm(p => ({ ...p, name: e.target.value }))} className="bg-white/5 border-white/10 h-10 text-sm" />
                <Input type="number" placeholder="Số tiền (VNĐ)" value={costForm.amount || ''} onChange={e => setCostForm(p => ({ ...p, amount: +e.target.value }))} className="bg-white/5 border-white/10 h-10 text-sm" />
              </div>
              <div className="flex gap-2">
                <select value={costForm.category} onChange={e => setCostForm(p => ({ ...p, category: e.target.value }))} className="flex-1 h-10 bg-white/5 border border-white/10 rounded-lg px-3 text-sm text-white outline-none">
                  <option value="general" className="bg-slate-900">Chung</option>
                  <option value="rent" className="bg-slate-900">Thuê mặt bằng</option>
                  <option value="utilities" className="bg-slate-900">Điện/Nước</option>
                  <option value="ingredients" className="bg-slate-900">Nguyên liệu</option>
                  <option value="equipment" className="bg-slate-900">Thiết bị</option>
                  <option value="marketing" className="bg-slate-900">Marketing</option>
                </select>
                <Button onClick={() => costForm.name && costForm.amount > 0 && addCostMutation.mutate(costForm)} isLoading={addCostMutation.isPending} className="h-10 px-4 gap-2">
                  <Plus className="w-4 h-4" /> Thêm
                </Button>
              </div>
            </div>

            {/* Total */}
            {costsData && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <span className="text-xs font-bold uppercase tracking-widest text-rose-400">Tổng chi phí tháng này</span>
                <span className="text-lg font-black text-rose-400">{new Intl.NumberFormat('vi-VN').format(costsData.total)}đ</span>
              </div>
            )}

            {/* Costs List */}
            <div className="space-y-2">
              {(costsData?.costs || []).length === 0 ? (
                <p className="text-sm text-center text-muted-foreground italic py-4">Chưa có chi phí nào trong tháng này</p>
              ) : (costsData?.costs || []).map((c: any) => (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-white/3 border border-white/5 hover:border-white/10 transition-all">
                  <div>
                    <p className="text-sm font-bold text-white">{c.name}</p>
                    <p className="text-[10px] text-muted-foreground">{c.category} · {new Date(c.createdAt).toLocaleDateString('vi-VN')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-black text-rose-400">{new Intl.NumberFormat('vi-VN').format(c.amount)}đ</span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-rose-400" onClick={() => deleteCostMutation.mutate(c.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* [B] Thiết bị tin cậy */}
        <Section
          title="Thiết bị tin cậy"
          description="Quản lý các thiết bị đã đăng nhập và thu hồi quyền truy cập"
          icon={Laptop}
          color="bg-cyan-500/10 text-cyan-400"
        >
          <div className="space-y-3">
            {allUsers.slice(0, 10).map((u: any) => (
              <DeviceRow key={u.id} userId={u.id} userName={u.fullName} />
            ))}
            {allUsers.length === 0 && (
              <p className="text-sm text-muted-foreground italic text-center py-6">Chưa có dữ liệu thiết bị</p>
            )}
          </div>
        </Section>
        
        {/* Billing Section */}
        {billingInfo && (
          <Section
            title="Gói cước & Dịch vụ"
            description="Thông tin đăng ký và gia hạn dịch vụ phần mềm"
            icon={Crown}
            color="bg-amber-500/10 text-amber-500"
          >
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-white/5 to-white/0 border border-white/10 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Gói hiện tại</p>
                  <p className="text-2xl font-black text-amber-400 mt-1 uppercase">{billingInfo.tenant.plan}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Hạn sử dụng</p>
                  <p className="text-lg font-bold text-white mt-1">
                    {billingInfo.tenant.serviceEndAt ? format(new Date(billingInfo.tenant.serviceEndAt), 'dd/MM/yyyy') : 'N/A'}
                  </p>
                </div>
              </div>
              <Button 
                className="w-full h-12 shadow-lg shadow-amber-500/20 bg-amber-500 hover:bg-amber-600 text-black font-black uppercase tracking-widest"
                onClick={() => setShowRenew(true)}
              >
                Gia hạn dịch vụ ngay
              </Button>
            </div>
          </Section>
        )}
      </div>

      {showRenew && billingInfo && (
        <RenewSubscriptionModal 
          billingInfo={billingInfo} 
          onClose={() => setShowRenew(false)} 
        />
      )}
    </div>
  );
}

function RenewSubscriptionModal({ billingInfo, onClose }: { billingInfo: any; onClose: () => void }) {
  const [months, setMonths] = useState(1);
  const planInfo = billingInfo.pricing[billingInfo.tenant.plan] || { price: 500000 };
  const totalAmount = planInfo.price * months;
  const bankConfig = billingInfo.pricing['BANK'] || { bankId: 'MB', accountNo: '123456789', accountName: 'FNB SAAS' };
  const transferContent = `admin${billingInfo.tenant.id.slice(-4).toUpperCase()}`;

  // VietQR generation
  const qrUrl = `https://img.vietqr.io/image/${bankConfig.bankId}-${bankConfig.accountNo}-compact2.png?amount=${totalAmount}&addInfo=${transferContent}&accountName=${encodeURIComponent(bankConfig.accountName)}`;

  const mutation = useMutation({
    mutationFn: () => api.post('/settings/billing/request-renewal', { months, amount: totalAmount }),
    onSuccess: () => {
      toast.success('Đã gửi yêu cầu xác nhận thanh toán!');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra')
  });

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <Card className="w-full max-w-xl border-white/10 shadow-2xl animate-fade-in flex flex-col max-h-[90vh]">
        <CardHeader className="pb-4 shrink-0 text-center border-b border-white/5">
          <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <QrCode className="w-8 h-8" />
          </div>
          <CardTitle className="text-2xl text-emerald-400">Thanh toán gia hạn</CardTitle>
          <CardDescription>Mở ứng dụng ngân hàng và quét mã VietQR bên dưới để tự động điền thông tin.</CardDescription>
        </CardHeader>
        <CardContent className="p-6 space-y-6 overflow-auto">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Số tháng gia hạn</label>
              <select 
                value={months} 
                onChange={(e) => setMonths(Number(e.target.value))} 
                className="w-full px-4 h-12 bg-white/5 border border-white/10 rounded-xl font-bold text-white outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
              >
                <option value="1" className="bg-slate-900">1 tháng ({(planInfo.price).toLocaleString()}đ)</option>
                <option value="3" className="bg-slate-900">3 tháng ({(planInfo.price * 3).toLocaleString()}đ)</option>
                <option value="6" className="bg-slate-900">6 tháng ({(planInfo.price * 6).toLocaleString()}đ)</option>
                <option value="12" className="bg-slate-900">1 năm ({(planInfo.price * 12).toLocaleString()}đ)</option>
              </select>
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row gap-6 items-center bg-white/5 rounded-2xl p-6 border border-emerald-500/20">
            <div className="bg-white p-2 rounded-xl shrink-0 shadow-xl shadow-emerald-500/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrUrl} alt="VietQR" className="w-48 h-48 object-cover rounded-lg" />
            </div>
            <div className="space-y-4 w-full text-sm">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Số tiền thanh toán</p>
                <p className="text-2xl font-black text-emerald-400">{totalAmount.toLocaleString()} VNĐ</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <p className="text-muted-foreground">Ngân hàng:</p>
                <p className="font-bold text-white text-right">{bankConfig.bankId}</p>
                
                <p className="text-muted-foreground">Số tài khoản:</p>
                <p className="font-bold text-white text-right font-mono">{bankConfig.accountNo}</p>
                
                <p className="text-muted-foreground">Chủ tài khoản:</p>
                <p className="font-bold text-white text-right">{bankConfig.accountName}</p>
                
                <p className="text-muted-foreground mt-2 pt-2 border-t border-white/10">Nội dung CK:</p>
                <p className="font-bold text-emerald-400 text-right mt-2 pt-2 border-t border-white/10 bg-emerald-500/10 rounded px-1">{transferContent}</p>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="border-t border-white/5 p-6 gap-3 shrink-0">
          <Button variant="ghost" onClick={onClose} className="flex-1">Hủy bỏ</Button>
          <Button 
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-500/20"
            onClick={() => mutation.mutate()}
            isLoading={mutation.isPending}
          >
            Đã chuyển khoản
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

// [B] DeviceRow — hiển thị thiết bị của từng user
function DeviceRow({ userId, userName }: { userId: string; userName: string }) {
  const [expanded, setExpanded] = useState(false);
  const qc = useQueryClient();
  const { data: devices = [], isLoading } = useQuery({
    queryKey: ['user-devices', userId],
    queryFn: () => api.get(`/users/${userId}/devices`).then(r => r.data),
    enabled: expanded,
  });
  const revokeMutation = useMutation({
    mutationFn: (deviceId: string) => api.delete(`/users/${userId}/devices/${deviceId}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['user-devices', userId] }); toast.success('Đã thu hồi thiết bị'); },
  });

  return (
    <div className="border border-white/5 rounded-xl overflow-hidden">
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center justify-between p-3 hover:bg-white/3 transition-colors text-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
            <User className="w-4 h-4 text-cyan-400" />
          </div>
          <span className="font-bold text-white">{userName}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          {devices.length > 0 && <span className="bg-white/5 px-2 py-0.5 rounded-full">{devices.length} thiết bị</span>}
          <span>{expanded ? '▲' : '▼'}</span>
        </div>
      </button>
      {expanded && (
        <div className="border-t border-white/5 divide-y divide-white/5">
          {isLoading ? (
            <div className="p-4 flex justify-center"><Loader2 className="w-4 h-4 animate-spin text-primary" /></div>
          ) : devices.length === 0 ? (
            <p className="p-4 text-xs text-muted-foreground italic text-center">Chưa có thiết bị nào đăng nhập</p>
          ) : devices.map((d: any) => (
            <div key={d.deviceId} className="flex items-center justify-between p-3 bg-white/2">
              <div>
                <p className="text-xs font-bold text-white">{d.deviceName || 'Thiết bị không tên'}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  IP: {d.ip || '—'} · {d.lastSeenAt ? new Date(d.lastSeenAt).toLocaleString('vi-VN') : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn('text-[9px] font-black uppercase px-2 py-0.5 rounded-full', d.status === 'TRUSTED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400')}>
                  {d.status === 'TRUSTED' ? 'Tin cậy' : 'Thu hồi'}
                </span>
                {d.status === 'TRUSTED' && (
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-rose-400" onClick={() => revokeMutation.mutate(d.deviceId)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
