'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { cn, timeAgo } from '@/lib/utils';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { 
  Megaphone, Plus, Search, Loader2, User, 
  Trash2, Image as ImageIcon, Send, X, Users,
  Shield, ChefHat, Info
} from 'lucide-react';
import { Modal } from '@/components/ui/modal';

export default function AnnouncementsPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    imageUrl: '',
    targetRoles: [] as string[],
    scheduledAt: '',
  });

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ['announcements', 'all'],
    queryFn: () => api.get('/announcements/history').then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => {
      const payload = {
        ...data,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt).toISOString() : null,
      };
      return api.post('/announcements', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
      setShowCreate(false);
      setFormData({ title: '', content: '', imageUrl: '', targetRoles: [], scheduledAt: '' });
      toast.success('Đã lưu thông báo');
    },
    onError: () => toast.error('Không thể lưu thông báo'),
  });

  const canCreate = ['SYSTEM_OWNER', 'ADMIN', 'MANAGER'].includes(user?.role || '');

  const toggleRole = (role: string) => {
    setFormData(prev => ({
      ...prev,
      targetRoles: prev.targetRoles.includes(role)
        ? prev.targetRoles.filter(r => r !== role)
        : [...prev.targetRoles, role]
    }));
  };

  const roles = [
    { value: 'ADMIN', label: 'Quản trị', icon: Shield },
    { value: 'MANAGER', label: 'Quản lý', icon: Users },
    { value: 'STAFF', label: 'Nhân viên', icon: User },
    { value: 'KITCHEN', label: 'Bếp', icon: ChefHat },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Thông báo</h1>
          <p className="text-white/40 mt-1">Xem và quản lý các thông báo trong hệ thống.</p>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white px-6 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-violet-900/40 active:scale-95"
          >
            <Plus className="w-5 h-5" />
            Đăng thông báo mới
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6">
        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-violet-500" /></div>
        ) : announcements.length === 0 ? (
          <div className="glass rounded-3xl p-20 text-center">
            <Megaphone className="w-16 h-16 text-white/5 mx-auto mb-4" />
            <p className="text-white/20 font-bold">Chưa có thông báo nào</p>
          </div>
        ) : (
          announcements.map((ann: any) => (
            <motion.div
              key={ann.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-premium rounded-3xl overflow-hidden border border-white/5 group hover:border-violet-500/30 transition-all"
            >
              <div className="flex flex-col md:flex-row">
                {ann.imageUrl && (
                  <div className="md:w-64 h-48 md:h-auto overflow-hidden">
                    <img src={ann.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="Announcement" />
                  </div>
                )}
                <div className="flex-1 p-6 md:p-8">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-violet-600/20 flex items-center justify-center text-violet-400">
                        <Megaphone className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white tracking-tight">{ann.title}</h3>
                        <p className="text-white/30 text-xs">{timeAgo(ann.createdAt)} • Bởi {ann.sender?.fullName}</p>
                      </div>
                    </div>
                    {ann.isSystem && (
                      <span className="bg-amber-500/10 text-amber-500 text-[10px] font-black uppercase px-2 py-1 rounded-lg border border-amber-500/20">Hệ thống</span>
                    )}
                  </div>
                  <p className="text-white/70 leading-relaxed whitespace-pre-wrap mb-6">
                    {ann.content.split(/(@[\w\s]+)/g).map((part: string, i: number) => 
                      part.startsWith('@') ? <span key={i} className="text-red-500 font-bold">{part}</span> : part
                    )}
                  </p>
                  
                  {ann.targetRoles && ann.targetRoles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {ann.targetRoles.map((r: string) => (
                        <span key={r} className="bg-white/5 text-white/40 text-[10px] font-bold uppercase px-2 py-1 rounded-md border border-white/5">{r}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Đăng thông báo mới"
        description="Thông báo sẽ được hiển thị ngay lập tức tới các đối tượng được chọn."
      >
        <div className="space-y-6 pt-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-white/40 uppercase ml-1">Tiêu đề</label>
            <input 
              className="input-base w-full" 
              placeholder="Ví dụ: Lịch nghỉ lễ, Thay đổi menu..." 
              value={formData.title}
              onChange={e => setFormData({...formData, title: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-white/40 uppercase ml-1">Nội dung</label>
            <textarea 
              className="input-base w-full min-h-[120px] py-3 resize-none" 
              placeholder="Nhập nội dung thông báo. Dùng @Tên để tag người khác." 
              value={formData.content}
              onChange={e => setFormData({...formData, content: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-white/40 uppercase ml-1">Link ảnh (tùy chọn)</label>
            <div className="relative">
              <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
              <input 
                className="input-base w-full pl-10" 
                placeholder="https://image-url.com/..." 
                value={formData.imageUrl}
                onChange={e => setFormData({...formData, imageUrl: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-white/40 uppercase ml-1">Hẹn giờ gửi (tùy chọn)</label>
            <input 
              type="datetime-local"
              className="input-base w-full [color-scheme:dark]" 
              value={formData.scheduledAt}
              onChange={e => setFormData({...formData, scheduledAt: e.target.value})}
            />
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-white/40 uppercase ml-1">Đối tượng nhận thông báo</label>
            <div className="grid grid-cols-2 gap-2">
              {roles.map(role => {
                const Icon = role.icon;
                const active = formData.targetRoles.includes(role.value);
                return (
                  <button
                    key={role.value}
                    onClick={() => toggleRole(role.value)}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-2xl border transition-all text-left",
                      active ? "bg-violet-600/20 border-violet-500/50 text-white" : "bg-white/5 border-transparent text-white/40 hover:bg-white/10"
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase">{role.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-white/20 flex items-center gap-1 ml-1"><Info className="w-3 h-3" /> Nếu không chọn, thông báo sẽ gửi tới tất cả.</p>
          </div>

          <button
            onClick={() => createMutation.mutate(formData)}
            disabled={!formData.title || !formData.content || createMutation.isPending}
            className={cn(
              "w-full py-4 rounded-2xl font-bold transition-all shadow-lg flex items-center justify-center gap-2",
              (formData.title && formData.content) ? "bg-violet-600 hover:bg-violet-500 text-white shadow-violet-900/40" : "bg-white/5 text-white/10"
            )}
          >
            {createMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            {createMutation.isPending 
              ? 'Đang lưu...' 
              : formData.scheduledAt 
                ? 'Lên lịch gửi' 
                : 'Đăng ngay'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
