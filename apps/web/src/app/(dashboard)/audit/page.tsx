'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { 
  History, Search, Filter, Shield, User as UserIcon, 
  Clock, Globe, Layout, ChevronLeft, ChevronRight,
  FileJson, Eye, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Modal } from '@/components/ui/modal';

const ACTION_COLORS: Record<string, string> = {
  LOGIN: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  LOGOUT: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
  CREATE: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  UPDATE: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  DELETE: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
  VIEW: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20',
  APPROVE: 'bg-teal-500/10 text-teal-500 border-teal-500/20',
  REJECT: 'bg-pink-500/10 text-pink-500 border-pink-500/20',
};

export default function AuditPage() {
  const { user } = useAuthStore();
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [selectedLog, setSelectedLog] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, action],
    queryFn: () => api.get('/audit', { params: { page, limit: 50, action } }).then(r => r.data),
  });

  const logs = data?.logs || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 50);

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black italic text-white tracking-tight uppercase">Nhật ký hoạt động</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {user?.role === 'SYSTEM_OWNER' 
              ? 'Giám sát toàn bộ hoạt động trên toàn hệ thống SaaS' 
              : 'Theo dõi lịch sử thao tác của nhân viên trong doanh nghiệp'}
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="px-4 py-2 border-primary/20 bg-primary/5 text-primary font-bold">
            {total.toLocaleString()} Bản ghi
          </Badge>
        </div>
      </div>

      <Card className="border-white/5 bg-card/40">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Input 
              placeholder="Tìm kiếm hành động, người dùng..." 
              className="bg-white/5 border-none h-11"
              icon={<Search className="w-4 h-4 text-muted-foreground" />}
            />
          </div>
          <div className="flex gap-2">
            <select 
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="h-11 bg-white/5 border border-white/10 rounded-xl px-4 text-sm font-bold uppercase outline-none focus:ring-2 focus:ring-primary/50 text-white"
            >
              <option value="" className="bg-slate-900">Tất cả hành động</option>
              <option value="LOGIN" className="bg-slate-900">Đăng nhập</option>
              <option value="CREATE" className="bg-slate-900">Tạo mới</option>
              <option value="UPDATE" className="bg-slate-900">Cập nhật</option>
              <option value="DELETE" className="bg-slate-900">Xóa</option>
              <option value="APPROVE" className="bg-slate-900">Phê duyệt</option>
            </select>
            <Button variant="secondary" className="h-11 gap-2">
              <Filter className="w-4 h-4" /> Lọc nâng cao
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="bg-card/30 border border-white/5 rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="px-6 py-4">Thời gian</th>
                <th className="px-6 py-4">Người dùng</th>
                <th className="px-6 py-4">Hành động</th>
                <th className="px-6 py-4">Đối tượng</th>
                <th className="px-6 py-4">IP / Thiết bị</th>
                <th className="px-6 py-4 text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-20 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary opacity-50" />
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-20 text-center text-muted-foreground italic font-medium">
                    Không tìm thấy bản ghi nào
                  </td>
                </tr>
              ) : logs.map((log: any) => (
                <tr key={log.id} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-white font-bold">{format(new Date(log.createdAt), 'HH:mm:ss')}</span>
                      <span className="text-[10px] text-muted-foreground">{format(new Date(log.createdAt), 'dd/MM/yyyy')}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center border border-white/5">
                        <UserIcon className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-white font-bold leading-tight">{log.user?.fullName || 'Hệ thống'}</span>
                        <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter">{log.userRole || 'SYSTEM'}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge className={cn("font-black italic text-[9px] uppercase px-2 py-0.5 border", ACTION_COLORS[log.action])}>
                      {log.action}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-white font-medium">{log.entity}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">{log.entityId?.slice(-8) || '-'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground">
                      <Globe className="w-3 h-3" />
                      {log.ip || 'Local'}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 hover:bg-primary/10 hover:text-primary transition-colors"
                      onClick={() => setSelectedLog(log)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-white/5 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Hiển thị <span className="text-white font-bold">{(page-1)*50 + 1}</span> - <span className="text-white font-bold">{Math.min(page*50, total)}</span> trong <span className="text-white font-bold">{total}</span> kết quả
            </p>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                disabled={page === totalPages}
                onClick={() => setPage(p => p + 1)}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Log Detail Modal */}
      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title="Chi tiết bản ghi nhật ký"
        description={`${selectedLog?.action} trên ${selectedLog?.entity} lúc ${selectedLog && format(new Date(selectedLog.createdAt), 'HH:mm:ss dd/MM/yyyy')}`}
      >
        <div className="space-y-6 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
              <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">Người thực hiện</p>
              <p className="text-sm font-bold text-white">{selectedLog?.user?.fullName || 'Hệ thống'}</p>
              <p className="text-[9px] text-primary font-bold uppercase">{selectedLog?.userRole}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
              <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">Thiết bị / IP</p>
              <p className="text-sm font-bold text-white font-mono">{selectedLog?.ip || 'Local'}</p>
              <p className="text-[9px] text-muted-foreground truncate" title={selectedLog?.userAgent}>{selectedLog?.userAgent || 'Browser Agent'}</p>
            </div>
          </div>

          <div className="space-y-3">
             <div className="flex items-center gap-2">
               <FileJson className="w-4 h-4 text-primary" />
               <span className="text-xs font-bold uppercase tracking-widest text-white">Dữ liệu thay đổi</span>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase ml-1">Dữ liệu cũ</p>
                  <pre className="p-4 rounded-xl bg-slate-950 border border-white/5 text-[10px] font-mono text-slate-400 overflow-auto max-h-48 custom-scrollbar">
                    {selectedLog?.oldData ? JSON.stringify(selectedLog.oldData, null, 2) : 'N/A'}
                  </pre>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-emerald-500 uppercase ml-1">Dữ liệu mới</p>
                  <pre className="p-4 rounded-xl bg-slate-950 border border-emerald-500/10 text-[10px] font-mono text-emerald-400/80 overflow-auto max-h-48 custom-scrollbar">
                    {selectedLog?.newData ? JSON.stringify(selectedLog.newData, null, 2) : 'N/A'}
                  </pre>
                </div>
             </div>
          </div>

          <div className="flex justify-end">
            <Button variant="secondary" onClick={() => setSelectedLog(null)} className="h-12 px-8 font-bold uppercase">Đóng</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
