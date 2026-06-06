export interface User {
  id: string;
  tenantId: string | null;
  email: string | null;
  phone: string | null;
  fullName: string;
  role: 'SYSTEM_OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF' | 'KITCHEN';
  avatarUrl: string | null;
  isActive: boolean;
  isLocked: boolean;
  mustChangePass: boolean;
  fcmToken: string | null;
  startDate?: string;
  hourlyRate?: number;
  baseSalary?: number;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  bannerUrl?: string;
  primaryColor?: string;
  brandName?: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'DELETED';
  plan: 'BASIC' | 'PRO' | 'ENTERPRISE';
  serviceStartAt: string;
  serviceEndAt: string;
  vatRate: number;
  serviceCharge: number;
  wifiIpWhitelist?: string[];
}

export interface Order {
  id: string;
  tenantId: string;
  tableId: string;
  customerName?: string;
  customerPhone?: string;
  type: 'QR_ORDER' | 'MANUAL';
  status: 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';
  subtotal: number;
  vatAmount: number;
  serviceCharge: number;
  discountAmount: number;
  totalAmount: number;
  isFree: boolean;
  note?: string;
  confirmedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  createdAt: string;
  items: OrderItem[];
  table?: { name: string };
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  menuItemName: string;
  menuItemPrice: number;
  quantity: number;
  note?: string;
  status: 'PENDING' | 'COOKING' | 'DONE' | 'CANCELLED';
  isFree: boolean;
  cookingAt?: string;
  doneAt?: string;
}

export interface MenuItem {
  id: string;
  tenantId: string;
  categoryId: string;
  name: string;
  description?: string;
  imageUrl?: string;
  price: number;
  costPrice: number;
  isAvailable: boolean;
  isHidden: boolean;
  sortOrder: number;
  category?: { name: string };
}

export interface Table {
  id: string;
  tenantId: string;
  name: string;
  location?: string;
  capacity: number;
  status: 'EMPTY' | 'SERVING' | 'BILLING' | 'CLEANING' | 'RESERVED';
  isHidden: boolean;
  qrToken: string;
  defaultEnabled: boolean;
}
