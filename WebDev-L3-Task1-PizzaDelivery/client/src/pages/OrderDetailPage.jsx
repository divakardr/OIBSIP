import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Radio, MapPin, CreditCard, Clock } from 'lucide-react';
import { api } from '../api/client';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import StatusStepper from '../components/StatusStepper';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency, formatDateTime, ORDER_STATUS_META } from '../utils/format';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { socket, connected } = useSocket();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrder = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    const onUpdate = (updated) => {
      if (updated._id === id) {
        setOrder(updated);
        toast.info(`Status updated: ${updated.status}`);
      }
    };
    if (socket) {
      socket.on('order:statusUpdated', onUpdate);
    }
    const poll = setInterval(() => {
      if (!connected) loadOrder();
    }, 8000);
    return () => {
      if (socket) socket.off('order:statusUpdated', onUpdate);
      clearInterval(poll);
    };
  }, [socket, connected, id, loadOrder, toast]);

  if (loading) return <LoadingSpinner fullScreen label="Loading order details..." />;
  if (error || !order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="font-display text-2xl font-semibold text-[#1C1917]">Order not found</p>
        <p className="text-sm text-[#78716C]">{error}</p>
        <Link to="/orders" className="inline-block px-5 py-2.5 rounded-xl bg-[#1C1917] text-white text-sm font-semibold">
          Back to Orders
        </Link>
      </div>
    );
  }

  const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META['Order Received'];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#78716C] hover:text-[#1C1917]"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to My Orders
      </Link>

      {/* Live Status Card */}
      <section className="bg-white rounded-3xl border border-[#E8E0D5] p-6 sm:p-8 shadow-warm-lg space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#78716C]">
              <span className="font-mono font-semibold">{order.orderNumber}</span>
              <span>·</span>
              <span>{formatDateTime(order.createdAt)}</span>
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#1C1917] mt-1">
              Tracking your pizza
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${meta.bg} ${meta.text} ${meta.border}`}>
              {order.status}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E8E0D5] text-[11px] font-medium text-[#78716C]">
              <Radio className={`w-3 h-3 ${connected ? 'text-[#2E6F40] animate-pulse' : 'text-amber-500'}`} />
              {connected ? 'Live' : 'Polling'}
            </span>
          </div>
        </div>

        <StatusStepper status={order.status} />

        {/* Status Timeline */}
        <div className="pt-4 border-t border-[#F2ECE1] space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Activity Log
          </p>
          <div className="space-y-2">
            {[...order.statusHistory].reverse().map((entry, idx) => (
              <div key={idx} className="flex items-start justify-between gap-3 text-sm">
                <div>
                  <span className="font-semibold text-[#1C1917]">{entry.status}</span>
                  {entry.note && <span className="text-[#78716C]"> — {entry.note}</span>}
                </div>
                <span className="text-xs text-[#A8A29E] whitespace-nowrap">
                  {formatDateTime(entry.updatedAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid md:grid-cols-12 gap-6">
        {/* Items */}
        <section className="md:col-span-7 bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#1C1917]">Order Items</h2>
          <div className="divide-y divide-[#F2ECE1]">
            {order.items.map((item, idx) => (
              <div key={idx} className="py-3 first:pt-0 last:pb-0 flex gap-3">
                <img
                  src={item.image || '/images/margherita.jpg'}
                  alt={item.name}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#F2ECE1]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <p className="font-semibold text-sm text-[#1C1917]">
                      {item.quantity}× {item.name}
                    </p>
                    <p className="font-bold text-sm text-[#1C1917]">
                      {formatCurrency(item.lineTotal)}
                    </p>
                  </div>
                  <p className="text-xs text-[#78716C] mt-0.5">
                    {item.size} · {item.customization?.base?.name} · {item.customization?.sauce?.name} · {item.customization?.cheese?.name}
                  </p>
                  {item.customization?.veggies?.length > 0 && (
                    <p className="text-xs text-[#78716C]">
                      Veggies: {item.customization.veggies.map((v) => v.name).join(', ')}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-[#E8E0D5] space-y-1 text-sm">
            <div className="flex justify-between text-[#78716C]">
              <span>Subtotal</span>
              <span>{formatCurrency(order.pricing.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#78716C]">
              <span>Delivery</span>
              <span>{order.pricing.deliveryFee === 0 ? 'FREE' : formatCurrency(order.pricing.deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-[#78716C]">
              <span>GST (5%)</span>
              <span>{formatCurrency(order.pricing.tax)}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-[#1C1917] pt-2">
              <span>Total Paid</span>
              <span className="text-[#C83E2B]">{formatCurrency(order.pricing.total)}</span>
            </div>
          </div>
        </section>

        {/* Address & Payment */}
        <div className="md:col-span-5 space-y-4">
          <section className="bg-white rounded-2xl border border-[#E8E0D5] p-5 shadow-warm space-y-2">
            <h3 className="font-semibold text-sm text-[#1C1917] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#C83E2B]" /> Delivery Address
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              {order.deliveryAddress.line1}
              {order.deliveryAddress.line2 ? `, ${order.deliveryAddress.line2}` : ''}
              <br />
              {order.deliveryAddress.city}
              {order.deliveryAddress.state ? `, ${order.deliveryAddress.state}` : ''} — {order.deliveryAddress.pincode}
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-[#E8E0D5] p-5 shadow-warm space-y-2">
            <h3 className="font-semibold text-sm text-[#1C1917] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#2E6F40]" /> Payment Info
            </h3>
            <div className="text-xs space-y-1 text-[#57534E]">
              <p>
                Status:{' '}
                <span className="font-semibold uppercase text-[#2E6F40]">{order.payment.status}</span>
              </p>
              <p>
                Payment ID:{' '}
                <span className="font-mono text-[#1C1917]">{order.payment.razorpayPaymentId || '—'}</span>
              </p>
              <p>
                Mode: <span className="capitalize">{order.payment.mode.replace('_', ' ')}</span>
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
