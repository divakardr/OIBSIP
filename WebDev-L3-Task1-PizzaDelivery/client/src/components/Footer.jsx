import React from 'react';
import { Link } from 'react-router-dom';
import { Pizza } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-[#E8E0D5] bg-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#C83E2B] text-white flex items-center justify-center">
            <Pizza className="w-4 h-4" />
          </span>
          <div>
            <p className="font-display font-semibold text-[#1C1917] leading-none">PizzaHub</p>
            <p className="text-xs text-[#78716C] mt-1">Wood-fired craft · Real-time kitchen tracking</p>
          </div>
        </div>
        <div className="flex items-center gap-6 text-xs text-[#78716C]">
          <Link to="/dashboard" className="hover:text-[#1C1917] transition-colors">
            Menu
          </Link>
          <Link to="/builder" className="hover:text-[#1C1917] transition-colors">
            Custom Builder
          </Link>
          <Link to="/admin/login" className="hover:text-[#C83E2B] transition-colors">
            Staff Portal
          </Link>
        </div>
      </div>
    </footer>
  );
}
