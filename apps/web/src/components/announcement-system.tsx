'use client';

import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { cn, timeAgo } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Megaphone, Bell, MessageSquare, ChevronRight, User } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { io, Socket } from 'socket.io-client';

export default function AnnouncementSystem() {
  const { user, accessToken } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeAnnouncements, setActiveAnnouncements] = useState<any[]>([]);
  const [bubbles, setBubbles] = useState<any[]>([]);
  const [currentPopup, setCurrentPopup] = useState<any | null>(null);

  // Fetch initial active announcements
  const { data: initialAnnouncements = [] } = useQuery({
    queryKey: ['announcements', 'active'],
    queryFn: () => api.get('/announcements/active').then(r => r.data),
    enabled: !!accessToken,
  });

  useEffect(() => {
    if (initialAnnouncements.length > 0) {
      setCurrentPopup(initialAnnouncements[0]);
      setActiveAnnouncements(initialAnnouncements.slice(1));
    }
  }, [initialAnnouncements]);

  // Socket listener for new announcements
  useEffect(() => {
    if (!accessToken) return;
    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001', {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socket.on('announcement:new', (announcement: any) => {
      if (!currentPopup) {
        setCurrentPopup(announcement);
      } else {
        setActiveAnnouncements(prev => [...prev, announcement]);
      }
    });

    return () => { socket.disconnect(); };
  }, [accessToken, currentPopup]);

  const viewMutation = useMutation({
    mutationFn: (id: string) => api.post(`/announcements/${id}/view`),
  });

  const handleClosePopup = (announcement: any, markAsRead: boolean) => {
    if (markAsRead) {
      viewMutation.mutate(announcement.id);
    } else {
      // Add to bubbles if not already there
      setBubbles(prev => {
        if (prev.find(b => b.id === announcement.id)) return prev;
        return [...prev, announcement];
      });
    }

    // Show next announcement in queue
    if (activeAnnouncements.length > 0) {
      setCurrentPopup(activeAnnouncements[0]);
      setActiveAnnouncements(prev => prev.slice(1));
    } else {
      setCurrentPopup(null);
    }
  };

  const renderContent = (content: string) => {
    // Parse mentions: @Name
    const parts = content.split(/(@[\w\s]+)/g);
    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        return <span key={i} className="text-red-500 font-bold">{part}</span>;
      }
      return part;
    });
  };

  return (
    <>
      <AnimatePresence>
        {currentPopup && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="w-full max-w-lg glass-premium rounded-3xl overflow-hidden shadow-2xl relative"
            >
              <div className="absolute top-4 right-4 flex gap-2">
                <button 
                  onClick={() => handleClosePopup(currentPopup, false)}
                  className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-white/60 transition-colors"
                  title="Thu nhỏ thành bong bóng"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => handleClosePopup(currentPopup, true)}
                  className="p-2 bg-red-500/20 hover:bg-red-500/40 rounded-full text-red-400 transition-colors"
                  title="Đánh dấu đã đọc"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {currentPopup.imageUrl && (
                <div className="h-48 w-full relative">
                  <img src={currentPopup.imageUrl} className="w-full h-full object-cover" alt="Announcement" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                </div>
              )}

              <div className={cn("p-8 pt-10", currentPopup.imageUrl && "mt-[-4rem] relative z-10")}>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
                    <Megaphone className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-white tracking-tight">{currentPopup.title}</h2>
                    <div className="flex items-center gap-2 text-white/40 text-xs">
                      <span className="font-bold text-violet-400 uppercase tracking-widest">{currentPopup.sender?.role}</span>
                      <span>•</span>
                      <span>{timeAgo(currentPopup.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="text-white/80 text-lg leading-relaxed mb-8">
                  {renderContent(currentPopup.content)}
                </div>

                <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white/40">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-white/60 text-xs font-bold uppercase tracking-tighter">Được gửi bởi</p>
                      <p className="text-white font-bold">{currentPopup.sender?.fullName}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleClosePopup(currentPopup, true)}
                    className="px-6 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-violet-900/40 active:scale-95"
                  >
                    Đã hiểu
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Bubbles */}
      <div className="fixed right-6 bottom-24 flex flex-col items-end gap-3 z-[900]">
        <AnimatePresence>
          {bubbles.map((announcement, idx) => (
            <motion.div
              key={announcement.id}
              initial={{ scale: 0, x: 50 }}
              animate={{ scale: 1, x: 0 }}
              exit={{ scale: 0, x: 50 }}
              layout
              className="relative group"
            >
              <button
                onClick={() => {
                  setBubbles(prev => prev.filter(b => b.id !== announcement.id));
                  setCurrentPopup(announcement);
                }}
                className="w-14 h-14 rounded-2xl glass-premium border border-violet-500/30 flex items-center justify-center text-violet-400 shadow-xl hover:scale-110 active:scale-90 transition-all hover:bg-violet-600/20"
              >
                <Megaphone className="w-6 h-6" />
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-slate-900" />
              </button>
              
              <div className="absolute right-full mr-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap bg-slate-900/90 text-white text-xs px-3 py-1.5 rounded-lg border border-white/10 font-bold uppercase tracking-wider">
                {announcement.title}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
