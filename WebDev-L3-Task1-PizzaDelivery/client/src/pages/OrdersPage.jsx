import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Radio, ArrowRight, ShoppingBag } from 'lucide-react';
import { api } from '../api/client';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import StatusStepper from '../components/StatusStepper';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency, formatDateTime, ORDER_STATUS_META } from '../utils/format';

export default function OrdersPage() {
  const { socket, connected } = useSocket();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders/my');
      setOrders(res.orders);
    } catch (err) {
      toast.error('Could not load your orders');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const onUpdate = (updated) => {
      setOrders((prev) => {
        const exists = prev.some((o) => o._id === updated._id);
        return exists ? prev.map((o) => (o._id === updated._id ? updated : o)) : [updated, ...prev];
      });
      toast.info(`Order ${updated.orderNumber} is now "${updated.status}"`);
    };

    if (socket) {
      socket.on('order:created', onUpdate);
      socket.on('order:statusUpdated', onUpdate);
    }
    const poll = setInterval(() => {
      if (!connected) loadOrders();
    }, 10000);

    return () => {
      if (socket) {
        socket.off('order:created', onUpdate);
        socket.off('order:statusUpdated', onUpdate);
      }
      clearInterval(poll);
    };
  }, [socket, connected, loadOrders, toast]);

  if (loading) return <LoadingSpinner fullScreen label="Loading your orders..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">My Orders</h1>
          <p className="text-sm text-[#78716C] mt-1">
            Real-time status tracking straight from our kitchen to your doorstep.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#E8E0D5] text-xs font-semibold text-[#57534E] self-start">
          <Radio className={`w-3.5 h-3.5 ${connected ? 'text-[#2E6F40] animate-pulse' : 'text-amber-500'}`} />
          {connected ? 'Live updates connected' : 'Auto-refreshing'}
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E8E0D5] p-14 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D5] flex items-center justify-center mx-auto text-[#A8A29E]">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#1C1917]">No orders yet</h2>
          <p className="text-sm text-[#78716C]">Your completed orders and live tracking timeline will appear here.</p>
          <Link
            to="/builder"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C83E2B] text-white text-sm font-semibold"
          >
            Build Your First Pizza <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META['Order Received'];
            return (
              <Link
                key={order._id}
                to={`/orders/${order._id}`}
                className="block bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm hover:border-[#C83E2B]/40 transition-all space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-[#78716C]">{order.orderNumber}</p>
                    <p className="font-semibold text-[#1C1917] mt-0.5">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>
                    <p className="text-xs text-[#78716C] mt-1">{formatDateTime(order.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-lg text-[#1C1917]">
                      {formatCurrency(order.pricing.total)}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${meta.bg} ${meta.text} ${meta.border}`}>
                      {order.status}
                    </span>
                  </div>
                </div>

                {order.status !== 'Cancelled' && (
                  <StatusStepper status={order.status} compact />
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
