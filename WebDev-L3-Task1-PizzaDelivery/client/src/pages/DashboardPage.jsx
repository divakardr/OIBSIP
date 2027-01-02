import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, Search, ArrowRight, Radio, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import PizzaCard from '../components/PizzaCard';
import StatusStepper from '../components/StatusStepper';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency, ORDER_STATUS_META } from '../utils/format';

export default function DashboardPage() {
  const { user } = useAuth();
  const { addItem, openDrawer } = useCart();
  const { socket, connected } = useSocket();
  const toast = useToast();

  const [pizzas, setPizzas] = useState([]);
  const [activeOrders, setActiveOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [search, setSearch] = useState('');

  const fetchPizzas = useCallback(async () => {
    try {
      const res = await api.get('/pizzas');
      setPizzas(res.pizzas);
    } catch (err) {
      toast.error('Failed to load pizza menu');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const fetchActiveOrders = useCallback(async () => {
    if (!user || user.role !== 'user') return;
    try {
      const res = await api.get('/orders/my');
      const live = res.orders.filter((o) =>
        ['Order Received', 'In Kitchen', 'Sent to Delivery'].includes(o.status)
      );
      setActiveOrders(live);
    } catch {
      // ignore silently
    }
  }, [user]);

  useEffect(() => {
    fetchPizzas();
    fetchActiveOrders();
  }, [fetchPizzas, fetchActiveOrders]);

  // Real-time Socket.IO updates + polling fallback
  useEffect(() => {
    if (!user || user.role !== 'user') return undefined;

    const handleOrderUpdate = (updated) => {
      setActiveOrders((prev) => {
        const isLive = ['Order Received', 'In Kitchen', 'Sent to Delivery'].includes(updated.status);
        const exists = prev.some((o) => o._id === updated._id);
        if (!isLive) return prev.filter((o) => o._id !== updated._id);
        if (exists) return prev.map((o) => (o._id === updated._id ? updated : o));
        return [updated, ...prev];
      });
      toast.info(`Order ${updated.orderNumber}: ${updated.status}`);
    };

    if (socket) {
      socket.on('order:created', handleOrderUpdate);
      socket.on('order:statusUpdated', handleOrderUpdate);
    }

    const poll = setInterval(() => {
      if (!connected) fetchActiveOrders();
    }, 10000);

    return () => {
      if (socket) {
        socket.off('order:created', handleOrderUpdate);
        socket.off('order:statusUpdated', handleOrderUpdate);
      }
      clearInterval(poll);
    };
  }, [socket, connected, user, fetchActiveOrders, toast]);

  const handleAdd = (item) => {
    addItem(item);
    toast.success(`Added ${item.name} (${item.size})`);
    openDrawer();
  };

  const filtered = pizzas.filter((p) => {
    if (category !== 'All' && p.category !== category) return false;
    if (vegOnly && !p.isVeg) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Live Active Orders Banner */}
      {activeOrders.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Radio className={`w-4 h-4 ${connected ? 'text-[#2E6F40] animate-pulse' : 'text-amber-600'}`} />
              <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
                Live Order Status
              </h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-[#E8E0D5] text-[#78716C]">
                {connected ? 'Live' : 'Auto-sync'}
              </span>
            </div>
            <Link to="/orders" className="text-xs font-semibold text-[#C83E2B] hover:underline">
              View all orders
            </Link>
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            {activeOrders.slice(0, 2).map((order) => {
              const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META['Order Received'];
              return (
                <Link
                  key={order._id}
                  to={`/orders/${order._id}`}
                  className="bg-white rounded-2xl border border-[#E8E0D5] p-5 shadow-warm hover:border-[#C83E2B]/40 transition-colors block space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-[#78716C]">{order.orderNumber}</p>
                      <p className="text-sm font-semibold text-[#1C1917] mt-0.5">
                        {order.items.length} item{order.items.length > 1 ? 's' : ''} · {formatCurrency(order.pricing.total)}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${meta.bg} ${meta.text} ${meta.border}`}>
                      {order.status}
                    </span>
                  </div>
                  <StatusStepper status={order.status} compact />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Custom Builder CTA Banner */}
      <section className="rounded-3xl bg-[#1C1917] text-white p-7 sm:p-9 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="relative z-10 max-w-xl space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Interactive 4-Step Wizard
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
            {user ? `Hungry, ${user.name.split(' ')[0]}? ` : ''}Craft your own masterpiece.
          </h1>
          <p className="text-sm text-stone-300 leading-relaxed">
            Pick your crust, sauce, cheese, and fresh garden toppings with real-time stock checks and a live layered preview.
          </p>
        </div>
        <Link
          to="/builder"
          className="relative z-10 shrink-0 inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white font-semibold text-sm transition-colors shadow-lg"
        >
          <ChefHat className="w-4 h-4" />
          Open Pizza Builder
          <ArrowRight className="w-4 h-4" />
        </Link>
        <div className="absolute -right-12 -bottom-16 w-64 h-64 rounded-full bg-[#C83E2B]/20 blur-3xl pointer-events-none" />
      </section>

      {/* Filter & Search Bar */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Classic', 'Specialty', 'Vegetarian', 'Spicy'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-white text-[#57534E] border-[#E8E0D5] hover:border-[#1C1917]/30'
                }`}
              >
                {cat}
              </button>
            ))}
            <button
              onClick={() => setVegOnly((v) => !v)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                vegOnly
                  ? 'bg-[#2E6F40] text-white border-[#2E6F40]'
                  : 'bg-white text-[#2E6F40] border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              Veg Only
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pizzas..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E8E0D5] bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/25 focus:border-[#C83E2B] text-sm"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading fresh menu..." />
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E8E0D5] p-12 text-center">
            <p className="font-display text-xl font-semibold text-[#1C1917]">No pizzas match your filter</p>
            <p className="text-sm text-[#78716C] mt-1">Try clearing your search or switching category.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((pizza) => (
              <PizzaCard key={pizza._id} pizza={pizza} onAdd={handleAdd} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
