export interface User {
  id: string;
  name: string;
  username: string;
  contact: string;
  password: string;
  photo: string;
  role: 'admin' | 'user';
  createdAt: string;
  lastLogin?: string;
}

export interface Kost {
  id: number;
  name: string;
  type: 'Putri' | 'Putra' | 'Campur';
  loc: string;
  address: string;
  price: number;
  img: string;
  images: string[];
  fac: string[];
  rating: number;
  reviews: number;
  verified: boolean;
  promo: boolean;
  promoPercent?: number;
  available: boolean;
  rooms: number;
  description: string;
  owner: string;
  ownerPhone: string;
  createdAt: string;
  updatedAt: string;
}

export type TransactionStatus = 
  | 'INITIATED' 
  | 'SCANNING' 
  | 'SCANNED' 
  | 'CONFIRMED' 
  | 'PROCESSING'
  | 'COMPLETED' 
  | 'FAILED'
  | 'EXPIRED';

export interface Transaction {
  id: string;
  transactionId: string;
  referenceNumber: string;
  invoiceNumber: string;
  timestamp: string;
  amount: number;
  subtotal: number;
  discount: number;
  adminFee: number;
  paymentMethod: string;
  paymentChannel: string;
  status: TransactionStatus;
  userId: string;
  userName: string;
  username: string;
  contact: string;
  kostId: number;
  kostName: string;
  kostAddress: string;
  loc: string;
  type: string;
  months: number;
  startDate: string;
  endDate: string;
  qrScanned: boolean;
  qrData?: string;
  qrValidatedAt?: string;
  confirmedAt?: string;
  completedAt?: string;
  failedAt?: string;
  failReason?: string;
  metadata?: {
    deviceInfo?: string;
    ipAddress?: string;
    userAgent?: string;
  };
}

export interface Booking {
  id: string;
  createdAt: string;
  status: 'pending' | 'approved' | 'canceled' | 'completed';
  userId: string;
  userName: string;
  username: string;
  contact: string;
  kostId: number;
  kostName: string;
  kostAddress: string;
  loc: string;
  type: string;
  months: number;
  startDate: string;
  endDate: string;
  payment: string;
  subtotal: number;
  discount: number;
  adminFee: number;
  total: number;
  transactionId?: string;
  invoiceNumber?: string;
  notes?: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'ewallet' | 'bank' | 'qris' | 'cash';
  icon: string;
  fee: number;
  minAmount: number;
  maxAmount: number;
  enabled: boolean;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'booking' | 'payment' | 'promo' | 'system';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  actionUrl?: string;
}
