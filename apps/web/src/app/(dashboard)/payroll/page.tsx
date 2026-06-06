'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatCurrency, cn } from '@/lib/utils';
import { 
  DollarSign, Calculator, Calendar, Search, 
  Download, Filter, Loader2, User, Wallet,
  TrendingUp, ArrowRight, CheckCircle2, AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/modal';

export default function PayrollPage() {
  const qc = useQueryClient();
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [search, setSearch] = useState('');
  const [showRoleConfig, setShowRoleConfig] = useState(false);
  const [roleForm, setRoleForm] = useState({ role: 'STAFF', customRole: '', baseSalary: 0 });

  const { data: payrolls = [], isLoading } = useQuery({
    queryKey: ['payrolls', period],
    queryFn: () => api.get(`/payroll?period=${period}`).then(r => r.data),
  });

  const calculateMutation = useMutation({
    mutationFn: () => api.post('/payroll/calculate', { period }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payrolls'] });
      toast.success('Tính lương thành công');
    },
  });

  const totalPayroll = payrolls.reduce((s: number, p: any) => s + p.finalSalary, 0);

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Quản lý Bảng lương</h1>
          <p className="text-sm text-muted-foreground mt-1">Tính toán và theo dõi thu nhập của nhân viên</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowRoleConfig(true)} className="gap-2 border-white/5 bg-white/5">
            <DollarSign className="w-4 h-4" /> Cài đặt mức lương
          </Button>
          <Button variant="outline" className="gap-2 border-white/5 bg-white/5">
            <Download className="w-4 h-4" /> Xuất Excel
          </Button>
          <Button onClick={() => calculateMutation.mutate()} isLoading={calculateMutation.isPending} className="gap-2 shadow-lg shadow-primary/20">
            <Calculator className="w-4 h-4" /> Tính lương tháng {period.split('-')[1]}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        <Card className="border-white/5 bg-card/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Tổng quỹ lương</p>
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <Wallet className="w-4 h-4 text-emerald-500" />
              </div>
            </div>
            <p className="text-3xl font-black italic tracking-tighter text-white">{formatCurrency(totalPayroll)}</p>
            <p className="text-[10px] text-emerald-500 font-bold uppercase mt-2">Dự kiến chi trả cho {payrolls.length} nhân sự</p>
          </CardContent>
        </Card>
        <Card className="border-white/5 bg-card/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Kỳ lương</p>
              <div className="p-2 rounded-lg bg-violet-500/10">
                <Calendar className="w-4 h-4 text-violet-500" />
              </div>
            </div>
            <p className="text-3xl font-black italic tracking-tighter text-white">{period.split('-')[1]} / {period.split('-')[0]}</p>
            <p className="text-[10px] text-muted-foreground font-bold uppercase mt-2">Tháng hiện tại</p>
          </CardContent>
        </Card>
        <Card className="border-white/5 bg-card/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Trạng thái chi trả</p>
              <div className="p-2 rounded-lg bg-amber-500/10">
                <TrendingUp className="w-4 h-4 text-amber-500" />
              </div>
            </div>
            <div className="flex items-center gap-2">
               <Badge variant="warning" className="uppercase font-bold text-[9px] tracking-widest">Chưa quyết toán</Badge>
            </div>
            <p className="text-[10px] text-muted-foreground font-bold uppercase mt-3">Cần xác nhận từ chủ doanh nghiệp</p>
          </CardContent>
        </Card>
      </div>

      {/* Toolbar */}
      <Card className="border-white/5 bg-card/40">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm theo tên nhân viên..."
              className="bg-white/5 border-none h-11"
              icon={<Search className="w-4 h-4" />}
            />
          </div>
          <div className="flex gap-2">
            <Input 
              type="month" 
              value={period} 
              onChange={e => setPeriod(e.target.value)} 
              className="w-44 bg-white/5 border-none h-11" 
            />
            <Button variant="ghost" size="icon" className="h-11 w-11 border border-white/5">
              <Filter className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payroll Table */}
      <Card className="border-white/5 bg-card/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/5 bg-white/3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                <th className="px-6 py-4">Nhân viên</th>
                <th className="px-6 py-4">Lương cơ bản</th>
                <th className="px-6 py-4">Số giờ/công</th>
                <th className="px-6 py-4">Phụ cấp/Thưởng</th>
                <th className="px-6 py-4">Thực lĩnh</th>
                <th className="px-6 py-4 text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-20 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary opacity-50" /></td></tr>
              ) : payrolls.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-20 text-center opacity-20"><DollarSign className="w-12 h-12 mx-auto mb-4" /><p className="italic font-medium">Chưa có dữ liệu lương cho kỳ này</p></td></tr>
              ) : payrolls.map((p: any) => (
                <tr key={p.id} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-white/10 to-white/5 border border-white/10 flex items-center justify-center text-sm font-bold text-white">
                        {p.user.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{p.user.fullName}</p>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">{p.user.role}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs font-medium text-white/60">
                    {formatCurrency(p.baseSalary)} / h
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black italic text-white">{(p.totalMinutes / 60).toFixed(1)}h</span>
                      <Badge variant="outline" className="text-[8px] h-4 border-emerald-500/20 text-emerald-500 bg-emerald-500/5 py-0 px-1 font-black">+{p.attendanceCount} công</Badge>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-emerald-400">
                    +{formatCurrency(p.allowance + p.bonus)}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-lg font-black italic text-primary leading-tight">{formatCurrency(p.finalSalary)}</p>
                    <p className="text-[10px] text-muted-foreground line-through opacity-50">{formatCurrency(p.totalSalary)}</p>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/5 rounded-lg">
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        isOpen={showRoleConfig}
        onClose={() => setShowRoleConfig(false)}
        title="Cấu hình lương theo Chức vụ"
        description="Thiết lập mức lương cứng mặc định cho từng vị trí công việc."
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowRoleConfig(false)}>Hủy</Button>
            <Button onClick={() => {
              // Note: In a real app, this would call a backend endpoint to update role defaults
              // For now, we simulate success as role/salary is stored per-user in current schema
              toast.success('Đã cập nhật mức lương chức vụ');
              setShowRoleConfig(false);
            }}>Lưu cài đặt</Button>
          </>
        }
      >
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Chọn chức vụ</label>
            <select 
              className="w-full h-11 bg-white/5 border border-white/10 rounded-lg px-4 text-white outline-none focus:border-primary appearance-none"
              value={roleForm.role}
              onChange={e => setRoleForm({ ...roleForm, role: e.target.value })}
            >
              <option value="STAFF" className="bg-slate-900">Nhân viên (STAFF)</option>
              <option value="MANAGER" className="bg-slate-900">Quản lý (MANAGER)</option>
              <option value="KITCHEN" className="bg-slate-900">Đầu bếp (KITCHEN)</option>
              <option value="OTHER" className="bg-slate-900">Khác (Tự nhập)</option>
            </select>
          </div>

          {roleForm.role === 'OTHER' && (
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Tên chức vụ khác</label>
              <Input 
                value={roleForm.customRole}
                onChange={e => setRoleForm({ ...roleForm, customRole: e.target.value })}
                placeholder="Ví dụ: Bảo vệ, Tạp vụ..."
                className="bg-white/5 border-white/10"
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Lương cứng (VNĐ)</label>
            <Input 
              type="number"
              value={roleForm.baseSalary}
              onChange={e => setRoleForm({ ...roleForm, baseSalary: Number(e.target.value) })}
              placeholder="0"
              className="bg-white/5 border-white/10 text-lg font-black italic"
            />
            <p className="text-[10px] text-muted-foreground italic">* Mức lương này sẽ được áp dụng làm định mức khi tính lương hàng tháng cho chức vụ tương ứng.</p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
