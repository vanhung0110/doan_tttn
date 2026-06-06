'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { cn, formatDate, timeAgo } from '@/lib/utils';
import { toast } from 'sonner';
import { useState } from 'react';
import {
  Clock, CheckCircle, XCircle, Download, Calendar, Users,
  ChevronLeft, ChevronRight, Loader2, AlertTriangle,
  UserCheck, History, FileText, ArrowRight, Plus, Edit
} from 'lucide-react';
import dayjs from 'dayjs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useAuthStore } from '@/store/auth.store';
import { CheckInCard } from '@/components/attendance/CheckInCard';
import { Textarea } from '@/components/ui/textarea';

const statusConfig: Record<string, { label: string; variant: any; color: string; bg: string }> = {
  ON_TIME: { label: 'Đúng giờ', variant: 'success', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  LATE: { label: 'Đi muộn', variant: 'warning', color: 'text-amber-400', bg: 'bg-amber-500/10' },
  ABSENT: { label: 'Vắng mặt', variant: 'destructive', color: 'text-rose-400', bg: 'bg-rose-500/10' },
  EXCUSED: { label: 'Có phép', variant: 'secondary', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  AUTO_CHECKOUT: { label: 'Tự động chốt', variant: 'outline', color: 'text-purple-400', bg: 'bg-purple-500/10' },
  EXEMPT: { label: 'Đủ công', variant: 'success', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
};

export default function AttendancePage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const now = dayjs();
  const [viewMonth, setViewMonth] = useState({ month: now.month() + 1, year: now.year() });
  const [tab, setTab] = useState<'today' | 'history' | 'leaves' | 'corrections'>('today');
  const [showShiftConfig, setShowShiftConfig] = useState(false);
  const [showLeaveRequest, setShowLeaveRequest] = useState(false);
  const [showCorrectionForm, setShowCorrectionForm] = useState(false);
  const [correctionForm, setCorrectionForm] = useState<{
    date: string;
    checkInAt: string;
    checkOutAt: string;
    reason: string;
    attendanceId?: string;
    userId?: string;
    employeeName?: string;
  }>({ date: dayjs().format('YYYY-MM-DD'), checkInAt: '08:00', checkOutAt: '17:00', reason: '' });
  const [shiftForm, setShiftForm] = useState({ name: '', startTime: '08:00', endTime: '17:00' });
  const [leaveForm, setLeaveForm] = useState({ date: dayjs().format('YYYY-MM-DD'), session: 'FULLDAY', reason: '' });

  const { data: todayData, isLoading: todayLoading } = useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: () => {
      // Admins don't have an attendance record (they are exempt)
      // Managers and below can see the team view
      if (user?.role === 'ADMIN') return Promise.resolve([]);
      return api.get('/attendance/today').then(r => r.data);
    },
    refetchInterval: 30000,
    enabled: !!user,
  });

  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ['attendance', 'history', viewMonth],
    queryFn: () => {
      const endpoint = (user?.role === 'ADMIN' || user?.role === 'MANAGER') ? '/attendance/history' : '/attendance/my-history';
      return api.get(endpoint, { params: viewMonth }).then(r => r.data);
    },
    enabled: tab === 'history',
  });

  const { data: leavesData } = useQuery({
    queryKey: ['attendance', 'leaves', user?.role],
    queryFn: () => {
      const endpoint = (user?.role === 'ADMIN' || user?.role === 'MANAGER') ? '/attendance/leave/pending' : '/attendance/my-leaves';
      return api.get(endpoint).then(r => r.data);
    },
    enabled: tab === 'leaves' && !!user,
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ['attendance', 'shifts'],
    queryFn: () => api.get('/attendance/shifts').then(r => r.data),
  });

  // [E] Correction Proposals
  const { data: correctionsData } = useQuery({
    queryKey: ['attendance', 'corrections'],
    queryFn: () => api.get('/attendance/correction-proposals').then(r => r.data),
    enabled: tab === 'corrections' && (user?.role === 'ADMIN'),
  });
  const submitCorrectionMutation = useMutation({
    mutationFn: (data: any) => api.post('/attendance/correction-proposal', data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['attendance'] }); setShowCorrectionForm(false); toast.success('Đã gửi đề xuất chỉnh sửa'); },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Lỗi gửi đề xuất'),
  });
  const approveCorrectionMutation = useMutation({
    mutationFn: ({ id, approved, note }: any) => api.patch(`/attendance/correction-proposals/${id}/approve`, { approved, note }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['attendance', 'corrections'] }); toast.success('Đã xử lý đề xuất'); },
  });

  const createShiftMutation = useMutation({
    mutationFn: (data: any) => api.post('/attendance/shifts', data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['attendance', 'shifts'] }); setShowShiftConfig(false); toast.success('Đã tạo ca làm mới'); },
  });

  const deleteShiftMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/attendance/shifts/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['attendance', 'shifts'] }); toast.success('Đã xóa ca làm'); },
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, approved, note }: any) => api.patch(`/attendance/leave/${id}/approve`, { approved, note }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['attendance'] }); toast.success('Đã xử lý đơn xin nghỉ'); },
  });

  const exportMutation = useMutation({
    mutationFn: () => api.get('/export/attendance', { params: viewMonth, responseType: 'blob' }),
    onSuccess: (res) => {
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `chamcong-${viewMonth.month}-${viewMonth.year}.xlsx`;
      a.click();
    },
  });

  // [I] Thu nhập ước tính tháng hiện tại cho nhân viên
  const { data: myPayrollHistory } = useQuery({
    queryKey: ['payroll', 'my-history'],
    queryFn: () => api.get('/payroll/my-history').then(r => r.data),
    enabled: ['STAFF', 'KITCHEN', 'OTHER'].includes(user?.role || ''),
  });

  const todayAttendances = todayData || [];
  const historyRecords = historyData?.records || [];
  const pendingLeaves = leavesData || [];

  // Calculate estimated hours this month for staff
  const thisMonthRecords = (historyData?.records || []).filter((r: any) => {
    const d = dayjs(r.date);
    return d.month() + 1 === now.month() + 1 && d.year() === now.year();
  });
  const totalHoursThisMonth = thisMonthRecords.reduce((sum: number, r: any) => sum + (r.totalMinutes || 0) / 60, 0);

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Điểm danh & Nghỉ phép</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Hôm nay: {todayAttendances.filter((a: any) => a.checkOut).length}/{todayAttendances.length} nhân sự đã hoàn thành ca
          </p>
        </div>
        <div className="flex gap-2">
          {tab === 'history' && (user?.role === 'ADMIN' || user?.role === 'MANAGER') && (
            <Button onClick={() => exportMutation.mutate()} isLoading={exportMutation.isPending} variant="outline" className="gap-2 border-white/5 bg-white/5">
              <Download className="w-4 h-4" /> Xuất Excel
            </Button>
          )}
          {user?.role !== 'ADMIN' && user?.role !== 'SYSTEM_OWNER' && (
            <Button onClick={() => setShowLeaveRequest(true)} variant="secondary" className="gap-2">
              <FileText className="w-4 h-4" /> Xin nghỉ phép
            </Button>
          )}
          {(user?.role === 'ADMIN' || user?.role === 'MANAGER') && (
            <Button onClick={() => setShowShiftConfig(true)} className="gap-2 shadow-lg shadow-primary/20">
              <Clock className="w-4 h-4" /> Cấu hình ca làm
            </Button>
          )}
        </div>
      </div>

      {/* [I] Thu nhập ước tính — chỉ hiện với nhân viên */}
      {['STAFF', 'KITCHEN', 'OTHER'].includes(user?.role || '') && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-white/5 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 border-emerald-500/20">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
                <Clock className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-black text-white">{totalHoursThisMonth.toFixed(1)}h</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">Giờ làm tháng này</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-white/5 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 border-violet-500/20">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-violet-400" />
              </div>
              <div>
                <p className="text-2xl font-black text-white">{thisMonthRecords.length}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">Ca đã làm</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-white/5 bg-gradient-to-br from-amber-500/10 to-orange-500/5 border-amber-500/20">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 flex items-center justify-center">
                <ArrowRight className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-black text-white">
                  {myPayrollHistory && myPayrollHistory[0]
                    ? new Intl.NumberFormat('vi-VN').format(myPayrollHistory[0].netSalary) + 'đ'
                    : '—'}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">
                  Lương tháng {myPayrollHistory?.[0]?.period || 'gần nhất'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs Menu */}
      <div className="flex flex-wrap gap-1 bg-white/5 p-1 rounded-2xl w-fit">
        {[
          { key: 'today', label: 'Hôm nay', icon: UserCheck },
          { key: 'history', label: 'Lịch sử tháng', icon: History },
          { key: 'leaves', label: 'Đơn xin nghỉ', icon: FileText, count: pendingLeaves.length },
          ...(['MANAGER', 'STAFF', 'KITCHEN', 'ADMIN'].includes(user?.role || '') ? [{ key: 'corrections', label: 'Chỉnh sửa giờ', icon: ArrowRight, count: 0 }] : []),
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={cn(
              'flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold uppercase tracking-widest transition-all',
              tab === t.key 
                ? 'bg-card text-primary shadow-lg border border-white/5' 
                : 'text-muted-foreground hover:text-white'
            )}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <Badge variant="destructive" className="ml-1 h-5 w-5 p-0 flex items-center justify-center rounded-full text-[10px] animate-pulse">
                {t.count}
              </Badge>
            )}
          </button>
        ))}
      </div>

      {/* Check-in Card (Visible to all operational roles) */}
      {user?.role !== 'ADMIN' && user?.role !== 'SYSTEM_OWNER' && (
        <CheckInCard todayAttendance={todayAttendances.find((a: any) => a.userId === user?.id)} />
      )}

      {/* Content Container */}
      <div className="animate-fade-in">
        {/* Today Tab */}
        {tab === 'today' && (
          todayLoading ? (
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="border-white/5 bg-card/40">
                  <CardContent className="p-4 flex items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 shrink-0" />
                      <div className="space-y-2">
                        <div className="h-4 w-32 bg-white/5 rounded-lg" />
                        <div className="h-3 w-20 bg-white/5 rounded-lg" />
                      </div>
                    </div>
                    <div className="flex gap-8">
                      <div className="w-12 h-8 bg-white/5 rounded-lg" />
                      <div className="w-12 h-8 bg-white/5 rounded-lg" />
                    </div>
                    <div className="w-20 h-6 bg-white/5 rounded-lg" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {todayAttendances.map((att: any) => {
                const status = statusConfig[att.status] || { label: att.status, color: 'text-white/40', bg: 'bg-white/5', variant: 'outline' };
                return (
                  <Card key={att.id} className="border-white/5 bg-card/40 hover:bg-white/[0.02] transition-colors overflow-hidden group">
                    <CardContent className="p-4 flex items-center gap-6">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-white/10 to-white/5 border border-white/10 flex items-center justify-center text-lg font-black text-white group-hover:border-primary/50 transition-colors">
                        {att.user.fullName.charAt(0).toUpperCase()}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-bold text-sm truncate">{att.user.fullName}</p>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter mt-0.5">
                          {att.user.role} • {att.shift?.name || 'Ca mặc định'}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-8 items-center text-center">
                        <div>
                          <p className={cn("text-sm font-black italic leading-none", (att.lateMinutes || 0) > 0 ? "text-rose-500" : "text-white")}>
                            {att.checkInAt ? dayjs(att.checkInAt).format('HH:mm') : '--:--'}
                          </p>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter mt-1.5">Vào ca</p>
                          {(att.lateMinutes || 0) > 0 && <p className="text-[9px] text-rose-500 font-black mt-1">Trễ {att.lateMinutes}p</p>}
                        </div>
                        <div className="flex items-center justify-center">
                          <ArrowRight className="w-4 h-4 text-white/10" />
                        </div>
                        <div>
                          {att.checkOutAt ? (
                            <>
                              <p className={cn("text-sm font-black italic leading-none", (att.earlyMinutes || 0) > 0 ? "text-rose-500" : "text-white")}>
                                {dayjs(att.checkOutAt).format('HH:mm')}
                              </p>
                              <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter mt-1.5">Ra ca</p>
                              {(att.earlyMinutes || 0) > 0 && <p className="text-[9px] text-rose-500 font-black mt-1">Sớm {att.earlyMinutes}p</p>}
                            </>
                          ) : (
                            <>
                              <p className="text-sm font-black italic text-amber-500 leading-none">--:--</p>
                              <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter mt-1.5">Ra ca</p>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="w-24 text-center">
                        <p className={cn("text-lg font-black italic", att.totalHours ? "text-primary" : "text-white/20")}>
                          {att.totalHours ? `${att.totalHours}h` : '--'}
                        </p>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Tổng cộng</p>
                      </div>

                      <Badge variant={status.variant} className={cn("font-black uppercase italic text-[9px] px-3 py-1", status.color)}>
                        {status.label}
                      </Badge>
                    </CardContent>
                  </Card>
                );
              })}
              {todayAttendances.length === 0 && (
                <div className="text-center py-24 opacity-20 flex flex-col items-center">
                  <UserCheck className="w-16 h-16 mb-4" />
                  <p className="text-lg italic font-medium">Chưa có dữ liệu điểm danh hôm nay</p>
                </div>
              )}
            </div>
          )
        )}

        {/* History Tab */}
        {tab === 'history' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Button 
                variant="secondary" 
                size="icon" 
                className="h-10 w-10"
                onClick={() => setViewMonth(p => ({ ...p, month: p.month === 1 ? 12 : p.month - 1, year: p.month === 1 ? p.year - 1 : p.year }))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="bg-white/5 border border-white/5 rounded-xl px-6 h-10 flex items-center justify-center font-black italic uppercase tracking-widest text-sm text-white min-w-[160px]">
                Tháng {viewMonth.month} / {viewMonth.year}
              </div>
              <Button 
                variant="secondary" 
                size="icon" 
                className="h-10 w-10"
                onClick={() => setViewMonth(p => ({ ...p, month: p.month === 12 ? 1 : p.month + 1, year: p.month === 12 ? p.year + 1 : p.year }))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            {historyLoading ? (
              <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary opacity-50" /></div>
            ) : (
              <Card className="border-white/5 bg-card/40 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        <th className="px-6 py-4">Nhân viên</th>
                        <th className="px-6 py-4">Ngày</th>
                        <th className="px-6 py-4">Vào ca</th>
                        <th className="px-6 py-4">Ra ca</th>
                        <th className="px-6 py-4 text-center">Tổng giờ</th>
                        <th className="px-6 py-4 text-right">Trạng thái</th>
                        {['MANAGER', 'ADMIN'].includes(user?.role || '') && <th className="px-6 py-4 text-right">Thao tác</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {historyRecords.map((att: any) => {
                        const status = statusConfig[att.status] || { label: att.status, variant: 'outline', color: 'text-white/40' };
                        return (
                          <tr key={att.id} className="hover:bg-white/[0.02] transition-colors group">
                            <td className="px-6 py-4 text-sm font-bold text-white">{att.user.fullName}</td>
                            <td className="px-6 py-4 text-xs font-medium text-white/50">{dayjs(att.date).format('DD/MM/YYYY')}</td>
                            <td className="px-6 py-4 text-sm font-black italic text-white">
                              {att.checkInAt ? dayjs(att.checkInAt).format('HH:mm') : '--:--'}
                            </td>
                            <td className="px-6 py-4 text-sm font-black italic text-white/50">
                              {att.checkOutAt ? dayjs(att.checkOutAt).format('HH:mm') : '--:--'}
                            </td>
                            <td className="px-6 py-4 text-center text-sm font-black italic text-primary">
                              {att.totalHours ? `${att.totalHours}h` : att.status === 'EXEMPT' ? '8h' : '--'}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <Badge variant={status.variant} className={cn("font-black uppercase italic text-[9px] px-2 py-0.5", status.color)}>
                                {status.label}
                              </Badge>
                            </td>
                            {['MANAGER', 'ADMIN'].includes(user?.role || '') && (
                              <td className="px-6 py-4 text-right">
                                {att.status !== 'EXEMPT' && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-primary hover:bg-primary/10 rounded-lg"
                                    onClick={() => {
                                      setCorrectionForm({
                                        attendanceId: att.id.startsWith('virtual-') ? undefined : att.id,
                                        userId: att.userId,
                                        employeeName: att.user.fullName,
                                        date: dayjs(att.date).format('YYYY-MM-DD'),
                                        checkInAt: att.checkInAt ? dayjs(att.checkInAt).format('HH:mm') : '08:00',
                                        checkOutAt: att.checkOutAt ? dayjs(att.checkOutAt).format('HH:mm') : '17:00',
                                        reason: '',
                                      });
                                      setShowCorrectionForm(true);
                                    }}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                      {historyRecords.length === 0 && (
                        <tr><td colSpan={6} className="text-center py-20 opacity-20 italic">Không có dữ liệu lịch sử</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Leaves Tab */}
        {tab === 'leaves' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingLeaves.length === 0 ? (
              <div className="md:col-span-2 text-center py-24 opacity-20 flex flex-col items-center">
                <FileText className="w-16 h-16 mb-4" />
                <p className="text-lg italic font-medium">
                  {user?.role === 'ADMIN' || user?.role === 'MANAGER' 
                    ? 'Không có đơn xin nghỉ nào đang chờ duyệt' 
                    : 'Bạn chưa gửi đơn xin nghỉ nào'}
                </p>
              </div>
            ) : (
              pendingLeaves.map((leave: any) => {
                const isManager = user?.role === 'ADMIN' || user?.role === 'MANAGER';
                const statusBadge = leave.status === 'PENDING' 
                  ? { label: 'Chờ duyệt', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' }
                  : leave.status === 'APPROVED'
                  ? { label: 'Đã duyệt', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' }
                  : { label: 'Từ chối', color: 'text-rose-400 border-rose-500/30 bg-rose-500/10' };

                return (
                  <Card key={leave.id} className="border-white/5 bg-card/40 overflow-hidden relative group">
                    <div className="absolute top-0 right-0 p-4 flex items-center gap-2">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{timeAgo(leave.createdAt)}</p>
                      {!isManager && (
                        <div className={cn("inline-flex items-center px-2 py-0.5 rounded-lg border text-[9px] font-bold uppercase", statusBadge.color)}>
                          {statusBadge.label}
                        </div>
                      )}
                    </div>
                    <CardHeader className="flex flex-row items-center gap-4 border-b border-white/5">
                      <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/10 flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-amber-400" />
                      </div>
                      <div>
                        <CardTitle className="text-white text-base">
                          {isManager ? leave.user?.fullName : 'Đơn xin nghỉ phép'}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground font-bold uppercase tracking-tighter">
                          {isManager ? leave.user?.role : leave.session === 'FULLDAY' ? 'Cả ngày' : leave.session === 'MORNING' ? 'Buổi sáng' : 'Buổi chiều'}
                        </p>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="flex gap-6 mb-6">
                        <div className="flex-1 p-3 rounded-2xl bg-white/5 border border-white/5">
                           <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Ngày nghỉ</p>
                           <p className="text-sm font-black italic text-white uppercase">{dayjs(leave.date).format('DD/MM/YYYY')}</p>
                        </div>
                        {isManager && (
                          <div className="flex-1 p-3 rounded-2xl bg-white/5 border border-white/5">
                             <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Buổi nghỉ</p>
                             <p className="text-sm font-black italic text-primary uppercase">
                               {leave.session === 'FULLDAY' ? 'Cả ngày' : leave.session === 'MORNING' ? 'Buổi sáng' : 'Buổi chiều'}
                             </p>
                          </div>
                        )}
                      </div>
                      
                      <div className="mb-6">
                         <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Lý do nghỉ</p>
                         <div className="p-4 rounded-2xl bg-white/5 border border-dashed border-white/10 text-xs italic text-white/70 leading-relaxed">
                            "{leave.reason}"
                         </div>
                      </div>

                      {leave.approvedNote && (
                        <div className="mb-4">
                           <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Phản hồi của quản lý</p>
                           <div className="p-3 rounded-2xl bg-white/5 border border-white/5 text-xs text-white/60">
                              {leave.approvedNote}
                           </div>
                        </div>
                      )}
  
                      {isManager && leave.status === 'PENDING' && (
                        <div className="flex gap-3 pt-4 border-t border-white/5">
                          <Button 
                            variant="ghost" 
                            className="flex-1 text-rose-500 hover:bg-rose-500/10 gap-2 font-bold uppercase text-xs"
                            onClick={() => { const note = prompt('Lý do từ chối:'); if (note !== null) approveMutation.mutate({ id: leave.id, approved: false, note }); }}
                          >
                            <XCircle className="w-4 h-4" /> Từ chối
                          </Button>
                          <Button 
                            className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white gap-2 shadow-lg shadow-emerald-500/20 font-bold uppercase text-xs"
                            onClick={() => approveMutation.mutate({ id: leave.id, approved: true })}
                          >
                            <CheckCircle className="w-4 h-4" /> Duyệt đơn
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* [E] Corrections Tab */}
      {tab === 'corrections' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Đề xuất chỉnh sửa giờ làm</p>
              {user?.role !== 'ADMIN' && <p className="text-xs text-muted-foreground mt-1">Gửi yêu cầu chỉnh giờ check-in/out cho Admin phê duyệt</p>}
            </div>
            {user?.role !== 'ADMIN' && (
              <Button onClick={() => setShowCorrectionForm(true)} className="gap-2">
                <Plus className="w-4 h-4" /> Gửi đề xuất
              </Button>
            )}
          </div>

          {user?.role === 'ADMIN' && (
            <div className="space-y-3">
              {(correctionsData || []).length === 0 ? (
                <div className="text-center py-16 opacity-20">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-3" />
                  <p className="text-sm italic">Không có đề xuất chỉnh sửa nào đang chờ</p>
                </div>
              ) : (correctionsData || []).map((c: any) => (
                <Card key={c.id} className="border-white/5 bg-card/40">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <p className="font-bold text-white">
                            {c.createdBy?.fullName}
                            {c.data?.employeeName && c.data.employeeName !== c.createdBy?.fullName ? (
                              <span className="text-muted-foreground font-normal"> đề xuất cho <strong className="text-primary italic font-black">{c.data.employeeName}</strong></span>
                            ) : (
                              <span className="text-muted-foreground font-normal"> (tự đề xuất)</span>
                            )}
                          </p>
                          <Badge variant={c.status === 'PENDING' ? 'warning' : c.status === 'APPROVED' ? 'success' : 'destructive'} className="text-[9px]">
                            {c.status === 'PENDING' ? 'Chờ duyệt' : c.status === 'APPROVED' ? 'Đã duyệt' : 'Từ chối'}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-xs">
                          <div><p className="text-muted-foreground">Ngày</p><p className="font-bold text-white">{dayjs(c.data?.date).format('DD/MM/YYYY')}</p></div>
                          <div><p className="text-muted-foreground">Check-in đề xuất</p><p className="font-bold text-primary">{c.data?.checkInAt}</p></div>
                          <div><p className="text-muted-foreground">Check-out đề xuất</p><p className="font-bold text-primary">{c.data?.checkOutAt}</p></div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2 italic">"{c.reason}"</p>
                      </div>
                      {c.status === 'PENDING' && (
                        <div className="flex gap-2 shrink-0">
                          <Button size="sm" className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white gap-1" onClick={() => approveCorrectionMutation.mutate({ id: c.id, approved: true, note: '' })}>
                            <CheckCircle className="w-3.5 h-3.5" /> Duyệt
                          </Button>
                          <Button size="sm" variant="destructive" className="h-9 gap-1" onClick={() => approveCorrectionMutation.mutate({ id: c.id, approved: false, note: 'Không hợp lệ' })}>
                            <XCircle className="w-3.5 h-3.5" /> Từ chối
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {user?.role !== 'ADMIN' && (
            <div className="text-center py-12 opacity-30">
              <ArrowRight className="w-10 h-10 mx-auto mb-2" />
              <p className="text-sm italic">Nhấn "Gửi đề xuất" để yêu cầu Admin chỉnh sửa giờ check-in/out của bạn</p>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={showCorrectionForm}
        onClose={() => setShowCorrectionForm(false)}
        title="Gửi đề xuất chỉnh giờ làm"
        description="Yêu cầu Admin điều chỉnh giờ check-in/out của nhân viên cho một ngày cụ thể."
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowCorrectionForm(false)}>Hủy</Button>
            <Button onClick={() => correctionForm.reason && submitCorrectionMutation.mutate({ ...correctionForm, userId: correctionForm.userId || user?.id })} isLoading={submitCorrectionMutation.isPending}>Gửi đề xuất</Button>
          </>
        }
      >
        <div className="space-y-4 pt-4">
          {correctionForm.employeeName && (
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs flex justify-between items-center">
              <span className="text-muted-foreground uppercase font-bold tracking-widest">Nhân viên:</span>
              <span className="text-primary font-black uppercase italic tracking-wider">{correctionForm.employeeName}</span>
            </div>
          )}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Ngày cần chỉnh</label>
            <Input type="date" value={correctionForm.date} onChange={e => setCorrectionForm(p => ({ ...p, date: e.target.value }))} className="bg-white/5 border-white/10" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Giờ vào (đề xuất)</label>
              <Input type="time" value={correctionForm.checkInAt} onChange={e => setCorrectionForm(p => ({ ...p, checkInAt: e.target.value }))} className="bg-white/5 border-white/10" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Giờ ra (đề xuất)</label>
              <Input type="time" value={correctionForm.checkOutAt} onChange={e => setCorrectionForm(p => ({ ...p, checkOutAt: e.target.value }))} className="bg-white/5 border-white/10" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Lý do *</label>
            <Textarea value={correctionForm.reason} onChange={e => setCorrectionForm(p => ({ ...p, reason: e.target.value }))} placeholder="Giải thích lý do cần chỉnh sửa..." className="bg-white/5 border-white/10 min-h-[80px]" />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showShiftConfig}
        onClose={() => setShowShiftConfig(false)}
        title="Quản lý Ca làm việc"
        description="Thiết lập thời gian check-in/out chuẩn để hệ thống tự động tính toán đi muộn/về sớm."
        footer={<Button variant="ghost" onClick={() => setShowShiftConfig(false)}>Đóng</Button>}
      >
        <div className="space-y-6 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Tên ca</label>
              <Input value={shiftForm.name} onChange={e => setShiftForm({ ...shiftForm, name: e.target.value })} placeholder="Ca sáng" className="bg-white/5 border-white/10" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Giờ vào</label>
              <Input type="time" value={shiftForm.startTime} onChange={e => setShiftForm({ ...shiftForm, startTime: e.target.value })} className="bg-white/5 border-white/10" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Giờ ra</label>
              <Input type="time" value={shiftForm.endTime} onChange={e => setShiftForm({ ...shiftForm, endTime: e.target.value })} className="bg-white/5 border-white/10" />
            </div>
            <div className="md:col-span-3">
              <Button onClick={() => createShiftMutation.mutate(shiftForm)} isLoading={createShiftMutation.isPending} className="w-full">Thêm ca làm</Button>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold uppercase tracking-widest text-white/50">Danh sách ca hiện tại</label>
            <div className="space-y-2">
              {shifts.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 group">
                  <div>
                    <p className="text-sm font-bold text-white">{s.name}</p>
                    <p className="text-[10px] text-muted-foreground uppercase font-black">{s.startTime} - {s.endTime}</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => { if (confirm('Xóa ca làm này?')) deleteShiftMutation.mutate(s.id); }}
                  >
                    <XCircle className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Leave Request Modal */}
      <Modal
        isOpen={showLeaveRequest}
        onClose={() => setShowLeaveRequest(false)}
        title="Xin nghỉ phép"
        description="Gửi đơn xin nghỉ phép để quản lý phê duyệt. Vui lòng ghi rõ lý do."
      >
        <div className="space-y-6 pt-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Ngày xin nghỉ</label>
            <Input 
              type="date" 
              value={leaveForm.date} 
              onChange={e => setLeaveForm({ ...leaveForm, date: e.target.value })} 
              className="bg-white/5 border-white/10 h-12" 
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Buổi nghỉ</label>
            <select 
              value={leaveForm.session} 
              onChange={e => setLeaveForm({ ...leaveForm, session: e.target.value })} 
              className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-4 text-sm font-bold uppercase outline-none focus:ring-2 focus:ring-primary/50 text-white"
            >
              <option value="FULLDAY" className="bg-slate-900">Cả ngày</option>
              <option value="MORNING" className="bg-slate-900">Buổi sáng</option>
              <option value="AFTERNOON" className="bg-slate-900">Buổi chiều</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Lý do nghỉ</label>
            <Textarea 
              value={leaveForm.reason} 
              onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })} 
              placeholder="Ghi rõ lý do (VD: Khám bệnh, việc gia đình...)" 
              className="bg-white/5 border-white/10 h-32 resize-none" 
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowLeaveRequest(false)} className="flex-1 h-12 font-bold uppercase">Hủy</Button>
            <Button 
              className="flex-1 h-12 bg-primary hover:bg-primary/90 font-bold uppercase shadow-lg shadow-primary/20"
              onClick={() => {
                api.post('/attendance/leave', leaveForm).then(() => {
                  toast.success('Đã gửi đơn xin nghỉ phép');
                  setShowLeaveRequest(false);
                  queryClient.invalidateQueries({ queryKey: ['attendance'] });
                }).catch(err => toast.error(err.response?.data?.message || 'Lỗi gửi đơn'));
              }}
            >
              Gửi đơn
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
