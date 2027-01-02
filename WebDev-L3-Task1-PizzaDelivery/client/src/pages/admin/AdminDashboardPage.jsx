import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, ShoppingBag, AlertTriangle, Users, ArrowRight, Bell } from 'lucide-react';
import { api } from '../../api/client';
import { useSocket } from '../../context/SocketContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatCurrency, formatDateTime, ORDER_STATUS_META } from '../../utils/format';

export default function AdminDashboardPage() {
  const { socket } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    socket.on('order:created', load);
    socket.on('order:statusUpdated', load);
    socket.on('inventory:updated', load);
    return () => {
      socket.off('order:created', load);
      socket.off('order:statusUpdated', load);
      socket.off('inventory:updated', load);
    };
  }, [socket, load]);

  if (loading || !data) return <LoadingSpinner label="Loading kitchen overview..." />;

  const kpis = [
    {
      label: "Today's Revenue",
      value: formatCurrency(data.kpis.todayRevenue),
      sub: `Total ${formatCurrency(data.kpis.totalRevenue)}`,
      icon: IndianRupee,
      tone: 'text-[#2E6F40] bg-emerald-50 border-emerald-200',
    },
    {
      label: 'Active Orders',
      value: data.kpis.activeOrders,
      sub: `${data.kpis.totalOrders} total paid orders`,
      icon: ShoppingBag,
      tone: 'text-[#C83E2B] bg-red-50 border-red-200',
    },
    {
      label: 'Low Stock Alerts',
      value: data.kpis.lowStockCount,
      sub: `${data.kpis.outOfStockCount} out of stock`,
      icon: AlertTriangle,
      tone: data.kpis.lowStockCount > 0 ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-[#2E6F40] bg-emerald-50 border-emerald-200',
    },
    {
      label: 'Registered Customers',
      value: data.kpis.totalUsers,
      sub: `Cron: ${data.cron.expression}`,
      icon: Users,
      tone: 'text-sky-700 bg-sky-50 border-sky-200',
    },
  ];

  const totalOrders = Math.max(1, data.kpis.totalOrders);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            Kitchen Overview
          </h1>
          <p className="text-sm text-[#78716C] mt-1">
            Live revenue, incoming orders, and automated inventory health.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/inventory"
            className="px-4 py-2 rounded-xl bg-white border border-[#E8E0D5] text-xs font-semibold text-[#1C1917] hover:border-[#C83E2B]/40"
          >
            Manage Stock
          </Link>
          <Link
            to="/admin/orders"
            className="px-4 py-2 rounded-xl bg-[#C83E2B] text-white text-xs font-semibold hover:bg-[#A93121]"
          >
            Manage Orders
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white rounded-2xl border border-[#E8E0D5] p-5 shadow-warm">
              <div className="flex items-start justify-between">
                <p className="text-xs font-semibold text-[#78716C]">{kpi.label}</p>
                <span className={`w-9 h-9 rounded-xl border flex items-center justify-center ${kpi.tone}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="font-display text-3xl font-bold text-[#1C1917] mt-3">{kpi.value}</p>
              <p className="text-xs text-[#78716C] mt-1">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Order pipeline bars */}
      <section className="bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#1C1917]">Order Pipeline</h2>
        <div className="grid sm:grid-cols-4 gap-4">
          {['Order Received', 'In Kitchen', 'Sent to Delivery', 'Delivered'].map((st) => {
            const count = data.statusCounts[st] || 0;
            const pct = Math.round((count / totalOrders) * 100);
            const meta = ORDER_STATUS_META[st];
            return (
              <div key={st} className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[#44403C]">{st}</span>
                  <span className="text-[#1C1917]">{count}</span>
                </div>
                <div className="h-2 rounded-full bg-[#F2ECE1] overflow-hidden">
                  <div className={`h-full rounded-full ${meta.dot}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Recent orders */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#1C1917]">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-[#C83E2B] inline-flex items-center gap-1 hover:underline">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {data.recentOrders.length === 0 ? (
            <p className="text-sm text-[#78716C] py-6 text-center">No paid orders yet.</p>
          ) : (
            <div className="divide-y divide-[#F2ECE1]">
              {data.recentOrders.map((order) => {
                const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META['Order Received'];
                return (
                  <div key={order._id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C1917] truncate">
                        {order.customerName}{' '}
                        <span className="font-mono text-xs font-normal text-[#78716C]">{order.orderNumber}</span>
                      </p>
                      <p className="text-xs text-[#78716C]">{formatDateTime(order.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-sm text-[#1C1917]">{formatCurrency(order.pricing.total)}</span>
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${meta.bg} ${meta.text} ${meta.border}`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Low Stock Watchlist */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#1C1917] flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-600" /> Low Stock Watchlist
            </h2>
            <Link to="/admin/alerts" className="text-xs font-semibold text-[#C83E2B] hover:underline">
              Alerts log
            </Link>
          </div>
          {data.lowStockItems.length === 0 ? (
            <p className="text-sm text-[#2E6F40] bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
              All inventory items are healthy and above threshold.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.lowStockItems.slice(0, 6).map((item) => (
                <div
                  key={item._id}
                  className="p-3 rounded-xl border border-amber-200 bg-amber-50/70 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1C1917]">{item.name}</p>
                    <p className="text-xs text-[#78716C] capitalize">
                      {item.category} · Threshold &lt; {item.lowStockThreshold}
                    </p>
                  </div>
                  <span className={`text-sm font-bold ${item.stock === 0 ? 'text-red-700' : 'text-amber-800'}`}>
                    {item.stock} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
