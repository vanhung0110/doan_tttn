'use client';

import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { Clock, LogIn, LogOut, ShieldAlert, Loader2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import dayjs from 'dayjs';

interface CheckInCardProps {
  todayAttendance?: any;
}

export function CheckInCard({ todayAttendance }: CheckInCardProps) {
  const queryClient = useQueryClient();
  const [now, setNow] = useState(dayjs());

  useEffect(() => {
    const timer = setInterval(() => setNow(dayjs()), 1000);
    return () => clearInterval(timer);
  }, []);

  const checkInMutation = useMutation({
    mutationFn: (data: { deviceInfo: string }) => api.post('/attendance/check-in', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      toast.success('✅ Điểm danh vào thành công! Chúc bạn có một ca làm việc hiệu quả.');
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || 'Lỗi điểm danh';
      // If already checked in, just refresh the data
      if (err.response?.status === 400 && msg.includes('đã chấm công')) {
        queryClient.invalidateQueries({ queryKey: ['attendance'] });
        toast.info(msg);
      } else {
        toast.error(msg);
      }
    }
  });

  const checkOutMutation = useMutation({
    mutationFn: () => api.post('/attendance/check-out'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      toast.success('✅ Điểm danh ra thành công! Coi bưới!');
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || 'Lỗi điểm danh';
      toast.error(msg);
    }
  });

  const isCheckedIn = !!todayAttendance?.checkInAt;
  const isCheckedOut = !!todayAttendance?.checkOutAt;

  const isLoading = checkInMutation.isPending || checkOutMutation.isPending;

  const handleCheckIn = () => {
    if (isCheckedIn || isLoading) return; // double-click guard
    checkInMutation.mutate({ deviceInfo: window.navigator.userAgent });
  };

  const handleCheckOut = () => {
    if (!isCheckedIn || isCheckedOut || isLoading) return;
    checkOutMutation.mutate();
  };

  return (
    <Card className="border-white/10 bg-card/40 backdrop-blur-md overflow-hidden relative group">
      <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
        <Clock className="w-24 h-24" />
      </div>
      
      <CardHeader className="relative z-10">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl font-black italic tracking-tighter text-white uppercase">Chấm công</CardTitle>
            <CardDescription className="text-xs font-bold uppercase text-primary tracking-widest mt-1 flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              Hệ thống đang trực tuyến
            </CardDescription>
          </div>
          <div className="text-right">
             <p className="text-3xl font-black italic text-white leading-none">{now.format('HH:mm:ss')}</p>
             <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-1">{now.format('dddd, DD/MM/YYYY')}</p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 relative z-10 pt-4">
        <div className="grid grid-cols-2 gap-4">
          <div className={cn(
            "p-4 rounded-2xl border transition-all",
            isCheckedIn ? "bg-emerald-500/10 border-emerald-500/20" : "bg-white/5 border-white/5 opacity-50"
          )}>
            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest mb-1">Giờ vào</p>
            <p className={cn("text-xl font-black italic", isCheckedIn ? "text-emerald-400" : "text-white/20")}>
              {isCheckedIn ? dayjs(todayAttendance.checkInAt).format('HH:mm') : '--:--'}
            </p>
          </div>
          <div className={cn(
            "p-4 rounded-2xl border transition-all",
            isCheckedOut ? "bg-amber-500/10 border-amber-500/20" : "bg-white/5 border-white/5 opacity-50"
          )}>
            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest mb-1">Giờ ra</p>
            <p className={cn("text-xl font-black italic", isCheckedOut ? "text-amber-400" : "text-white/20")}>
              {isCheckedOut ? dayjs(todayAttendance.checkOutAt).format('HH:mm') : '--:--'}
            </p>
          </div>
        </div>

        {isCheckedIn && !isCheckedOut && (
          <div className="bg-primary/10 border border-primary/20 p-4 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white leading-tight">Thời gian làm việc</p>
                <p className="text-xs text-muted-foreground">Bạn đang trong ca làm</p>
              </div>
            </div>
            <p className="text-xl font-black italic text-primary">
              {dayjs().diff(dayjs(todayAttendance.checkInAt), 'hour')}h {dayjs().diff(dayjs(todayAttendance.checkInAt), 'minute') % 60}p
            </p>
          </div>
        )}

        <div className="pt-2">
          {!isCheckedIn ? (
            <Button 
              size="lg" 
              className="w-full h-16 rounded-2xl bg-primary hover:bg-primary/90 text-white shadow-xl shadow-primary/20 gap-3 font-black italic uppercase tracking-widest text-lg group"
              onClick={handleCheckIn}
              disabled={isLoading}
              isLoading={checkInMutation.isPending}
            >
              <LogIn className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
              Bắt đầu ca làm
            </Button>
          ) : !isCheckedOut ? (
            <Button 
              size="lg" 
              variant="outline"
              className="w-full h-16 rounded-2xl border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 gap-3 font-black italic uppercase tracking-widest text-lg group"
              onClick={handleCheckOut}
              disabled={isLoading}
              isLoading={checkOutMutation.isPending}
            >
              <LogOut className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
              Kết thúc ca làm
            </Button>
          ) : (
            <div className="h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center gap-3 text-emerald-400 font-black italic uppercase tracking-widest">
              <Badge className="bg-emerald-500 text-white border-none">DONE</Badge>
              Đã hoàn thành công việc
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">
           <MapPin className="w-3 h-3" />
           Chỉ hoạt động trong vùng phủ sóng WiFi nội bộ
        </div>
      </CardContent>
    </Card>
  );
}
