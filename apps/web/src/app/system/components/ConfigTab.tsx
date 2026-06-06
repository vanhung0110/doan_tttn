'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Loader2, Save, Settings, Plus, Trash2, Edit, Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  price: number;
  description: string;
  hasAiChatbot: boolean;
  hasAiDocuMind: boolean;
  hasMiniApp: boolean;
  maxTables: number;
  isActive: boolean;
}

export function ConfigTab() {
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<SubscriptionPlan>>({});

  const { data: plans = [], isLoading } = useQuery<SubscriptionPlan[]>({
    queryKey: ['plans'],
    queryFn: () => api.get('/plans').then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<SubscriptionPlan>) => api.post('/plans', data),
    onSuccess: () => {
      toast.success('Thêm gói dịch vụ thành công');
      qc.invalidateQueries({ queryKey: ['plans'] });
      setEditingId(null);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: Partial<SubscriptionPlan> }) => api.put(`/plans/${id}`, data),
    onSuccess: () => {
      toast.success('Cập nhật gói thành công');
      qc.invalidateQueries({ queryKey: ['plans'] });
      setEditingId(null);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra')
  });

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>;
  }

  const handleEdit = (plan: SubscriptionPlan) => {
    setEditingId(plan.id);
    setFormData(plan);
  };

  const handleAddNew = () => {
    setEditingId('new');
    setFormData({
      code: '', name: '', price: 0, description: '', 
      maxTables: 50, hasAiChatbot: false, hasAiDocuMind: false, hasMiniApp: false, isActive: true
    });
  };

  const handleSave = () => {
    if (!formData.code || !formData.name) {
      return toast.error('Vui lòng nhập mã và tên gói');
    }
    if (editingId === 'new') {
      createMutation.mutate(formData);
    } else if (editingId) {
      updateMutation.mutate({ id: editingId, data: formData });
    }
  };

  return (
    <Card className="border-white/5 bg-card/40 backdrop-blur-sm max-w-5xl mx-auto">
      <CardHeader className="border-b border-white/5 p-6 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-xl flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-400" />
            Quản lý Gói Dịch vụ Động
          </CardTitle>
          <CardDescription>Tạo và tùy biến các gói cước bán cho nhà hàng</CardDescription>
        </div>
        <Button onClick={handleAddNew} className="bg-indigo-600 hover:bg-indigo-700 text-white">
          <Plus className="w-4 h-4 mr-2" /> Thêm Gói Mới
        </Button>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        
        {editingId && (
          <div className="p-6 bg-white/5 border border-indigo-500/30 rounded-xl space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-white">
              {editingId === 'new' ? 'Thêm gói dịch vụ mới' : 'Chỉnh sửa gói dịch vụ'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase">Mã gói (Code)</label>
                <Input value={formData.code} onChange={e => setFormData({...formData, code: e.target.value.toUpperCase()})} placeholder="VD: PREMIUM_2026" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase">Tên hiển thị</label>
                <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="VD: Gói Đỉnh Cao" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase">Giá tiền (VNĐ/tháng)</label>
                <Input type="number" value={formData.price} onChange={e => setFormData({...formData, price: Number(e.target.value)})} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase">Giới hạn Bàn</label>
                <Input type="number" value={formData.maxTables} onChange={e => setFormData({...formData, maxTables: Number(e.target.value)})} />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-muted-foreground uppercase">Mô tả gói</label>
                <Input value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Mô tả ngắn gọn về gói dịch vụ..." />
              </div>
            </div>
            
            <div className="space-y-3 pt-4 border-t border-white/10">
              <label className="text-xs font-bold text-muted-foreground uppercase">Tính năng nâng cao (AI & CRM)</label>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer bg-black/40 p-3 rounded-lg border border-white/5 hover:border-indigo-500/50 transition-colors">
                  <input type="checkbox" checked={formData.hasAiChatbot} onChange={e => setFormData({...formData, hasAiChatbot: e.target.checked})} className="rounded text-indigo-600 focus:ring-indigo-500" />
                  <span className="text-sm font-semibold text-white">Trợ lý AI Chatbot</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer bg-black/40 p-3 rounded-lg border border-white/5 hover:border-indigo-500/50 transition-colors">
                  <input type="checkbox" checked={formData.hasAiDocuMind} onChange={e => setFormData({...formData, hasAiDocuMind: e.target.checked})} className="rounded text-indigo-600 focus:ring-indigo-500" />
                  <span className="text-sm font-semibold text-white">AI DocuMind (Đọc tài liệu)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer bg-black/40 p-3 rounded-lg border border-white/5 hover:border-indigo-500/50 transition-colors">
                  <input type="checkbox" checked={formData.hasMiniApp} onChange={e => setFormData({...formData, hasMiniApp: e.target.checked})} className="rounded text-indigo-600 focus:ring-indigo-500" />
                  <span className="text-sm font-semibold text-white">Zalo/Tele Mini App</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="ghost" onClick={() => setEditingId(null)}>Hủy</Button>
              <Button onClick={handleSave} className="bg-indigo-600 hover:bg-indigo-700">Lưu Gói Dịch Vụ</Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map(plan => (
            <div key={plan.id} className="p-5 rounded-2xl bg-white/5 border border-white/10 relative group">
              <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button size="icon" variant="ghost" onClick={() => handleEdit(plan)} className="h-8 w-8 hover:bg-white/10">
                  <Edit className="w-4 h-4" />
                </Button>
              </div>
              <div className="mb-4">
                <span className="px-2.5 py-1 rounded-md bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-widest">
                  {plan.code}
                </span>
              </div>
              <h4 className="text-xl font-bold text-white mb-1">{plan.name}</h4>
              <p className="text-2xl font-black text-indigo-400 mb-4">{plan.price.toLocaleString('vi-VN')}đ<span className="text-sm text-muted-foreground font-normal">/tháng</span></p>
              
              <ul className="space-y-2 mb-6">
                <li className="flex items-center gap-2 text-sm text-white/70">
                  <Check className="w-4 h-4 text-emerald-500" /> Tối đa {plan.maxTables} Bàn
                </li>
                {plan.hasAiChatbot && (
                  <li className="flex items-center gap-2 text-sm text-white/70"><Check className="w-4 h-4 text-emerald-500" /> Trợ lý AI Chatbot</li>
                )}
                {plan.hasAiDocuMind && (
                  <li className="flex items-center gap-2 text-sm text-white/70"><Check className="w-4 h-4 text-emerald-500" /> AI DocuMind</li>
                )}
                {plan.hasMiniApp && (
                  <li className="flex items-center gap-2 text-sm text-white/70"><Check className="w-4 h-4 text-emerald-500" /> Zalo/Telegram Mini App</li>
                )}
              </ul>
              <div className="text-xs text-white/40 italic">{plan.description}</div>
            </div>
          ))}
        </div>

      </CardContent>
    </Card>
  );
}
