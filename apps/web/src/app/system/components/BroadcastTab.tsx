'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Send, BellRing } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export function BroadcastTab() {
  const [form, setForm] = useState({ title: '', message: '', targetTenantId: '' });

  const { data: tenantsData } = useQuery<{ tenants: any[] }>({
    queryKey: ['tenants', '', ''],
    queryFn: () => api.get('/tenants', { params: { limit: 100 } }).then(r => r.data),
  });

  const mutation = useMutation({
    mutationFn: (data: typeof form) => api.post('/system/notifications/broadcast', data),
    onSuccess: () => {
      toast.success('Gửi thông báo thành công');
      setForm({ title: '', message: '', targetTenantId: '' });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra')
  });

  const tenants = tenantsData?.tenants || [];

  return (
    <Card className="border-white/5 bg-card/40 backdrop-blur-sm max-w-2xl mx-auto">
      <CardHeader className="border-b border-white/5 p-6">
        <CardTitle className="text-xl flex items-center gap-2">
          <BellRing className="w-5 h-5 text-rose-400" />
          Gửi thông báo hệ thống
        </CardTitle>
        <CardDescription>Gửi thông báo Broadcast đến tất cả các tài khoản Admin hoặc một doanh nghiệp cụ thể.</CardDescription>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Tiêu đề thông báo</label>
          <Input 
            value={form.title} 
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))} 
            placeholder="VD: Bảo trì hệ thống đêm nay" 
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Đối tượng nhận</label>
          <select 
            value={form.targetTenantId} 
            onChange={e => setForm(f => ({ ...f, targetTenantId: e.target.value }))} 
            className="w-full px-4 h-11 bg-white/5 border border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          >
            <option value="" className="bg-slate-900">Tất cả doanh nghiệp</option>
            {tenants.map(t => (
              <option key={t.id} value={t.id} className="bg-slate-900">{t.name}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Nội dung chi tiết</label>
          <textarea 
            value={form.message} 
            onChange={e => setForm(f => ({ ...f, message: e.target.value }))} 
            placeholder="Nhập nội dung thông báo..."
            className="w-full min-h-[120px] p-4 bg-white/5 border border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-y"
          />
        </div>
      </CardContent>
      <CardFooter className="border-t border-white/5 p-6 flex justify-end">
        <Button 
          onClick={() => mutation.mutate(form)} 
          isLoading={mutation.isPending}
          disabled={!form.title || !form.message}
          className="shadow-lg shadow-rose-500/20 bg-rose-600 hover:bg-rose-700 text-white"
        >
          <Send className="w-4 h-4 mr-2" /> Gửi thông báo
        </Button>
      </CardFooter>
    </Card>
  );
}
