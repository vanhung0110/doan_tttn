'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { 
  Users, Search, Plus, Mail, Phone, 
  Shield, UserPlus, MoreVertical, Edit, 
  Trash2, Loader2, UserCheck, UserX,
  Clock, Award, Star
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { OtpManager } from '@/components/staff/OtpManager';
import { Key } from 'lucide-react';

interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: 'ADMIN' | 'MANAGER' | 'STAFF' | 'KITCHEN';
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

const ROLE_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  SYSTEM_OWNER: { label: 'Chủ hệ thống', bg: 'bg-indigo-500/10', color: 'text-indigo-500' },
  ADMIN: { label: 'Quản trị', bg: 'bg-rose-500/10', color: 'text-rose-500' },
  MANAGER: { label: 'Quản lý', bg: 'bg-violet-500/10', color: 'text-violet-500' },
  STAFF: { label: 'Nhân viên', bg: 'bg-emerald-500/10', color: 'text-emerald-500' },
  KITCHEN: { label: 'Đầu bếp', bg: 'bg-amber-500/10', color: 'text-amber-500' },
  OTHER: { label: 'Khác', bg: 'bg-slate-500/10', color: 'text-slate-500' },
};

export default function StaffPage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const [search, setSearch] = useState('');
  const [staffTab, setStaffTab] = useState<'list' | 'otp'>('list');
  const [showAdd, setShowAdd] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState({ 
    fullName: '', 
    email: '', 
    phone: '', 
    role: (user?.role === 'SYSTEM_OWNER' ? 'ADMIN' : user?.role === 'ADMIN' ? 'MANAGER' : 'STAFF') as any, 
    tempPassword: '' 
  });

  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('/users').then(r => r.data),
  });

  const users = usersData?.users || [];

  const filteredUsers = users.filter((u: any) => 
    u.fullName.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      if (editingUser) return api.put(`/users/${editingUser.id}`, data);
      return api.post('/users', data);
    },
    onSuccess: (res: any) => {
      qc.invalidateQueries({ queryKey: ['users'] });
      setShowAdd(false);
      setEditingUser(null);
      setForm({ fullName: '', email: '', phone: '', role: 'STAFF', tempPassword: '' });
      
      const generatedPass = res?.data?.tempPassword;
      if (generatedPass) {
        toast.success(`Thêm thành công! Mật khẩu là: ${generatedPass}`, { duration: 10000 });
      } else {
        toast.success(editingUser ? 'Cập nhật thành công' : 'Thêm nhân viên thành công');
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/users/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      toast.success('Xóa nhân viên thành công');
    },
  });

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Đội ngũ Nhân viên</h1>
          <p className="text-sm text-muted-foreground mt-1">Quản lý phân quyền và thông tin nhân sự trong hệ thống</p>
        </div>
        <div className="flex gap-2">
          {staffTab === 'list' && (
            <Button onClick={() => setShowAdd(true)} className="gap-2 shadow-lg shadow-primary/20">
              <UserPlus className="w-4 h-4" /> Thêm nhân viên mới
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      {user?.role === 'ADMIN' && (
        <div className="flex gap-1 bg-white/5 p-1 rounded-2xl w-fit">
          {[{ key: 'list', label: 'Nhân sự', icon: Users }, { key: 'otp', label: 'Mã OTP', icon: Key }].map(t => (
            <button
              key={t.key}
              onClick={() => setStaffTab(t.key as any)}
              className={cn(
                'flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold uppercase tracking-widest transition-all',
                staffTab === t.key ? 'bg-card text-primary shadow-lg border border-white/5' : 'text-muted-foreground hover:text-white'
              )}
            >
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </div>
      )}

      {/* OTP Tab */}
      {staffTab === 'otp' && user?.role === 'ADMIN' && (
        <div className="py-4">
          <OtpManager />
        </div>
      )}

      {/* Staff List Tab */}
      {staffTab === 'list' && (
        <>
          {/* Toolbar */}
          <Card className="border-white/5 bg-card/40">
            <CardContent className="p-4 flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Input 
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Tìm theo tên hoặc email..."
                  className="bg-white/5 border-none h-11"
                  icon={<Search className="w-4 h-4" />}
                />
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" className="h-11 px-6 font-bold text-xs uppercase tracking-widest">Tất cả</Button>
                <Button variant="ghost" className="h-11 px-6 font-bold text-xs uppercase tracking-widest">Đang làm việc</Button>
          </div>
        </CardContent>
      </Card>

      {/* Staff Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-[200px] rounded-2xl bg-white/5 animate-pulse border border-white/5" />
          ))}
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 opacity-20">
          <Users className="w-16 h-16 mb-4" />
          <p className="text-lg italic font-medium">Không tìm thấy nhân viên nào</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredUsers.map((u: any) => {
            if (!u) return null;
            const currentRoleConfig = ROLE_CONFIG[u.role as keyof typeof ROLE_CONFIG] || ROLE_CONFIG.STAFF;
            const bgClass = currentRoleConfig?.bg || 'bg-slate-500/10';
            const colorClass = currentRoleConfig?.color || 'text-slate-500';
            const labelText = currentRoleConfig?.label || u.role || 'Nhân viên';

            return (
              <Card key={u.id} className="group border-white/5 hover:border-white/10 transition-all hover:translate-y-[-4px] relative">
                <CardContent className="p-0">
                  {/* Card Header Color Stripe */}
                  <div className={cn("h-1.5 w-full rounded-t-2xl", bgClass.replace('/10', ''))} />
                  
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-white/10 to-white/5 border border-white/10 flex items-center justify-center text-xl font-black text-white group-hover:border-primary/50 transition-colors">
                          {u.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-white text-lg truncate leading-tight">{u.fullName}</h3>
                          <div className={cn("inline-flex items-center mt-1 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest", bgClass, colorClass)}>
                            {labelText}
                          </div>
                        </div>
                      </div>
                      
                      <div className="relative">
                        <button 
                          className={cn(
                            "h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-white hover:bg-white/5 transition-all", 
                            activeMenuId === u.id && "bg-white/10 text-white"
                          )}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setActiveMenuId(activeMenuId === u.id ? null : u.id);
                          }}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        
                        {activeMenuId === u.id && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setActiveMenuId(null)} />
                            <div className="absolute right-0 top-full mt-1 w-48 bg-[#0f172a] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in duration-200">
                              <button 
                                onClick={() => {
                                  setEditingUser(u as any);
                                  setForm({
                                    fullName: u.fullName,
                                    email: u.email,
                                    phone: u.phone || '',
                                    role: u.role,
                                    tempPassword: '',
                                  });
                                  setShowAdd(true);
                                  setActiveMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-4 py-3 text-xs font-bold text-white hover:bg-white/5 transition-colors"
                              >
                                <Edit className="w-4 h-4 text-primary" /> Chỉnh sửa
                              </button>
                              <button 
                                onClick={() => {
                                  const newStatus = !u.isActive;
                                  if (confirm(`Xác nhận đánh dấu nhân viên này là ${newStatus ? 'đang làm việc' : 'đã nghỉ'}?`)) {
                                    api.patch(`/users/${u.id}`, { isActive: newStatus }).then(() => {
                                      qc.invalidateQueries({ queryKey: ['users'] });
                                      toast.success(`Đã cập nhật trạng thái`);
                                    });
                                  }
                                  setActiveMenuId(null);
                                }}
                                className={cn(
                                  "w-full flex items-center gap-2 px-4 py-3 text-xs font-bold hover:bg-white/5 transition-colors",
                                  u.isActive ? "text-rose-400" : "text-emerald-400"
                                )}
                              >
                                <UserCheck className="w-4 h-4" /> {u.isActive ? 'Đánh dấu đã nghỉ' : 'Kích hoạt lại'}
                              </button>
                              <button 
                                onClick={() => {
                                  if (confirm('Khóa tài khoản này?')) {
                                    api.patch(`/users/${u.id}/lock`, { lock: true }).then(() => {
                                      qc.invalidateQueries({ queryKey: ['users'] });
                                      toast.success('Đã khóa tài khoản');
                                    });
                                  }
                                  setActiveMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-4 py-3 text-xs font-bold text-amber-500 hover:bg-white/5 transition-colors"
                              >
                                <Shield className="w-4 h-4" /> Khóa tài khoản
                              </button>
                              <div className="h-px bg-white/5" />
                              <button 
                                onClick={() => {
                                  if (window.confirm('Bạn có chắc muốn xóa nhân viên này?')) {
                                    deleteMutation.mutate(u.id);
                                  }
                                  setActiveMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-4 py-3 text-xs font-bold text-rose-500 hover:bg-white/5 transition-colors"
                              >
                                <UserX className="w-4 h-4" /> Xóa nhân viên
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5 mb-6">
                      <div className="flex items-center gap-3 text-white/50 group-hover:text-white/80 transition-colors">
                        <Mail className="w-4 h-4" />
                        <span className="text-xs truncate font-medium">{u.email}</span>
                      </div>
                      <div className="flex items-center gap-3 text-white/50 group-hover:text-white/80 transition-colors">
                        <Phone className="w-4 h-4" />
                        <span className="text-xs font-medium">{u.phone || 'Chưa cập nhật'}</span>
                      </div>
                      <div className="flex items-center gap-3 text-white/50 group-hover:text-white/80 transition-colors">
                        <Clock className="w-4 h-4" />
                        <span className="text-[10px] font-bold uppercase tracking-tighter">Tham gia: {new Date(u.createdAt).toLocaleDateString('vi-VN')}</span>
                      </div>
                      {/* [H] Thâm niên */}
                      {(() => {
                        const startDate = u.startDate || u.createdAt;
                        const diffMs = Date.now() - new Date(startDate).getTime();
                        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                        const years = Math.floor(diffDays / 365);
                        const months = Math.floor((diffDays % 365) / 30);
                        const label = years > 0 ? `${years} năm ${months} tháng` : months > 0 ? `${months} tháng` : `${diffDays} ngày`;
                        const color = years >= 1 ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' : months >= 6 ? 'text-blue-400 bg-blue-500/10 border-blue-500/20' : 'text-muted-foreground bg-white/5 border-white/10';
                        return (
                          <div className={cn("inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[9px] font-black uppercase tracking-widest", color)}>
                            <Award className="w-3 h-3" />
                            Thâm niên: {label}
                          </div>
                        );
                      })()}
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-white/5">
                      <div className="flex items-center gap-2">
                        <div className={cn("w-2 h-2 rounded-full", u.isActive ? "bg-emerald-500 animate-pulse" : "bg-rose-500")} />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{u.isActive ? 'Đang hoạt động' : 'Đã nghỉ'}</span>
                      </div>
                      <div className="text-[9px] font-black uppercase tracking-widest text-white/20">
                        ID: {u.id.slice(-6).toUpperCase()}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={showAdd}
        onClose={() => { setShowAdd(false); setEditingUser(null); setForm({ fullName: '', email: '', phone: '', role: 'STAFF', tempPassword: '' }); }}
        title={editingUser ? "Chỉnh sửa nhân viên" : "Thêm nhân viên mới"}
        description="Thông tin nhân sự sẽ được bảo mật và phân quyền theo chức vụ."
        footer={
          <>
            <Button variant="ghost" onClick={() => { setShowAdd(false); setEditingUser(null); }}>Hủy</Button>
            <Button onClick={() => saveMutation.mutate(form)} isLoading={saveMutation.isPending}>
              {editingUser ? "Lưu thay đổi" : "Thêm mới"}
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Họ và tên</label>
            <Input 
              value={form.fullName}
              onChange={e => setForm({ ...form, fullName: e.target.value })}
              placeholder="Nguyễn Văn A"
              className="bg-white/5 border-white/10"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Email</label>
              <Input 
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="email@vidu.com"
                className="bg-white/5 border-white/10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Số điện thoại</label>
              <Input 
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                placeholder="0912xxxxxx"
                className="bg-white/5 border-white/10"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Chức vụ</label>
            <select 
              value={form.role}
              onChange={e => setForm({ ...form, role: e.target.value as any })}
              className="w-full h-11 bg-white/5 border border-white/10 rounded-lg px-4 text-white outline-none focus:border-primary transition-colors appearance-none"
            >
              {user?.role === 'SYSTEM_OWNER' && (
                <option value="ADMIN" className="bg-slate-900">Quản trị viên</option>
              )}
              {(user?.role === 'ADMIN' || user?.role === 'SYSTEM_OWNER') && (
                <option value="MANAGER" className="bg-slate-900">Quản lý</option>
              )}
              <option value="KITCHEN" className="bg-slate-900">Đầu bếp</option>
              <option value="STAFF" className="bg-slate-900">Nhân viên</option>
              <option value="OTHER" className="bg-slate-900">Khác</option>
            </select>
          </div>
          {!editingUser && (
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Mật khẩu (Tùy chọn)</label>
              <Input 
                value={form.tempPassword}
                onChange={e => setForm({ ...form, tempPassword: e.target.value })}
                placeholder="Để trống sẽ tự động tạo"
                className="bg-white/5 border-white/10"
              />
            </div>
          )}
        </div>
      </Modal>
      </>
    )}
    </div>
  );
}
