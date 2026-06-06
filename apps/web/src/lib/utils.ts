import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = 'VND') {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency }).format(amount);
}

export function formatDate(date: string | Date, format = 'dd/MM/yyyy HH:mm') {
  const d = new Date(date);
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export function timeAgo(date: string | Date) {
  const now = Date.now();
  const then = new Date(date).getTime();
  const diff = now - then;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return Math.floor(hours / 24) + ' ngày trước';
}

export function orderStatusLabel(status: string) {
  const labels: Record<string, string> = {
    PENDING_CONFIRMATION: '⏳ Chờ xác nhận',
    CONFIRMED: '✅ Đã xác nhận',
    IN_PROGRESS: '🔥 Đang chế biến',
    COMPLETED: '✔️ Hoàn thành',
    CANCELLED: '❌ Đã hủy',
    REJECTED: '🚫 Từ chối',
  };
  return labels[status] || status;
}

export function tableStatusLabel(status: string) {
  const labels: Record<string, { label: string; color: string }> = {
    EMPTY: { label: 'Trống', color: 'text-white/40' },
    SERVING: { label: 'Đang phục vụ', color: 'text-green-400' },
    BILLING: { label: 'Đang tính tiền', color: 'text-yellow-400' },
    CLEANING: { label: 'Đang dọn', color: 'text-blue-400' },
    RESERVED: { label: 'Đã đặt trước', color: 'text-purple-400' },
  };
  return labels[status] || { label: status, color: 'text-white/40' };
}
