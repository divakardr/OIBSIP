import React, { useEffect, useState, useCallback } from 'react';
import { Search, MapPin, ChevronRight } from 'lucide-react';
import { api } from '../../api/client';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatCurrency, formatDateTime, ORDER_STATUS_META } from '../../utils/format';

const STATUS_OPTIONS = ['Order Received', 'In Kitchen', 'Sent to Delivery', 'Delivered'];

export default function AdminOrdersPage() {
  const { socket } = useSocket();
  const toast = useToast();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/admin/orders');
      setOrders(res.orders);
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    const onOrderChange = (order) => {
      setOrders((prev) => {
        const exists = prev.some((o) => o._id === order._id);
        return exists ? prev.map((o) => (o._id === order._id ? order : o)) : [order, ...prev];
      });
    };
    socket.on('order:created', onOrderChange);
    socket.on('order:statusUpdated', onOrderChange);
    return () => {
      socket.off('order:created', onOrderChange);
      socket.off('order:statusUpdated', onOrderChange);
    };
  }, [socket]);

  const updateStatus = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await api.patch(`/admin/orders/${orderId}/status`, { status: nextStatus });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingId('');
    }
  };

  if (loading) return <LoadingSpinner label="Loading orders..." />;

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'All' && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            Order Management
          </h1>
          <p className="text-sm text-[#78716C] mt-1">
            Updating an order status notifies the customer dashboard in real time.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order # or customer..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E8E0D5] bg-white text-sm"
          />
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['All', ...STATUS_OPTIONS].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              statusFilter === st
                ? 'bg-[#1C1917] text-white border-[#1C1917]'
                : 'bg-white text-[#57534E] border-[#E8E0D5] hover:border-[#1C1917]/30'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E0D5] p-12 text-center text-sm text-[#78716C]">
          No matching orders found.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META['Order Received'];
            const currentIdx = STATUS_OPTIONS.indexOf(order.status);
            const nextStatus = currentIdx >= 0 && currentIdx < STATUS_OPTIONS.length - 1 ? STATUS_OPTIONS[currentIdx + 1] : null;

            return (
              <article key={order._id} className="bg-white rounded-2xl border border-[#E8E0D5] p-5 shadow-warm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-bold text-[#1C1917]">
                        {order.orderNumber}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.bg} ${meta.text} ${meta.border}`}>
                        {order.status}
                      </span>
                      <span className="text-xs text-[#78716C]">{formatDateTime(order.createdAt)}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#44403C] mt-1">
                      {order.customerName} · <span className="font-normal text-[#78716C]">{order.customerEmail}</span>
                    </p>
                    <p className="text-xs text-[#78716C] mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {order.deliveryAddress.line1}, {order.deliveryAddress.city} — {order.deliveryAddress.pincode}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-2xl font-bold text-[#1C1917] mr-2">
                      {formatCurrency(order.pricing.total)}
                    </span>
                    <select
                      disabled={updatingId === order._id}
                      value={order.status}
                      onChange={(e) => updateStatus(order._id, e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] text-xs font-semibold cursor-pointer"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    {nextStatus && (
                      <button
                        disabled={updatingId === order._id}
                        onClick={() => updateStatus(order._id, nextStatus)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        Move to {nextStatus} <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Line items */}
                <div className="pt-3 border-t border-[#F2ECE1] grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E0D5] text-xs space-y-1">
                      <div className="flex justify-between font-semibold text-[#1C1917]">
                        <span>{item.quantity}× {item.name}</span>
                        <span>{formatCurrency(item.lineTotal)}</span>
                      </div>
                      <p className="text-[#78716C]">
                        {item.size} · {item.customization?.base?.name} · {item.customization?.sauce?.name} · {item.customization?.cheese?.name}
                      </p>
                      {item.customization?.veggies?.length > 0 && (
                        <p className="text-[#78716C]">
                          +{item.customization.veggies.map((v) => v.name).join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
