'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { 
  Key, Plus, Trash2, Clock, CheckCircle, XCircle, 
  Loader2, Copy, RefreshCcw, Shield
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { cn } from '@/lib/utils';

const OTP_STATUS: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  VALID: { label: 'Còn hiệu lực', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', icon: CheckCircle },
  USED: { label: 'Đã dùng', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20', icon: CheckCircle },
  EXPIRED: { label: 'Hết hạn', color: 'text-rose-400', bg: 'bg-rose-500/10 border-rose-500/20', icon: XCircle },
};

const ROLE_OPTIONS = [
  { value: 'STAFF', label: 'Nhân viên' },
  { value: 'KITCHEN', label: 'Đầu bếp' },
  { value: 'MANAGER', label: 'Quản lý' },
  { value: 'OTHER', label: 'Khác' },
];

const PURPOSE_OPTIONS = [
  { value: 'login', label: 'Đăng nhập nhanh' },
  { value: 'reset', label: 'Đặt lại mật khẩu' },
  { value: 'register', label: 'Đăng ký tài khoản' },
];

export function OtpManager() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ targetRole: 'STAFF', purpose: 'login', note: '' });

  const { data: otps = [], isLoading } = useQuery({
    queryKey: ['users', 'otp', 'list'],
    queryFn: () => api.get('/users/otp/list').then(r => r.data),
    refetchInterval: 30000,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/users/otp/generate', data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['users', 'otp', 'list'] });
      setShowCreate(false);
      const code = res.data.code;
      navigator.clipboard?.writeText(code).catch(() => {});
      toast.success(`✅ Đã tạo mã OTP: ${code} (đã copy)`, { duration: 8000 });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Lỗi tạo OTP'),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/users/otp/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users', 'otp', 'list'] });
      toast.success('Đã hủy mã OTP');
    },
  });

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    toast.info(`Đã copy mã: ${code}`);
  };

  const validOtps = otps.filter((o: any) => o.status === 'VALID');
  const usedOtps = otps.filter((o: any) => o.status !== 'VALID');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black uppercase tracking-widest text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-primary" />
            OTP Nội bộ
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Tạo mã đăng nhập nhanh — tự hủy sau 15 phút hoặc khi dùng xong
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="gap-2 shadow-lg shadow-primary/20">
          <Plus className="w-4 h-4" /> Tạo mã OTP
        </Button>
      </div>

      {isLoading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary opacity-50" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Valid OTPs */}
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">
              Còn hiệu lực ({validOtps.length})
            </p>
            <div className="space-y-2">
              {validOtps.length === 0 ? (
                <div className="text-center py-8 opacity-30">
                  <Shield className="w-10 h-10 mx-auto mb-2" />
                  <p className="text-sm italic">Không có mã OTP nào đang hiệu lực</p>
                </div>
              ) : validOtps.map((otp: any) => (
                <OtpCard key={otp.id} otp={otp} onCopy={copyCode} onRevoke={(id: string) => revokeMutation.mutate(id)} revoking={revokeMutation.isPending} />
              ))}
            </div>
          </div>

          {/* Used/Expired OTPs */}
          {usedOtps.length > 0 && (
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">
                Đã dùng / Hết hạn ({usedOtps.length})
              </p>
              <div className="space-y-2 opacity-50">
                {usedOtps.slice(0, 5).map((otp: any) => (
                  <OtpCard key={otp.id} otp={otp} onCopy={copyCode} onRevoke={() => {}} revoking={false} readonly />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create OTP Modal */}
      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Tạo mã OTP nội bộ"
        description="Mã sẽ tự hủy sau 15 phút hoặc khi được sử dụng."
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowCreate(false)}>Hủy</Button>
            <Button onClick={() => createMutation.mutate(form)} isLoading={createMutation.isPending}>
              <Key className="w-4 h-4 mr-2" /> Tạo mã
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Vai trò đối tượng</label>
            <select
              value={form.targetRole}
              onChange={e => setForm({ ...form, targetRole: e.target.value })}
              className="w-full h-11 bg-white/5 border border-white/10 rounded-lg px-4 text-white outline-none focus:border-primary transition-colors"
            >
              {ROLE_OPTIONS.map(r => (
                <option key={r.value} value={r.value} className="bg-slate-900">{r.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Mục đích</label>
            <select
              value={form.purpose}
              onChange={e => setForm({ ...form, purpose: e.target.value })}
              className="w-full h-11 bg-white/5 border border-white/10 rounded-lg px-4 text-white outline-none focus:border-primary transition-colors"
            >
              {PURPOSE_OPTIONS.map(p => (
                <option key={p.value} value={p.value} className="bg-slate-900">{p.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Ghi chú (tùy chọn)</label>
            <input
              value={form.note}
              onChange={e => setForm({ ...form, note: e.target.value })}
              placeholder="VD: Cho nhân viên mới Nguyễn Văn A"
              className="w-full h-11 bg-white/5 border border-white/10 rounded-lg px-4 text-white outline-none focus:border-primary transition-colors"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

function OtpCard({ otp, onCopy, onRevoke, revoking, readonly }: any) {
  const cfg = OTP_STATUS[otp.status] || OTP_STATUS.EXPIRED;
  const Icon = cfg.icon;
  const expiresIn = otp.status === 'VALID' 
    ? Math.max(0, Math.ceil((new Date(otp.expiresAt).getTime() - Date.now()) / 60000))
    : null;

  return (
    <div className={cn(
      "flex items-center gap-4 p-4 rounded-2xl border",
      otp.status === 'VALID' ? "bg-white/3 border-white/10" : "bg-transparent border-transparent"
    )}>
      <div className="font-mono text-2xl font-black text-white tracking-[0.3em] select-all cursor-pointer" onClick={() => onCopy(otp.code)}>
        {otp.code}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <div className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-widest", cfg.bg, cfg.color)}>
            <Icon className="w-2.5 h-2.5" />
            {cfg.label}
          </div>
          <Badge variant="outline" className="text-[9px] border-white/10">
            {otp.targetRole}
          </Badge>
          <Badge variant="outline" className="text-[9px] border-white/10">
            {otp.purpose}
          </Badge>
        </div>
        <div className="flex items-center gap-3 mt-1">
          {expiresIn !== null && (
            <span className="text-[10px] text-amber-400 font-bold flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Hết hạn sau {expiresIn} phút
            </span>
          )}
          <span className="text-[10px] text-muted-foreground">
            Tạo bởi: {otp.createdBy?.fullName || '—'}
          </span>
        </div>
      </div>
      {!readonly && otp.status === 'VALID' && (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-white"
            onClick={() => onCopy(otp.code)}
          >
            <Copy className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-rose-400"
            onClick={() => onRevoke(otp.id)}
            disabled={revoking}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
