import { useState, useEffect } from 'react';
import { 
  QrCode, CheckCircle2, XCircle, ArrowLeft, 
  Loader2, AlertTriangle, Shield, Clock, Receipt, 
  Smartphone, Scan, Building2
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { QRScanner } from './QRScanner';
import { Receipt as ReceiptComponent } from './Receipt';
import { useStore } from '@/store/useStore';
import { formatIDR, formatDateTime } from '@/utils/helpers';
import type { Transaction, TransactionStatus } from '@/types';
import { cn } from '@/utils/cn';

interface PaymentFlowProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
}

type Step = 'summary' | 'scanning' | 'confirm' | 'processing' | 'success' | 'failed';

const STATUS_TO_STEP: Record<TransactionStatus, Step> = {
  'INITIATED': 'summary',
  'SCANNING': 'scanning',
  'SCANNED': 'confirm',
  'CONFIRMED': 'processing',
  'PROCESSING': 'processing',
  'COMPLETED': 'success',
  'FAILED': 'failed',
  'EXPIRED': 'failed'
};

const STEP_INFO = [
  { key: 'summary', label: 'Ringkasan', icon: Receipt },
  { key: 'scanning', label: 'Scan QR', icon: Scan },
  { key: 'confirm', label: 'Konfirmasi', icon: Shield },
  { key: 'processing', label: 'Proses', icon: Loader2 }
];

export function PaymentFlow({ isOpen, onClose, transaction }: PaymentFlowProps) {
  const [step, setStep] = useState<Step>('summary');
  const [scannedQRData, setScannedQRData] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(300); // 5 minutes
  const { updateTransactionStatus, completeTransaction, failTransaction, showToast, activeTransaction, setActiveTransaction } = useStore();
  
  // Sync step with transaction status
  useEffect(() => {
    if (!activeTransaction) return;
    setStep(STATUS_TO_STEP[activeTransaction.status] || 'summary');
  }, [activeTransaction?.status]);
  
  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      setStep('summary');
      setScannedQRData(null);
      setCountdown(300);
    }
  }, [isOpen]);
  
  // Countdown timer for payment
  useEffect(() => {
    if (!isOpen || activeTransaction?.status === 'COMPLETED' || activeTransaction?.status === 'FAILED') return;
    
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          if (activeTransaction && step !== 'success') {
            failTransaction(activeTransaction.transactionId, 'Waktu pembayaran habis');
            showToast('Waktu pembayaran habis. Transaksi dibatalkan.', 'error');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [isOpen, step, activeTransaction, failTransaction, showToast]);
  
  if (!transaction || !activeTransaction) return null;
  
  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };
  
  const getStepIndex = (s: Step) => {
    const idx = STEP_INFO.findIndex(info => info.key === s);
    return idx >= 0 ? idx : 0;
  };
  
  const handleStartScan = () => {
    updateTransactionStatus(transaction.transactionId, 'SCANNING');
    setStep('scanning');
  };
  
  const handleScanSuccess = (data: string) => {
    setScannedQRData(data);
    updateTransactionStatus(transaction.transactionId, 'SCANNED', data);
    setStep('confirm');
    showToast('QR berhasil dipindai. Silakan konfirmasi pembayaran.', 'success');
  };
  
  const handleConfirmPayment = () => {
    updateTransactionStatus(transaction.transactionId, 'CONFIRMED');
    updateTransactionStatus(transaction.transactionId, 'PROCESSING');
    setStep('processing');
    
    // Simulate payment processing with realistic delay
    setTimeout(() => {
      completeTransaction(transaction.transactionId);
      setStep('success');
      showToast('Pembayaran Anda telah berhasil diproses.', 'success');
    }, 3000);
  };
  
  const handleCancelPayment = () => {
    failTransaction(transaction.transactionId, 'Dibatalkan oleh pengguna');
    setStep('failed');
    showToast('Transaksi dibatalkan.', 'error');
  };
  
  const handleClose = () => {
    if (step === 'processing') {
      showToast('Mohon tunggu, transaksi sedang diproses.', 'info');
      return;
    }
    
    if (step !== 'success' && step !== 'failed') {
      failTransaction(transaction.transactionId, 'Pembayaran tidak diselesaikan');
    }
    setActiveTransaction(null);
    onClose();
  };
  
  const handleFinish = () => {
    setActiveTransaction(null);
    onClose();
  };
  
  return (
    <Modal isOpen={isOpen} onClose={handleClose} showCloseButton={step !== 'processing'} className="max-w-2xl">
      <div className="overflow-y-auto max-h-[90vh]">
        {/* Header with Timer */}
        {step !== 'success' && step !== 'failed' && (
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-4">
            <div className="flex items-center justify-between text-white">
              <div>
                <p className="text-emerald-100 text-sm font-medium">Batas Waktu Pembayaran</p>
                <p className="text-3xl font-mono font-bold">{formatCountdown(countdown)}</p>
              </div>
              <div className="text-right">
                <p className="text-emerald-100 text-sm">Total Pembayaran</p>
                <p className="text-2xl font-bold">{formatIDR(activeTransaction.amount)}</p>
              </div>
            </div>
          </div>
        )}
        
        {/* Progress Steps */}
        {step !== 'success' && step !== 'failed' && (
          <div className="px-6 py-4 bg-gray-50 border-b">
            <div className="flex items-center justify-between">
              {STEP_INFO.map((info, i) => {
                const currentIdx = getStepIndex(step);
                const isActive = i === currentIdx;
                const isCompleted = i < currentIdx;
                const Icon = info.icon;
                
                return (
                  <div key={info.key} className="flex items-center flex-1">
                    <div className="flex flex-col items-center">
                      <div className={cn(
                        'w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300',
                        isActive && 'bg-emerald-600 text-white shadow-lg shadow-emerald-200 animate-success-pulse',
                        isCompleted && 'bg-emerald-500 text-white',
                        !isActive && !isCompleted && 'bg-gray-200 text-gray-400'
                      )}>
                        {isCompleted ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <Icon className={cn('w-5 h-5', isActive && info.key === 'processing' && 'animate-spin')} />
                        )}
                      </div>
                      <p className={cn(
                        'text-xs font-semibold mt-2 text-center',
                        isActive && 'text-emerald-600',
                        isCompleted && 'text-emerald-600',
                        !isActive && !isCompleted && 'text-gray-400'
                      )}>
                        {info.label}
                      </p>
                    </div>
                    {i < STEP_INFO.length - 1 && (
                      <div className={cn(
                        'flex-1 h-1 mx-2 rounded-full transition-all duration-300',
                        i < currentIdx ? 'bg-emerald-500' : 'bg-gray-200'
                      )} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        
        {/* Step: Summary */}
        {step === 'summary' && (
          <div className="p-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-float">
                <QrCode className="w-10 h-10 text-emerald-600" />
              </div>
              <h2 className="text-2xl font-black text-gray-800 mb-2">Konfirmasi Pembayaran</h2>
              <p className="text-gray-500">Pastikan data booking sudah benar sebelum melanjutkan.</p>
            </div>
            
            {/* Transaction Info Cards */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-gray-50 rounded-2xl p-4">
                <p className="text-gray-500 text-xs font-medium mb-1">Transaction ID</p>
                <p className="font-mono font-bold text-gray-800 text-sm">{activeTransaction.transactionId}</p>
              </div>
              <div className="bg-gray-50 rounded-2xl p-4">
                <p className="text-gray-500 text-xs font-medium mb-1">Invoice</p>
                <p className="font-mono font-bold text-gray-800 text-sm break-all">{activeTransaction.invoiceNumber}</p>
              </div>
            </div>
            
            {/* Kost Summary */}
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 mb-6">
              <div className="flex gap-4">
                <Building2 className="w-12 h-12 text-emerald-600 flex-shrink-0" />
                <div className="flex-1">
                  <h3 className="font-bold text-gray-800">{activeTransaction.kostName}</h3>
                  <p className="text-sm text-gray-600">{activeTransaction.kostAddress}</p>
                  <div className="flex items-center gap-4 mt-2 text-sm">
                    <span className="text-emerald-600 font-semibold">
                      <Clock className="w-4 h-4 inline mr-1" />
                      {activeTransaction.months} bulan
                    </span>
                    <span className="text-gray-500">
                      {activeTransaction.type}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Price Breakdown */}
            <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-6">
              <h4 className="font-bold text-gray-800 mb-4">Rincian Pembayaran</h4>
              <div className="space-y-3">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal ({activeTransaction.months} bulan)</span>
                  <span className="font-semibold">{formatIDR(activeTransaction.subtotal)}</span>
                </div>
                {activeTransaction.discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Diskon Promo</span>
                    <span className="font-semibold">- {formatIDR(activeTransaction.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Biaya Admin</span>
                  <span className="font-semibold">{formatIDR(activeTransaction.adminFee)}</span>
                </div>
                <div className="border-t border-dashed pt-3 flex justify-between">
                  <span className="font-bold text-gray-800 text-lg">Total Pembayaran</span>
                  <span className="font-black text-emerald-600 text-xl">{formatIDR(activeTransaction.amount)}</span>
                </div>
              </div>
            </div>
            
            {/* Payment Method Info */}
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Smartphone className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-bold text-blue-800">Pembayaran via Scan QR (QRIS)</p>
                  <p className="text-blue-600 text-sm mt-1">
                    Gunakan kamera perangkat untuk memindai kode QR pembayaran. 
                    Pastikan kamera diizinkan mengakses.
                  </p>
                </div>
              </div>
            </div>
            
            {/* Security Notice */}
            <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3 mb-6">
              <Shield className="w-5 h-5 text-emerald-600" />
              <p className="text-sm text-gray-600">
                Transaksi ini dilindungi dan dienkripsi dengan standar keamanan tinggi.
              </p>
            </div>
            
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={handleClose}>
                Batalkan
              </Button>
              <Button variant="primary" className="flex-1 py-4" onClick={handleStartScan}>
                <Scan className="w-5 h-5" />
                Bayar Sekarang
              </Button>
            </div>
          </div>
        )}
        
        {/* Step: Scanning */}
        {step === 'scanning' && (
          <div className="p-6">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-black text-gray-800 mb-2">Scan QR Pembayaran</h2>
              <p className="text-gray-500">Arahkan kamera ke kode QR untuk melanjutkan pembayaran.</p>
            </div>
            
            <QRScanner
              isActive={step === 'scanning'}
              onScanSuccess={handleScanSuccess}
              onScanError={(err) => console.error('Scan error:', err)}
            />
            
            {/* Instructions */}
            <div className="mt-6 bg-amber-50 border border-amber-100 rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                <div className="text-sm">
                  <p className="font-bold text-amber-800 mb-1">Tips Scan QR:</p>
                  <ul className="text-amber-700 space-y-1">
                    <li>• Pastikan pencahayaan cukup</li>
                    <li>• Posisikan QR di tengah frame</li>
                    <li>• Jaga jarak 15-30 cm dari QR</li>
                  </ul>
                </div>
              </div>
            </div>
            
            <div className="mt-6">
              <Button variant="outline" className="w-full" onClick={() => setStep('summary')}>
                <ArrowLeft className="w-5 h-5" />
                Kembali
              </Button>
            </div>
          </div>
        )}
        
        {/* Step: Confirm */}
        {step === 'confirm' && (
          <div className="p-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-success-pulse">
                <CheckCircle2 className="w-10 h-10 text-emerald-600" />
              </div>
              <h2 className="text-2xl font-black text-gray-800 mb-2">QR Berhasil Dipindai</h2>
              <p className="text-gray-500">Konfirmasi untuk menyelesaikan pembayaran Anda.</p>
            </div>
            
            {/* QR Validation Info */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-6">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-5 h-5 text-emerald-600" />
                <p className="text-emerald-800 font-bold">Data QR Terverifikasi</p>
              </div>
              <div className="bg-white rounded-xl p-3 mt-2">
                <p className="text-emerald-600 font-mono text-xs break-all">
                  {(scannedQRData || activeTransaction.qrData || '').slice(0, 80)}...
                </p>
              </div>
              <p className="text-emerald-700 text-xs mt-2">
                Divalidasi pada: {formatDateTime(activeTransaction.qrValidatedAt || new Date().toISOString())}
              </p>
            </div>
            
            {/* Final Amount */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-6 mb-6 text-white text-center">
              <p className="text-emerald-100 text-sm mb-1">Total Pembayaran</p>
              <p className="text-4xl font-black">{formatIDR(activeTransaction.amount)}</p>
              <p className="text-emerald-100 text-sm mt-2">
                Metode: {activeTransaction.paymentMethod} ({activeTransaction.paymentChannel})
              </p>
            </div>
            
            {/* Warning */}
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-amber-800 font-bold text-sm">Perhatian</p>
                  <p className="text-amber-700 text-sm mt-1">
                    Dengan menekan "Konfirmasi Pembayaran", Anda menyetujui bahwa transaksi ini 
                    bersifat final dan tidak dapat dibatalkan setelah diproses.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={handleCancelPayment}>
                Batalkan
              </Button>
              <Button variant="primary" className="flex-1 py-4" onClick={handleConfirmPayment}>
                <Shield className="w-5 h-5" />
                Konfirmasi Pembayaran
              </Button>
            </div>
          </div>
        )}
        
        {/* Step: Processing */}
        {step === 'processing' && (
          <div className="p-12">
            <div className="text-center">
              <div className="relative w-24 h-24 mx-auto mb-6">
                <div className="absolute inset-0 bg-emerald-100 rounded-full animate-ping opacity-25" />
                <div className="relative w-24 h-24 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
                  <Loader2 className="w-12 h-12 text-white animate-spin" />
                </div>
              </div>
              <h2 className="text-2xl font-black text-gray-800 mb-2">Memproses Pembayaran</h2>
              <p className="text-gray-600 mb-6">Mohon tunggu, transaksi Anda sedang diproses...</p>
              
              {/* Processing Steps */}
              <div className="bg-gray-50 rounded-2xl p-4 max-w-sm mx-auto">
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-emerald-600">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="text-sm font-semibold">Data QR terverifikasi</span>
                  </div>
                  <div className="flex items-center gap-3 text-emerald-600">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="text-sm font-semibold">Konfirmasi pembayaran</span>
                  </div>
                  <div className="flex items-center gap-3 text-amber-600">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm font-semibold">Memproses transaksi...</span>
                  </div>
                </div>
              </div>
              
              <p className="text-gray-400 text-sm mt-6">Jangan tutup halaman ini.</p>
            </div>
          </div>
        )}
        
        {/* Step: Success */}
        {step === 'success' && (
          <div className="p-6">
            <ReceiptComponent transaction={activeTransaction} onClose={handleFinish} />
          </div>
        )}
        
        {/* Step: Failed */}
        {step === 'failed' && (
          <div className="p-12">
            <div className="text-center">
              <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <XCircle className="w-14 h-14 text-red-500" />
              </div>
              <h2 className="text-2xl font-black text-gray-800 mb-2">Transaksi Gagal</h2>
              <p className="text-gray-600 mb-6">
                {activeTransaction.failReason || 'Transaksi tidak dapat diproses atau telah dibatalkan.'}
              </p>
              
              <div className="bg-gray-50 rounded-2xl p-4 mb-6 text-left max-w-sm mx-auto">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Transaction ID</span>
                    <span className="font-mono font-semibold text-gray-800">{activeTransaction.transactionId}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Status</span>
                    <span className="font-bold text-red-600">FAILED</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Waktu</span>
                    <span className="font-semibold text-gray-800">
                      {formatDateTime(activeTransaction.failedAt || activeTransaction.timestamp)}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-6 text-left max-w-sm mx-auto">
                <p className="text-blue-800 text-sm">
                  <strong>Butuh bantuan?</strong> Hubungi customer service kami di 
                  <span className="font-bold"> 0858-2000-1352</span> atau email ke 
                  <span className="font-bold"> support@kostapp.id</span>
                </p>
              </div>
              
              <Button variant="primary" className="w-full max-w-sm" onClick={handleFinish}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
