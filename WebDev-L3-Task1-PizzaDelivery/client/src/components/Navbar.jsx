import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Pizza, ShoppingBag, LogOut, Menu, X, User, LayoutDashboard, ChefHat, ClipboardList, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { summary, openDrawer } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-[#C83E2B]' : 'text-[#57534E] hover:text-[#1C1917]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#E8E0D5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to={user ? (isAdmin ? '/admin' : '/dashboard') : '/'} className="flex items-center gap-2.5 group">
          <span className="w-9 h-9 rounded-xl bg-[#C83E2B] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
            <Pizza className="w-5 h-5" />
          </span>
          <span className="font-display text-2xl font-semibold tracking-tight text-[#1C1917]">
            Pizza<span className="text-[#C83E2B]">Hub</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-7">
          {!isAdmin && (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                Menu
              </NavLink>
              <NavLink to="/builder" className={navLinkClass}>
                Build Your Own
              </NavLink>
              {user && (
                <NavLink to="/orders" className={navLinkClass}>
                  My Orders
                </NavLink>
              )}
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Console
            </NavLink>
          )}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-3">
          {!isAdmin && (
            <button
              onClick={openDrawer}
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E8E0D5] hover:border-[#C83E2B]/40 text-sm font-semibold text-[#1C1917] transition-colors cursor-pointer"
              aria-label="Open cart"
            >
              <ShoppingBag className="w-4 h-4 text-[#C83E2B]" />
              <span>Cart</span>
              {summary.count > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#C83E2B] text-white text-[11px] font-bold flex items-center justify-center">
                  {summary.count}
                </span>
              )}
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-[#E8E0D5]">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#44403C]">
                <User className="w-4 h-4 text-[#78716C]" />
                <span className="max-w-[120px] truncate">{user.name.split(' ')[0]}</span>
              </span>
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg text-[#78716C] hover:text-[#C83E2B] hover:bg-white transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E8E0D5] hover:border-[#1C1917] text-[#1C1917] text-sm font-semibold transition-colors"
              >
                <Shield className="w-4 h-4 text-[#C83E2B]" />
                Admin Login
              </Link>
              <Link
                to="/login"
                className="px-3.5 py-2 text-sm font-semibold text-[#1C1917] hover:text-[#C83E2B] transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white text-sm font-semibold transition-colors shadow-xs"
              >
                Order Now
              </Link>
            </div>
          )}
        </div>

        {/* Mobile triggers */}
        <div className="flex md:hidden items-center gap-2">
          {!isAdmin && (
            <button
              onClick={openDrawer}
              className="relative p-2 rounded-xl bg-white border border-[#E8E0D5]"
              aria-label="Open cart"
            >
              <ShoppingBag className="w-5 h-5 text-[#1C1917]" />
              {summary.count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#C83E2B] text-white text-[10px] font-bold flex items-center justify-center">
                  {summary.count}
                </span>
              )}
            </button>
          )}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-xl bg-white border border-[#E8E0D5]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E8E0D5] bg-white px-4 py-4 space-y-2">
          {!isAdmin ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg hover:bg-[#FAF7F2] text-sm font-medium"
              >
                <LayoutDashboard className="w-4 h-4 text-[#C83E2B]" /> Menu
              </Link>
              <Link
                to="/builder"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg hover:bg-[#FAF7F2] text-sm font-medium"
              >
                <ChefHat className="w-4 h-4 text-[#C83E2B]" /> Build Your Own
              </Link>
              {user && (
                <Link
                  to="/orders"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg hover:bg-[#FAF7F2] text-sm font-medium"
                >
                  <ClipboardList className="w-4 h-4 text-[#C83E2B]" /> My Orders
                </Link>
              )}
            </>
          ) : (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg hover:bg-[#FAF7F2] text-sm font-medium"
            >
              Admin Console
            </Link>
          )}
          <div className="pt-2 border-t border-[#F2ECE1]">
            {user ? (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#C83E2B] hover:bg-red-50"
              >
                Sign out ({user.name})
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-3 py-2.5 rounded-xl border border-[#E8E0D5] text-sm font-semibold"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-3 py-2.5 rounded-xl bg-[#C83E2B] text-white text-sm font-semibold"
                  >
                    Register
                  </Link>
                </div>
                <Link
                  to="/admin/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#1C1917] text-white text-sm font-semibold"
                >
                  <Shield className="w-4 h-4 text-amber-300" /> Admin Login
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
