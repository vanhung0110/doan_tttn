'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/lib/api';
import { formatCurrency, cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import {
  ShoppingCart, Plus, Minus, ChevronLeft, ChevronRight,
  User, Phone, Send, CheckCircle, Clock, Loader2, Coffee,
  UtensilsCrossed, Info, Star, Heart, Flame, ArrowRight,
  Bot, X
} from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const customerSchema = z.object({
  name: z.string().min(1, 'Vui lòng nhập tên của bạn'),
  phone: z.string().regex(/^0[0-9]{9}$/, 'Số điện thoại không hợp lệ (VD: 0901234567)'),
});

type CustomerForm = z.infer<typeof customerSchema>;

interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  category: { name: string };
}

interface CartItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  note?: string;
}

type Step = 'customer' | 'menu' | 'review' | 'tracking';

export default function QrOrderPage() {
  const params = useParams();
  const qrToken = params?.qrToken as string;

  const [step, setStep] = useState<Step>('customer');
  const [table, setTable] = useState<any>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('Tất cả');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState<{ name: string; phone: string } | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<string>('PENDING_CONFIRMATION');
  const [initialLoad, setInitialLoad] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isInvalidQr, setIsInvalidQr] = useState(false);

  // AI Chatbot states
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{role: 'user'|'ai', text: string}[]>([
    { role: 'ai', text: 'Xin chào! Tôi có thể giúp gì cho bạn hôm nay?' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<CustomerForm>({
    resolver: zodResolver(customerSchema),
  });

  useEffect(() => {
    if (!qrToken) return;
    Promise.all([
      api.get(`/tables/qr/${qrToken}`, { headers: { 'x-skip-toast': 'true' } }).then(r => r.data),
      api.get(`/menu?qrToken=${qrToken}`, { headers: { 'x-skip-toast': 'true' } }).then(r => r.data),
    ]).then(([tableData, menuData]) => {
      setTable(tableData);
      setMenu(menuData.items || []);
      const cats = ['Tất cả', ...new Set<string>(menuData.items?.map((i: MenuItem) => i.category.name))];
      setCategories(cats);
    }).catch(() => {
      setIsInvalidQr(true);
    }).finally(() => setInitialLoad(false));
  }, [qrToken]);

  useEffect(() => {
    if (!sessionToken) return;
    const s = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001', {
      auth: { sessionToken },
    });

    s.on('order:confirmed', () => {
      setOrderStatus('CONFIRMED');
      toast.success('Đơn hàng của bạn đã được xác nhận!');
    });
    s.on('order:rejected', ({ reason }: any) => {
      setOrderStatus('REJECTED');
      toast.error(`Đơn bị từ chối: ${reason || 'Liên hệ nhân viên'}`);
    });
    s.on('dish:ready', ({ itemName }: any) => {
      toast.success(`Món "${itemName}" đã sẵn sàng!`, { icon: '🥘' });
    });

    return () => { s.disconnect(); };
  }, [sessionToken]);

  const onCustomerSubmit = (data: CustomerForm) => {
    setCustomer(data);
    setStep('menu');
  };

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.menuItemId === item.id);
      if (existing) return prev.map(i => i.menuItemId === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { menuItemId: item.id, name: item.name, price: item.price, quantity: 1 }];
    });
  };

  const removeFromCart = (menuItemId: string) => {
    setCart(prev => {
      const existing = prev.find(i => i.menuItemId === menuItemId);
      if (existing?.quantity === 1) return prev.filter(i => i.menuItemId !== menuItemId);
      return prev.map(i => i.menuItemId === menuItemId ? { ...i, quantity: i.quantity - 1 } : i);
    });
  };

  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  const submitOrder = async () => {
    if (!customer || cart.length === 0) return;
    setIsSubmitting(true);
    try {
      const res = await api.post(`/orders/qr/${qrToken}`, {
        name: customer.name,
        phone: customer.phone,
        items: cart.map(i => ({ menuItemId: i.menuItemId, quantity: i.quantity, note: i.note })),
      });
      setSessionToken(res.data.sessionToken);
      setStep('tracking');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userMessage = chatInput.trim();
    setChatMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const res = await api.post(`/ai/chat/${table?.tenantId}`, { message: userMessage });
      setChatMessages(prev => [...prev, { role: 'ai', text: res.data.reply }]);
    } catch (error) {
      setChatMessages(prev => [...prev, { role: 'ai', text: 'Xin lỗi, trợ lý AI đang bận. Vui lòng thử lại sau.' }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const filteredMenu = activeCategory === 'Tất cả'
    ? menu.filter(i => i.isAvailable)
    : menu.filter(i => i.isAvailable && i.category.name === activeCategory);

  if (initialLoad) {
    return (
      <div className="min-h-screen bg-[#050510] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
      </div>
    );
  }

  if (isInvalidQr) {
    return (
      <div className="min-h-screen bg-[#050510] flex flex-col justify-center items-center p-6 text-center text-white">
        <div className="w-24 h-24 bg-rose-500/10 rounded-full flex items-center justify-center border border-rose-500/20 mb-6 animate-pulse">
          <UtensilsCrossed className="w-10 h-10 text-rose-500" />
        </div>
        <h2 className="text-2xl font-black italic tracking-tighter uppercase mb-2">Mã QR Không Hợp Lệ</h2>
        <p className="text-sm text-muted-foreground max-w-sm mb-8 leading-relaxed">
          Mã QR bàn ăn này không tồn tại hoặc đã hết hạn. Vui lòng quét lại mã QR tại bàn của bạn hoặc liên hệ với nhân viên để được hỗ trợ gọi món.
        </p>
        <Button 
          onClick={() => window.location.reload()} 
          className="px-8 h-12 text-sm font-bold shadow-lg shadow-primary/20"
        >
          Thử lại
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050510] flex flex-col max-w-lg mx-auto overflow-x-hidden">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-50 bg-[#050510]/80 backdrop-blur-xl border-b border-white/5 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
              <Coffee className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-white font-black italic tracking-tighter text-sm uppercase">
                {table?.tenant?.brandName || 'FNB SAAS'}
              </p>
              <Badge variant="outline" className="text-[10px] h-4 font-bold border-primary/30 text-primary px-1.5 leading-none">
                {table?.name || 'Vui lòng chờ...'}
              </Badge>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="rounded-full bg-white/5">
            <Info className="w-4 h-4 text-white/40" />
          </Button>
        </div>
      </header>

      <main className="flex-1 p-6">
        <AnimatePresence mode="wait">
          {/* STEP 1: WELCOME */}
          {step === 'customer' && (
            <motion.div 
              key="customer"
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8 pt-4"
            >
              <div className="space-y-2">
                <h1 className="text-4xl font-black italic text-white tracking-tighter uppercase leading-none">Chào mừng bạn!</h1>
                <p className="text-muted-foreground text-sm font-medium">Bắt đầu trải nghiệm ẩm thực tuyệt vời tại <span className="text-white underline decoration-primary underline-offset-4 font-bold">{table?.name}</span></p>
              </div>

              <Card className="bg-white/5 border-white/5 shadow-2xl">
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Họ tên của bạn</label>
                      <Input 
                        {...register('name')} 
                        placeholder="VD: Anh Minh" 
                        icon={<User className="w-4 h-4" />}
                        className={errors.name ? "border-rose-500/50" : ""}
                      />
                      {errors.name && <p className="text-rose-500 text-[10px] font-bold ml-1 uppercase">{errors.name.message}</p>}
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Số điện thoại</label>
                      <Input 
                        {...register('phone')} 
                        placeholder="VD: 0901234567" 
                        type="tel" 
                        icon={<Phone className="w-4 h-4" />}
                        className={errors.phone ? "border-rose-500/50" : ""}
                      />
                      {errors.phone && <p className="text-rose-500 text-[10px] font-bold ml-1 uppercase">{errors.phone.message}</p>}
                    </div>
                  </div>
                  
                  <Button onClick={handleSubmit(onCustomerSubmit)} className="w-full h-14 text-base font-bold shadow-xl shadow-primary/20">
                    Khám phá Menu <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </CardContent>
              </Card>

              <div className="flex items-center gap-4 py-4 px-2 opacity-50 grayscale">
                <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/10" />
                <UtensilsCrossed className="w-5 h-5" />
                <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/10" />
              </div>
            </motion.div>
          )}

          {/* STEP 2: MENU */}
          {step === 'menu' && (
            <motion.div 
              key="menu"
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              {/* Categories */}
              <div className="sticky top-[80px] z-40 -mx-6 px-6 py-2 bg-[#050510]/80 backdrop-blur-md">
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      className={cn(
                        "flex-shrink-0 px-5 py-2 rounded-full text-xs font-bold uppercase tracking-tighter transition-all",
                        activeCategory === cat 
                          ? "bg-primary text-white shadow-lg shadow-primary/30 scale-105" 
                          : "bg-white/5 text-muted-foreground border border-white/5 hover:bg-white/10"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Menu Grid */}
              <div className="grid grid-cols-1 gap-4">
                {filteredMenu.map((item, idx) => {
                  const cartItem = cart.find(i => i.menuItemId === item.id);
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      <Card className="bg-card/40 border-white/5 hover:border-white/10 overflow-hidden group transition-all">
                        <div className="flex p-3 gap-4">
                          <div className="w-24 h-24 rounded-2xl bg-white/5 flex-shrink-0 overflow-hidden relative border border-white/5">
                            {item.imageUrl ? (
                              <Image src={item.imageUrl} alt={item.name} fill className="object-cover group-hover:scale-110 transition-transform duration-500" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-3xl opacity-30 group-hover:scale-110 transition-transform duration-500">🍲</div>
                            )}
                            {idx < 2 && <div className="absolute top-1 left-1"><Badge className="bg-amber-500/80 text-[8px] h-4 border-none font-black italic">HOT</Badge></div>}
                          </div>
                          
                          <div className="flex-1 flex flex-col justify-between py-1 min-w-0">
                            <div>
                              <h3 className="text-white font-bold text-sm truncate">{item.name}</h3>
                              <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5 leading-relaxed">{item.description || 'Hương vị truyền thống thơm ngon, được chọn lọc từ nguyên liệu tươi nhất.'}</p>
                            </div>
                            <div className="flex items-center justify-between mt-2">
                              <p className="text-primary font-black italic text-lg">{formatCurrency(item.price)}</p>
                              
                              <div className="flex items-center gap-1">
                                {cartItem ? (
                                  <div className="flex items-center gap-2.5 bg-white/5 rounded-xl p-1 border border-white/5">
                                    <button 
                                      onClick={() => removeFromCart(item.id)}
                                      className="w-7 h-7 bg-white/5 rounded-lg flex items-center justify-center hover:bg-white/10 active:scale-90"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                    <span className="text-xs font-black text-white w-3 text-center">{cartItem.quantity}</span>
                                    <button 
                                      onClick={() => addToCart(item)}
                                      className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center hover:bg-primary/80 shadow-lg shadow-primary/20 active:scale-90"
                                    >
                                      <Plus className="w-3 h-3 text-white" />
                                    </button>
                                  </div>
                                ) : (
                                  <Button 
                                    size="icon" 
                                    className="w-8 h-8 rounded-xl bg-primary shadow-lg shadow-primary/20 hover:scale-110"
                                    onClick={() => addToCart(item)}
                                  >
                                    <Plus className="w-4 h-4 text-white" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 3: REVIEW */}
          {step === 'review' && (
            <motion.div 
              key="review"
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => setStep('menu')} className="rounded-full bg-white/5">
                  <ChevronLeft className="w-5 h-5" />
                </Button>
                <h2 className="text-2xl font-black italic tracking-tighter uppercase text-white">Giỏ hàng của bạn</h2>
              </div>

              <div className="space-y-3">
                {cart.map(item => (
                  <Card key={item.menuItemId} className="bg-white/5 border-white/5 overflow-hidden">
                    <div className="p-4 flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white">{item.name}</p>
                        <p className="text-[10px] text-muted-foreground font-medium uppercase mt-0.5">{formatCurrency(item.price)} × {item.quantity}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <p className="text-primary font-black italic">{formatCurrency(item.price * item.quantity)}</p>
                        <div className="flex gap-1.5">
                           <button onClick={() => removeFromCart(item.menuItemId)} className="w-6 h-6 bg-white/5 rounded-md flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                           <button onClick={() => addToCart(menu.find(m => m.id === item.menuItemId)!)} className="w-6 h-6 bg-white/5 rounded-md flex items-center justify-center"><Plus className="w-3 h-3 text-primary" /></button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 space-y-4">
                 <div className="flex justify-between items-center text-sm">
                   <span className="text-muted-foreground font-medium">Tạm tính ({cartCount} món)</span>
                   <span className="text-white font-bold">{formatCurrency(cartTotal)}</span>
                 </div>
                 <div className="flex justify-between items-center text-sm">
                   <span className="text-muted-foreground font-medium">Phí phục vụ & Thuế</span>
                   <span className="text-emerald-500 font-bold uppercase text-[10px] tracking-widest tracking-tighter italic">MIỄN PHÍ</span>
                 </div>
                 <div className="h-px bg-primary/10" />
                 <div className="flex justify-between items-center">
                   <span className="text-lg font-black italic tracking-tighter uppercase text-white">Tổng cộng</span>
                   <span className="text-2xl font-black italic text-primary">{formatCurrency(cartTotal)}</span>
                 </div>
              </div>

              <Button onClick={submitOrder} disabled={isSubmitting} className="w-full h-14 text-lg font-black italic uppercase shadow-xl shadow-primary/30">
                {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Send className="w-5 h-5 mr-3" /> Xác nhận đặt món</>}
              </Button>
            </motion.div>
          )}

          {/* STEP 4: TRACKING */}
          {step === 'tracking' && (
            <motion.div 
              key="tracking"
              initial={{ opacity: 0, scale: 0.9 }} 
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-8 py-10"
            >
              <div className="relative inline-block">
                <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center border-4 border-emerald-500/10 scale-110">
                  <CheckCircle className="w-12 h-12 text-emerald-500" />
                </div>
                <div className="absolute inset-0 bg-emerald-500/20 rounded-full animate-ping pointer-events-none" />
              </div>
              
              <div className="space-y-2">
                <h2 className="text-3xl font-black italic tracking-tighter uppercase text-white">Đã gửi yêu cầu!</h2>
                <p className="text-muted-foreground text-sm px-6 leading-relaxed italic">
                   Bếp đã nhận được đơn của bạn. Vui lòng thư giãn trong giây lát, món ngon sẽ sớm được phục vụ.
                </p>
              </div>

              <div className="space-y-4 px-2">
                {[
                  { label: 'Chờ xác nhận', status: 'PENDING_CONFIRMATION', icon: Clock, desc: 'Nhân viên đang kiểm tra đơn hàng' },
                  { label: 'Đang chế biến', status: 'CONFIRMED', icon: Flame, desc: 'Bếp đang chuẩn bị món ăn cho bạn' },
                  { label: 'Hoàn thành', status: 'COMPLETED', icon: CheckCircle, desc: 'Món ăn đã được đưa ra bàn' },
                ].map((s, i) => {
                  const isActive = orderStatus === s.status || (orderStatus === 'CONFIRMED' && i === 0);
                  const isDone = (orderStatus === 'CONFIRMED' && i === 0) || (orderStatus === 'COMPLETED');
                  
                  return (
                    <div key={s.label} className={cn(
                      "flex items-center gap-5 p-5 rounded-2xl border transition-all text-left relative",
                      isActive ? "bg-primary/10 border-primary/30" : isDone ? "bg-emerald-500/5 border-emerald-500/10" : "bg-white/5 border-white/5 opacity-40"
                    )}>
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0",
                        isActive ? "bg-primary text-white shadow-lg shadow-primary/30" : isDone ? "bg-emerald-500 text-white" : "bg-white/10 text-white/20"
                      )}>
                        <s.icon className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-sm font-black uppercase italic tracking-tight", isActive ? "text-primary" : isDone ? "text-emerald-500" : "text-white/40")}>
                          {s.label}
                        </p>
                        <p className="text-[10px] text-muted-foreground font-medium mt-0.5 truncate">{s.desc}</p>
                      </div>
                      {isActive && <div className="absolute right-4 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />}
                    </div>
                  );
                })}
              </div>

              <Button 
                variant="outline" 
                className="w-full h-14 border-white/10 hover:bg-white/5 font-bold uppercase italic tracking-widest text-xs"
                onClick={() => { setStep('menu'); setCart([]); }}
              >
                Tiếp tục gọi món mới
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Cart Navigation Bar */}
      {step === 'menu' && cartCount > 0 && (
        <div className="fixed bottom-8 left-6 right-6 z-[60]">
          <motion.button
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            onClick={() => setStep('review')}
            className="w-full h-16 bg-primary rounded-2xl shadow-2xl shadow-primary/40 flex items-center justify-between px-6 border-t-2 border-white/20 relative group overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform" />
            <div className="flex items-center gap-4 relative">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-white" />
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 rounded-full text-[10px] font-black flex items-center justify-center shadow-lg border-2 border-primary">{cartCount}</span>
              </div>
              <p className="text-white font-black italic uppercase tracking-tighter">Xem đơn hàng</p>
            </div>
            <p className="text-white font-black italic text-xl relative">{formatCurrency(cartTotal)}</p>
          </motion.button>
        </div>
      )}

      {/* AI Chatbot Floating Widget - Only for ENTERPRISE plan */}
      {table?.tenant?.plan === 'ENTERPRISE' && (
        <div className="fixed bottom-8 right-6 z-[70]">
          <AnimatePresence>
            {isChatOpen && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.9 }}
                className="absolute bottom-16 right-0 w-80 bg-[#10101c] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col mb-4"
                style={{ height: '400px' }}
              >
                <div className="bg-gradient-to-r from-violet-600 to-indigo-600 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white">
                    <Bot className="w-5 h-5" />
                    <span className="font-bold text-sm">Trợ lý AI Phục vụ</span>
                  </div>
                  <button onClick={() => setIsChatOpen(false)} className="text-white/70 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-4 text-sm no-scrollbar">
                  {chatMessages.map((msg, idx) => (
                    <div key={idx} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                      <div className={cn(
                        "max-w-[80%] p-3 rounded-2xl",
                        msg.role === 'user' ? "bg-primary text-white rounded-br-sm" : "bg-white/10 text-white/90 rounded-bl-sm"
                      )}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  {isChatLoading && (
                    <div className="flex justify-start">
                      <div className="max-w-[80%] p-3 rounded-2xl bg-white/10 text-white/90 rounded-bl-sm flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> AI đang gõ...
                      </div>
                    </div>
                  )}
                </div>
                
                <form onSubmit={handleChatSubmit} className="p-3 border-t border-white/5 bg-[#0a0a1a] flex gap-2">
                  <Input 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Hỏi AI món ngon..." 
                    className="bg-white/5 border-white/10 text-white h-10 flex-1 text-xs"
                  />
                  <Button type="submit" size="icon" disabled={isChatLoading || !chatInput.trim()} className="bg-violet-600 hover:bg-violet-500 h-10 w-10 shrink-0">
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsChatOpen(!isChatOpen)}
            className="w-14 h-14 bg-gradient-to-tr from-violet-600 to-indigo-600 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(124,58,237,0.4)] border-2 border-white/20"
          >
            {isChatOpen ? <X className="w-6 h-6 text-white" /> : <Bot className="w-6 h-6 text-white" />}
          </motion.button>
        </div>
      )}

      {/* Custom Styles */}
      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        
        @keyframes pulse-soft {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 0.8; }
        }
      `}</style>
    </div>
  );
}
