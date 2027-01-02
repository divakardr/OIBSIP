import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/format';

export default function CartDrawer() {
  const { items, summary, drawerOpen, closeDrawer, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  if (!drawerOpen) return null;

  const goCheckout = () => {
    closeDrawer();
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-stone-950/40 backdrop-blur-[2px]" onClick={closeDrawer} />
      <aside className="relative w-full max-w-md bg-[#FAF7F2] h-full shadow-2xl flex flex-col border-l border-[#E8E0D5]">
        <div className="px-6 py-4 bg-white border-b border-[#E8E0D5] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C83E2B]" />
            <h2 className="font-display text-xl font-semibold text-[#1C1917]">
              Your Order ({summary.count})
            </h2>
          </div>
          <button
            onClick={closeDrawer}
            className="p-2 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#FAF7F2] cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6">
              <div className="w-14 h-14 rounded-2xl bg-white border border-[#E8E0D5] flex items-center justify-center text-[#A8A29E] mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="font-display text-lg font-semibold text-[#1C1917]">Your bag is empty</p>
              <p className="text-sm text-[#78716C] mt-1">
                Add a wood-fired classic or build your own custom pizza.
              </p>
              <button
                onClick={() => {
                  closeDrawer();
                  navigate('/builder');
                }}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white text-sm font-semibold cursor-pointer"
              >
                Build a Custom Pizza
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.cartId}
                className="bg-white rounded-xl border border-[#E8E0D5] p-3.5 flex gap-3 shadow-xs"
              >
                <img
                  src={item.image || '/images/margherita.jpg'}
                  alt={item.name}
                  className="w-16 h-16 rounded-lg object-cover shrink-0 bg-[#F2ECE1]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-semibold text-sm text-[#1C1917] truncate">{item.name}</h4>
                    <button
                      onClick={() => removeItem(item.cartId)}
                      className="text-[#A8A29E] hover:text-[#C83E2B] transition-colors cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#78716C] mt-0.5 line-clamp-1">
                    {item.size} · {item.subtitle || (item.kind === 'custom' ? 'Custom Build' : 'Signature')}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 rounded-lg bg-[#FAF7F2] border border-[#E8E0D5] px-1 py-0.5">
                      <button
                        onClick={() => updateQuantity(item.cartId, -1)}
                        className="p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.cartId, 1)}
                        className="p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[#1C1917]">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="bg-white border-t border-[#E8E0D5] p-5 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#78716C]">
                <span>Subtotal</span>
                <span className="font-medium text-[#1C1917]">{formatCurrency(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#78716C]">
                <span>Delivery {summary.subtotal >= 599 ? '(Free over ₹599)' : ''}</span>
                <span className="font-medium text-[#1C1917]">
                  {summary.deliveryFee === 0 ? 'FREE' : formatCurrency(summary.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#78716C]">
                <span>GST (5%)</span>
                <span className="font-medium text-[#1C1917]">{formatCurrency(summary.tax)}</span>
              </div>
              <div className="pt-2 border-t border-[#F2ECE1] flex justify-between text-base font-bold text-[#1C1917]">
                <span>Total</span>
                <span>{formatCurrency(summary.total)}</span>
              </div>
            </div>

            <button
              onClick={goCheckout}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Review Order Summary
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
