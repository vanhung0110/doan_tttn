'use client';

import { useEffect, useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { io, Socket } from 'socket.io-client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { ChefHat, Clock, CheckCircle, Timer, AlertCircle, Volume2, Loader2, ChevronLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface KitchenOrder {
  id: string;
  tableId: string;
  tableName: string;
  customerName: string;
  confirmedAt: string;
  items: Array<{
    id: string;
    menuItemName: string;
    quantity: number;
    note?: string;
    status: string;
  }>;
  status: string;
}

function OrderTimer({ confirmedAt }: { confirmedAt: string }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const update = () => setSeconds(Math.floor((Date.now() - new Date(confirmedAt).getTime()) / 1000));
    update();
    const iv = setInterval(update, 1000);
    return () => clearInterval(iv);
  }, [confirmedAt]);

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const isUrgent = seconds > 600; // 10 min

  return (
    <div className={cn(
      "flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono font-bold text-sm",
      isUrgent ? "bg-rose-500/20 text-rose-500 animate-pulse" : "bg-white/5 text-white/60"
    )}>
      <Clock className="w-3.5 h-3.5" />
      {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
    </div>
  );
}

export default function KitchenPage() {
  const { accessToken } = useAuthStore();
  const queryClient = useQueryClient();
  const [isReady, setIsReady] = useState(false);
  const [viewMode, setViewMode] = useState<'order' | 'consolidated'>('order');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const { data: orders = [], isLoading } = useQuery<KitchenOrder[]>({
    queryKey: ['kitchen', 'orders'],
    queryFn: () => api.get('/kitchen/orders').then(r => r.data),
    refetchInterval: 30000,
  });

  useEffect(() => {
    const s = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001', {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    s.on('connect', () => setIsReady(true));
    s.on('disconnect', () => setIsReady(false));

    s.on('kitchen:order_new', (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['kitchen', 'orders'] });
      // Beep sound
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
      } catch (e) {
        console.warn('Audio play failed (no interaction yet)');
      }
      
      toast.success(`🛎️ Đơn mới - Bàn ${data.tableName}`, { duration: 5000 });
    });

    return () => { s.disconnect(); };
  }, [accessToken, queryClient]);

  const updateItemMutation = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: string }) =>
      api.patch(`/kitchen/items/${itemId}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kitchen', 'orders'] });
    },
  });

  const handleItemStatus = (itemId: string, currentStatus: string) => {
    const next = currentStatus === 'PENDING' ? 'COOKING' : currentStatus === 'COOKING' ? 'DONE' : null;
    if (next) updateItemMutation.mutate({ itemId, status: next });
  };

  const activeOrders = orders.filter(o => o.status !== 'COMPLETED');

  // Consolidated items logic
  const consolidatedItems = useMemo(() => {
    const map = new Map<string, { name: string; quantity: number; notes: string[]; items: any[] }>();
    activeOrders.forEach(order => {
      order.items.forEach(item => {
        if (item.status === 'DONE' || item.status === 'CANCELLED') return;
        const key = item.menuItemName;
        if (!map.has(key)) {
          map.set(key, { name: item.menuItemName, quantity: 0, notes: [], items: [] });
        }
        const entry = map.get(key)!;
        entry.quantity += item.quantity;
        if (item.note) entry.notes.push(`${order.tableName}: ${item.note}`);
        entry.items.push({ ...item, tableName: order.tableName });
      });
    });
    return Array.from(map.values()).sort((a, b) => b.quantity - a.quantity);
  }, [activeOrders]);

  return (
    <div className="min-h-screen bg-[#050510] text-white p-4 lg:p-6 select-none overflow-hidden flex flex-col">
      {/* Kitchen Header */}
      <div className="flex items-center justify-between mb-8 bg-card/40 backdrop-blur-xl border border-white/5 p-4 rounded-2xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="mr-1 hidden sm:flex hover:bg-white/10 text-muted-foreground hover:text-white">
            <ChevronLeft className="w-6 h-6" />
          </Button>
          <div className="w-12 h-12 bg-orange-500/20 rounded-2xl flex items-center justify-center border border-orange-500/20">
            <ChefHat className="w-7 h-7 text-orange-400" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight uppercase italic">Bếp Trưởng</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <div className={cn("w-2 h-2 rounded-full", isReady ? "bg-emerald-500 animate-pulse" : "bg-rose-500")} />
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                {isReady ? "Hệ thống trực tuyến" : "Mất kết nối"}
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="bg-white/5 p-1 rounded-xl flex gap-1">
            <Button 
              variant={viewMode === 'order' ? 'secondary' : 'ghost'} 
              size="sm" 
              onClick={() => setViewMode('order')}
              className="rounded-lg font-bold text-[10px] uppercase tracking-wider"
            >
              Theo Đơn
            </Button>
            <Button 
              variant={viewMode === 'consolidated' ? 'secondary' : 'ghost'} 
              size="sm" 
              onClick={() => setViewMode('consolidated')}
              className="rounded-lg font-bold text-[10px] uppercase tracking-wider"
            >
              Tổng hợp
            </Button>
          </div>

          <div className="text-right hidden sm:block px-4 border-l border-white/5">
            <p className="text-2xl font-black text-primary leading-none">{activeOrders.length}</p>
            <p className="text-[10px] text-muted-foreground font-bold uppercase mt-1">Đơn hàng</p>
          </div>

          <Button 
            variant={soundEnabled ? "secondary" : "ghost"} 
            size="icon" 
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={cn("rounded-xl w-12 h-12", !soundEnabled && "text-muted-foreground opacity-50")}
          >
            <Volume2 className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Orders Grid */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden custom-scrollbar pb-4">
        {isLoading ? (
          <div className="h-full flex flex-col items-center justify-center opacity-30">
            <Loader2 className="w-12 h-12 animate-spin mb-4" />
            <p className="font-bold uppercase tracking-widest text-sm">Đang nạp dữ liệu...</p>
          </div>
        ) : activeOrders.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center opacity-20">
            <ChefHat className="w-24 h-24 mb-6" />
            <p className="text-2xl font-bold uppercase italic">Phòng bếp hiện đang trống</p>
          </div>
        ) : viewMode === 'order' ? (
          <div className="flex gap-6 h-full items-start">
            <AnimatePresence mode="popLayout">
              {activeOrders.map((order) => {
                const hasCooking = order.items.some(i => i.status === 'COOKING');
                const allDone = order.items.every(i => i.status === 'DONE' || i.status === 'CANCELLED');

                return (
                  <motion.div
                    key={order.id}
                    layout
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="w-[340px] flex-shrink-0 h-full flex flex-col"
                  >
                    <Card className={cn(
                      "flex-1 flex flex-col border-2 transition-all duration-300 shadow-2xl",
                      hasCooking ? "border-orange-500/50 bg-orange-500/10" : "border-white/5 bg-card/60",
                      allDone && "border-emerald-500/50 bg-emerald-500/10"
                    )}>
                      <div className="p-5 border-b border-white/5 space-y-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h2 className="text-5xl font-black italic tracking-tighter text-white truncate">{order.tableName}</h2>
                            <p className="text-xs font-bold text-muted-foreground mt-1 uppercase tracking-widest truncate">{order.customerName || 'Khách vãng lai'}</p>
                          </div>
                          <OrderTimer confirmedAt={order.confirmedAt} />
                        </div>
                        
                        <div className="flex gap-2">
                          {hasCooking && <Badge className="bg-orange-500 text-white font-black italic px-2 py-0.5 rounded-md">ĐANG LÀM</Badge>}
                          {allDone && <Badge className="bg-emerald-500 text-white font-black italic px-2 py-0.5 rounded-md">XONG</Badge>}
                          {!hasCooking && !allDone && <Badge variant="outline" className="text-primary font-black italic border-primary px-2 py-0.5 rounded-md uppercase text-[10px]">Đơn mới</Badge>}
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                        {order.items.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => handleItemStatus(item.id, item.status)}
                            disabled={item.status === 'DONE' || item.status === 'CANCELLED'}
                            className={cn(
                              "w-full p-4 rounded-2xl border-2 text-left transition-all relative overflow-hidden group",
                              item.status === 'PENDING' && "border-white/5 bg-white/5 hover:border-primary/50",
                              item.status === 'COOKING' && "border-orange-500 bg-orange-500/10",
                              item.status === 'DONE' && "border-emerald-500/30 bg-emerald-500/5 opacity-50 shadow-inner",
                              item.status === 'CANCELLED' && "border-rose-500/20 bg-rose-500/5 opacity-30 grayscale"
                            )}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <p className={cn(
                                  "text-lg font-black leading-tight",
                                  item.status === 'DONE' ? "line-through text-muted-foreground" : "text-white"
                                )}>
                                  {item.menuItemName}
                                </p>
                                {item.note && (
                                  <div className="flex items-center gap-1.5 mt-2 text-rose-400 font-bold bg-rose-500/10 px-2 py-1 rounded-lg border border-rose-500/20">
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    <span className="text-[11px] uppercase tracking-tighter italic">{item.note}</span>
                                  </div>
                                )}
                              </div>
                              <span className="text-3xl font-black italic text-primary">×{item.quantity}</span>
                            </div>
                            
                            {item.status !== 'DONE' && item.status !== 'CANCELLED' && (
                              <div className="absolute bottom-0 left-0 h-1 bg-primary/20 transition-all duration-300 w-0 group-hover:w-full" />
                            )}
                          </button>
                        ))}
                      </div>

                      <div className="p-4 border-t border-white/5 bg-white/2 flex items-center justify-between">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic opacity-50">
                          #{order.id.slice(-6)}
                        </span>
                        <div className="flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-primary/50" />
                          <span className="text-[10px] font-black text-primary uppercase italic tracking-tighter">
                            Chạm để cập nhật
                          </span>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 overflow-y-auto pr-2 custom-scrollbar">
            <AnimatePresence mode="popLayout">
              {consolidatedItems.map((group) => (
                <motion.div
                  key={group.name}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <Card className="border-white/5 bg-card/60 overflow-hidden border-l-4 border-l-primary">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-xl font-black text-white italic uppercase tracking-tighter">{group.name}</h3>
                          <p className="text-xs text-muted-foreground font-bold mt-1 uppercase">{group.items.length} đơn hàng cần món này</p>
                        </div>
                        <span className="text-4xl font-black italic text-primary">×{group.quantity}</span>
                      </div>
                      
                      <div className="space-y-2 mt-4">
                        {group.items.map((it: any) => (
                          <button
                            key={it.id}
                            onClick={() => handleItemStatus(it.id, it.status)}
                            className={cn(
                              "w-full flex items-center justify-between p-3 rounded-xl border transition-all",
                              it.status === 'PENDING' ? "bg-white/5 border-white/5" : "bg-orange-500/10 border-orange-500/30"
                            )}
                          >
                            <div className="flex flex-col items-start">
                              <span className="text-xs font-black italic uppercase tracking-widest text-white/70">{it.tableName}</span>
                              {it.note && <span className="text-[10px] text-rose-400 font-bold italic">⚠️ {it.note}</span>}
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-lg font-black text-primary italic">×{it.quantity}</span>
                              <div className={cn(
                                "w-2 h-2 rounded-full",
                                it.status === 'PENDING' ? "bg-white/20" : "bg-orange-500 animate-pulse"
                              )} />
                            </div>
                          </button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}
