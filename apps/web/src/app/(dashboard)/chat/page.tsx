'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatCurrency, timeAgo } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useState, useRef, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/auth.store';
import {
  MessageSquare, Send, Hash, Users, Plus, Search, Loader2,
  Pin, Paperclip, MoreVertical, ChevronLeft, Trash2,
} from 'lucide-react';
import { Modal } from '@/components/ui/modal';

export default function ChatPage() {
  const { user, accessToken } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [liveMessages, setLiveMessages] = useState<any[]>([]);
  const [showAddMember, setShowAddMember] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);


  const { data: groups = [], isLoading: groupsLoading } = useQuery({
    queryKey: ['chat', 'groups'],
    queryFn: () => api.get('/chat/groups').then(r => r.data),
  });

  const { data: messagesData, isLoading: msgsLoading } = useQuery({
    queryKey: ['chat', 'messages', activeGroupId],
    queryFn: () => api.get(`/chat/groups/${activeGroupId}/messages`).then(r => r.data),
    enabled: !!activeGroupId,
  });

  // Socket connection (once)
  useEffect(() => {
    if (!accessToken) return;
    const s = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001', {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    s.on('connect', () => {
      console.log('Socket connected');
    });

    setSocket(s);
    return () => { s.disconnect(); };
  }, [accessToken]);

  // Join room and listen for messages
  useEffect(() => {
    if (!socket || !activeGroupId) return;

    // Join the specific group room
    socket.emit('chat:join', { groupId: activeGroupId });

    const handleMessage = (msg: any) => {
      if (msg.groupId === activeGroupId) {
        setLiveMessages(prev => {
          const exists = prev.some(m => m.id === msg.id);
          if (exists) return prev;
          return [...prev, msg];
        });
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
      queryClient.invalidateQueries({ queryKey: ['chat', 'groups'] });
    };

    socket.on('chat:message', handleMessage);
    return () => {
      socket.off('chat:message', handleMessage);
    };
  }, [socket, activeGroupId, queryClient]);

  // Reset live messages when switching groups
  useEffect(() => {
    setLiveMessages([]);
  }, [activeGroupId]);

  // Scroll to bottom when messages load
  useEffect(() => {
    if (messagesData) {
      setTimeout(() => messagesEndRef.current?.scrollIntoView(), 100);
    }
  }, [messagesData]);

  const { data: userData } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('/users').then(r => r.data),
    enabled: showAddMember,
  });
  const users = userData?.users || [];

  const sendMutation = useMutation({
    mutationFn: ({ groupId, content }: any) => api.post(`/chat/groups/${groupId}/messages`, { content }),
    onError: () => toast.error('Gửi tin nhắn thất bại'),
  });

  const createGroupMutation = useMutation({
    mutationFn: (data: { name: string; memberIds: string[] }) => api.post('/chat/groups', data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['chat', 'groups'] });
      setActiveGroupId(res.data.id);
      setShowAddMember(false);
      resetModal();
      toast.success('Đã tạo nhóm chat');
    },
    onError: () => toast.error('Không thể tạo nhóm'),
  });

  const createDMMutation = useMutation({
    mutationFn: (targetUserId: string) => api.post('/chat/groups/dm', { targetUserId }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['chat', 'groups'] });
      setActiveGroupId(data.data.id);
      setShowAddMember(false);
    }
  });

  const purgeAllMutation = useMutation({
    mutationFn: () => api.delete('/chat/purge-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat'] });
      setLiveMessages([]);
      toast.success('Đã xóa tất cả tin nhắn trên toàn hệ thống');
    },
    onError: () => toast.error('Không thể xóa tin nhắn'),
  });

  const resetModal = () => {
    setSelectedUserIds([]);
    setGroupName('');
    setIsCreatingGroup(false);
    setUserSearch('');
  };

  const handleSend = () => {
    if (!message.trim() || !activeGroupId) return;
    const content = message.trim();
    setMessage('');
    sendMutation.mutate({ groupId: activeGroupId, content });
  };

  const allMessages = [...(messagesData?.messages || []), ...liveMessages.filter(m => !(messagesData?.messages || []).find((e: any) => e.id === m.id))];

  const activeGroup = groups.find((g: any) => g.id === activeGroupId);

  const getGroupName = (group: any) => {
    if (group.isDirect) {
      const other = group.members.find((m: any) => m.userId !== user?.id);
      return other?.user?.fullName || 'Người dùng hệ thống';
    }
    return group.name;
  };

  const toggleUserSelection = (userId: string) => {
    setSelectedUserIds(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const handleCreateAction = () => {
    if (isCreatingGroup) {
      if (!groupName.trim()) return toast.error('Vui lòng nhập tên nhóm');
      if (selectedUserIds.length === 0) return toast.error('Vui lòng chọn ít nhất 1 thành viên');
      createGroupMutation.mutate({ name: groupName, memberIds: selectedUserIds });
    }
  };

  return (
    <div className="h-[calc(100vh-7rem)] flex gap-4 -mt-6 -mx-6 px-6 pt-6">
      {/* Sidebar */}
      <div className={cn('w-72 flex-shrink-0 glass rounded-2xl flex flex-col', activeGroupId ? 'hidden md:flex' : 'flex')}>
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-white font-bold">Tin nhắn</h2>
            <button onClick={() => { resetModal(); setShowAddMember(true); }} className="p-1.5 hover:bg-white/10 rounded-lg text-violet-400 hover:text-violet-300 transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input className="input pl-9 text-sm w-full" placeholder="Tìm cuộc trò chuyện..." />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {groupsLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-white/30" /></div>
          ) : groups.length === 0 ? (
            <p className="text-white/30 text-sm text-center py-8">Chưa có cuộc trò chuyện nào</p>
          ) : (
            groups.map((group: any) => (
              <button
                key={group.id}
                onClick={() => setActiveGroupId(group.id)}
                className={cn('w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left group',
                  activeGroupId === group.id ? 'bg-violet-600/20 border border-violet-500/30' : 'hover:bg-white/5 border border-transparent'
                )}
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white font-bold flex-shrink-0 shadow-lg shadow-violet-900/20">
                  {group.isDirect ? (getGroupName(group).charAt(0)) : <Hash className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-0.5">
                    <p className="text-white text-sm font-semibold truncate">{getGroupName(group)}</p>
                    <div className="flex flex-col items-end gap-1">
                      {group.messages?.[0] && (
                        <span className="text-[10px] text-white/20">{timeAgo(group.messages[0].createdAt)}</span>
                      )}
                      {group.unreadCount > 0 && (
                        <span className="bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center">
                          {group.unreadCount > 99 ? '99+' : group.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-white/40 text-xs truncate">
                    {group.messages?.[0] ? group.messages[0].content : (group.isDirect ? 'Nhắn tin riêng' : `${group.members.length} thành viên`)}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat area */}
      {activeGroupId ? (
        <div className="flex-1 glass rounded-2xl flex flex-col relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-violet-600/5 to-transparent pointer-events-none" />
          
          {/* Header */}
          <div className="flex items-center gap-3 p-4 border-b border-white/10 relative z-10 bg-white/5 backdrop-blur-md">
            <button onClick={() => setActiveGroupId(null)} className="md:hidden p-1.5 hover:bg-white/10 rounded-lg">
              <ChevronLeft className="w-5 h-5 text-white/60" />
            </button>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white font-bold shadow-lg">
              {activeGroup?.isDirect ? getGroupName(activeGroup)?.charAt(0) : <Hash className="w-5 h-5" />}
            </div>
            <div className="flex-1">
              <p className="text-white font-bold">{activeGroup ? getGroupName(activeGroup) : ''}</p>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <p className="text-white/30 text-[10px] uppercase tracking-wider font-bold">Trực tuyến</p>
              </div>
            </div>
            <div className="flex gap-1">
              <button className="p-2 hover:bg-white/10 rounded-xl transition-colors"><Search className="w-4 h-4 text-white/40" /></button>
              
              {user?.role === 'ADMIN' && (
                <button 
                  onClick={() => {
                    if (confirm('BẠN CÓ CHẮC CHẮN MUỐN XÓA TẤT CẢ TIN NHẮN TRÊN TOÀN HỆ THỐNG? Hành động này không thể hoàn tác.')) {
                      purgeAllMutation.mutate();
                    }
                  }}
                  className="p-2 hover:bg-red-500/10 rounded-xl transition-colors text-red-400"
                  title="Xóa tất cả tin nhắn (Admin)"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              
              <button className="p-2 hover:bg-white/10 rounded-xl transition-colors"><MoreVertical className="w-4 h-4 text-white/40" /></button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 relative z-0">
            {msgsLoading ? (
              <div className="flex flex-col items-center justify-center h-full gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
                <p className="text-white/20 text-sm">Đang tải tin nhắn...</p>
              </div>
            ) : (
              allMessages.map((msg: any, idx: number) => {
                const isMe = msg.senderId === user?.id || msg.sender?.id === user?.id;
                const prevMsg = allMessages[idx - 1];
                const showSender = !isMe && (!prevMsg || prevMsg.senderId !== msg.senderId);
                
                return (
                  <div key={msg.id} className={cn('flex gap-3', isMe ? 'flex-row-reverse' : 'flex-row')}>
                    {!isMe && (
                      <div className={cn('w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-md self-end', !showSender && 'opacity-0')}>
                        {msg.sender?.fullName?.charAt(0) || '?'}
                      </div>
                    )}
                    <div className={cn('max-w-[75%] flex flex-col', isMe ? 'items-end' : 'items-start')}>
                      {showSender && <p className="text-white/40 text-[10px] font-black uppercase mb-1 ml-1 tracking-tighter">{msg.sender?.fullName}</p>}
                      <div className={cn('px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm transition-all hover:brightness-110', 
                        isMe ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white rounded-tr-sm' : 'bg-white/10 text-white rounded-tl-sm border border-white/5'
                      )}>
                        {msg.content}
                      </div>
                      <p className={cn('text-[10px] text-white/20 mt-1 font-medium', isMe ? 'text-right mr-1' : 'ml-1')}>{timeAgo(msg.createdAt)}</p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-white/10 bg-white/5 backdrop-blur-md relative z-10">
            <div className="flex items-center gap-2 max-w-5xl mx-auto w-full">
              <button className="p-2.5 hover:bg-white/10 rounded-xl transition-colors text-white/40 hover:text-white/60"><Paperclip className="w-5 h-5" /></button>
              <div className="flex-1 relative">
                <input
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500/50 transition-all"
                  placeholder="Nhập tin nhắn..."
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
                />
              </div>
              <button 
                onClick={handleSend} 
                disabled={!message.trim()} 
                className={cn('p-3 rounded-2xl transition-all shadow-lg', 
                  message.trim() ? 'bg-violet-600 hover:bg-violet-500 text-white scale-100 hover:scale-105 active:scale-95' : 'bg-white/5 text-white/10 scale-95 opacity-50'
                )}
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 glass rounded-2xl items-center justify-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(139,92,246,0.1),transparent)] group-hover:scale-150 transition-transform duration-1000" />
          <div className="text-center relative z-10">
            <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/10 group-hover:rotate-12 transition-transform">
              <MessageSquare className="w-10 h-10 text-violet-500/40" />
            </div>
            <h3 className="text-white font-bold text-lg mb-1">Tin nhắn nội bộ</h3>
            <p className="text-white/20 text-sm max-w-xs">Chọn một cuộc trò chuyện từ danh sách bên trái hoặc bắt đầu cuộc trò chuyện mới.</p>
          </div>
        </div>
      )}

      {/* User Selection Modal */}
      <Modal
        isOpen={showAddMember}
        onClose={() => setShowAddMember(false)}
        title={isCreatingGroup ? "Tạo nhóm mới" : "Bắt đầu trò chuyện"}
        description={isCreatingGroup ? "Chọn các thành viên và đặt tên nhóm." : "Chọn nhân viên để nhắn tin riêng hoặc tạo nhóm."}
      >
        <div className="space-y-4 pt-4">
          <div className="flex gap-2">
            <button 
              onClick={() => setIsCreatingGroup(false)}
              className={cn('flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all', !isCreatingGroup ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/40' : 'bg-white/5 text-white/40 hover:bg-white/10')}
            >
              Nhắn tin riêng
            </button>
            <button 
              onClick={() => setIsCreatingGroup(true)}
              className={cn('flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all', isCreatingGroup ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/40' : 'bg-white/5 text-white/40 hover:bg-white/10')}
            >
              Tạo nhóm
            </button>
          </div>

          {isCreatingGroup && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
              <p className="text-[10px] font-black text-white/40 uppercase ml-1">Tên nhóm</p>
              <input 
                className="input w-full bg-white/5 border-white/10 focus:border-violet-500/50" 
                placeholder="Ví dụ: Nhóm Bếp, Ca Chiều..." 
                value={groupName}
                onChange={e => setGroupName(e.target.value)}
              />
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[10px] font-black text-white/40 uppercase ml-1">
              {isCreatingGroup ? `Đã chọn ${selectedUserIds.length} thành viên` : "Tìm nhân viên"}
            </p>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input 
                className="input pl-9 text-sm w-full bg-white/5 border-white/10" 
                placeholder="Tìm nhân viên..." 
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
            {users.filter((u: any) => u.id !== user?.id && u.fullName.toLowerCase().includes(userSearch.toLowerCase())).map((u: any) => {
              const isSelected = selectedUserIds.includes(u.id);
              return (
                <button
                  key={u.id}
                  onClick={() => isCreatingGroup ? toggleUserSelection(u.id) : createDMMutation.mutate(u.id)}
                  className={cn('w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left border',
                    isSelected ? 'bg-violet-600/20 border-violet-500/50 shadow-inner' : 'hover:bg-white/5 border-transparent'
                  )}
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                    {u.fullName.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="text-white text-sm font-medium">{u.fullName}</p>
                    <p className="text-[10px] text-white/40 uppercase font-black">{u.role}</p>
                  </div>
                  {isCreatingGroup && (
                    <div className={cn('w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all', isSelected ? 'bg-violet-600 border-violet-400' : 'border-white/10')}>
                      {isSelected && <Plus className="w-3 h-3 text-white rotate-45" />}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {isCreatingGroup && (
            <button 
              onClick={handleCreateAction}
              disabled={!groupName.trim() || selectedUserIds.length === 0}
              className={cn('w-full py-3 rounded-2xl font-bold transition-all mt-2', 
                (groupName.trim() && selectedUserIds.length > 0) ? 'bg-violet-600 text-white shadow-lg hover:bg-violet-500 active:scale-95' : 'bg-white/5 text-white/10'
              )}
            >
              Tạo nhóm ngay
            </button>
          )}
        </div>
      </Modal>
    </div>
  );
}
