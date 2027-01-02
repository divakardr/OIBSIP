import React, { useState } from 'react';
import { ShieldCheck, Lock, CheckCircle2, XCircle, Loader2, X } from 'lucide-react';
import { formatCurrency } from '../utils/format';

export default function RazorpayModal({
  open,
  orderData,
  user,
  onSuccess,
  onFailure,
  onClose,
}) {
  const [processing, setProcessing] = useState(false);

  if (!open || !orderData) return null;

  const handleAction = async (type) => {
    setProcessing(true);
    try {
      if (type === 'success') {
        await onSuccess();
      } else {
        await onFailure('Payment failed in Razorpay Test Mode simulator.');
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#E8E0D5] overflow-hidden">
        {/* Razorpay-inspired header */}
        <div className="bg-[#0B2240] text-white px-6 py-5 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-[#3395FF] flex items-center justify-center font-display font-bold text-lg">
                P
              </div>
              <div>
                <p className="font-semibold text-base leading-tight">PizzaHub Checkout</p>
                <p className="text-xs text-sky-200/90 font-mono">{orderData.orderNumber}</p>
              </div>
            </div>
            <p className="mt-4 text-2xl font-bold tracking-tight">
              {formatCurrency(orderData.pricing.total)}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={processing}
            className="text-white/70 hover:text-white transition-colors cursor-pointer"
            aria-label="Close payment window"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Test mode banner */}
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 flex items-center gap-2 text-xs font-medium text-amber-900">
          <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>TEST MODE</strong> · Razorpay Simulator (no real money charged). Add{' '}
            <code className="font-mono text-[11px]">RAZORPAY_KEY_ID</code> to enable live test SDK.
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] p-4 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#78716C]">Customer</span>
              <span className="font-medium text-[#1C1917]">{user?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#78716C]">Email</span>
              <span className="font-medium text-[#1C1917]">{user?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#78716C]">Gateway Order ID</span>
              <span className="font-mono text-xs text-[#1C1917]">{orderData.razorpay.orderId}</span>
            </div>
          </div>

          <p className="text-sm text-[#78716C] text-center">
            Choose a test payment outcome below. Clicking <strong>Success</strong> verifies an HMAC-SHA256 signature on the server, decrements inventory stock, and starts live tracking.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => handleAction('success')}
              disabled={processing}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#2E6F40] hover:bg-[#245933] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {processing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Success
            </button>
            <button
              onClick={() => handleAction('failure')}
              disabled={processing}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-red-50 text-[#C83E2B] border border-red-200 font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              Simulate Failure
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#78716C]">
            <Lock className="w-3 h-3" />
            <span>Secured with server-side HMAC-SHA256 signature verification</span>
          </div>
        </div>
      </div>
    </div>
  );
}
