import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Boxes,
  ClipboardList,
  Bell,
  Pizza,
  LogOut,
  Radio,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../api/client';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { socket, connected } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();
  const [lowStockCount, setLowStockCount] = useState(0);

  useEffect(() => {
    api
      .get('/admin/inventory')
      .then((res) => setLowStockCount(res.summary?.lowStockCount || 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    const onOrderCreated = (order) => {
      toast.success(`New order received: ${order.orderNumber}`);
    };
    const onLowStock = ({ items }) => {
      toast.warning(`Low stock alert: ${items.length} item(s) below threshold`);
      api
        .get('/admin/inventory')
        .then((res) => setLowStockCount(res.summary?.lowStockCount || 0))
        .catch(() => {});
    };
    socket.on('order:created', onOrderCreated);
    socket.on('inventory:lowStock', onLowStock);
    return () => {
      socket.off('order:created', onOrderCreated);
      socket.off('inventory:lowStock', onLowStock);
    };
  }, [socket, toast]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const navItems = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/orders', label: 'Live Orders', icon: ClipboardList },
    { to: '/admin/inventory', label: 'Inventory', icon: Boxes, badge: lowStockCount },
    { to: '/admin/alerts', label: 'Alerts & Emails', icon: Bell },
    { to: '/admin/pizzas', label: 'Menu Varieties', icon: Pizza },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#1C1917] text-stone-200 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between lg:block">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#C83E2B] text-white flex items-center justify-center">
              <Pizza className="w-5 h-5" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold text-white leading-none">PizzaHub</p>
              <p className="text-[11px] text-stone-400 mt-0.5">Admin Console</p>
            </div>
          </div>
          <div className="lg:mt-4 inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-white/10">
            <Radio className={`w-3 h-3 ${connected ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
            <span>{connected ? 'Realtime live' : 'Reconnecting'}</span>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#C83E2B] text-white'
                    : 'text-stone-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </span>
              {badge > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#1C1917] text-[10px] font-bold">
                  {badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto p-4 border-t border-white/10 hidden lg:block space-y-2">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-stone-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Customer Menu
          </Link>
          <div className="px-3 py-2 text-xs">
            <p className="font-semibold text-white truncate">{user?.name}</p>
            <p className="text-stone-400 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 max-w-[1400px]">
        <Outlet />
      </main>
    </div>
  );
}
