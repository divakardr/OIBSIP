import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, ShieldCheck, Loader2, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import RazorpayModal from '../components/RazorpayModal';
import { formatCurrency } from '../utils/format';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, summary, updateQuantity, removeItem, clearCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState({
    line1: user?.address?.line1 || '',
    line2: user?.address?.line2 || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    pincode: user?.address?.pincode || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pendingOrder, setPendingOrder] = useState(null);
  const [simModalOpen, setSimModalOpen] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState({ mode: 'simulator', environment: 'simulator', hasKeys: false });

  useEffect(() => {
    api
      .get('/payments/config')
      .then((cfg) => setPaymentConfig(cfg))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.address?.line1 && !address.line1) {
      setAddress({
        line1: user.address.line1 || '',
        line2: user.address.line2 || '',
        city: user.address.city || '',
        state: user.address.state || '',
        pincode: user.address.pincode || '',
      });
    }
    if (user?.phone && !phone) {
      setPhone(user.phone);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const toOrderPayload = () =>
    items.map((item) => ({
      kind: item.kind,
      pizzaId: item.pizzaId,
      name: item.name,
      size: item.size,
      quantity: item.quantity,
      notes: item.notes || '',
      customization: item.customization,
    }));

  const completePaymentVerification = async (orderId, paymentResponse) => {
    const verified = await api.post('/payments/verify', {
      orderId,
      ...paymentResponse,
    });
    clearCart();
    setSimModalOpen(false);
    toast.success(`Order ${verified.order.orderNumber} confirmed!`);
    navigate(`/orders/${verified.order._id}`, { replace: true });
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    if (!address.line1.trim() || !address.city.trim() || !address.pincode.trim()) {
      setError('Please complete your delivery address (street, city, and pincode).');
      return;
    }

    setSubmitting(true);
    try {
      const orderData = await api.post('/payments/create-order', {
        items: toOrderPayload(),
        deliveryAddress: address,
        customerPhone: phone,
      });

      setPendingOrder(orderData);

      if (orderData.razorpay.mode === 'live_test') {
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.');
        }

        const rzp = new window.Razorpay({
          key: orderData.razorpay.keyId,
          amount: orderData.razorpay.amount,
          currency: orderData.razorpay.currency,
          name: 'PizzaHub',
          description: `Order ${orderData.orderNumber}`,
          order_id: orderData.razorpay.orderId,
          prefill: {
            name: user.name,
            email: user.email,
            contact: phone,
          },
          theme: { color: '#C83E2B' },
          handler: async (response) => {
            try {
              await completePaymentVerification(orderData.orderId, response);
            } catch (err) {
              toast.error(err.message);
            }
          },
          modal: {
            ondismiss: async () => {
              await api.post('/payments/fail', { orderId: orderData.orderId, reason: 'Checkout closed' }).catch(() => {});
              toast.warning('Payment cancelled.');
            },
          },
        });
        rzp.on('payment.failed', async (resp) => {
          await api
            .post('/payments/fail', {
              orderId: orderData.orderId,
              reason: resp?.error?.description || 'Payment failed',
            })
            .catch(() => {});
          toast.error('Payment failed. Please try again.');
        });
        rzp.open();
      } else {
        setSimModalOpen(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimSuccess = async () => {
    try {
      const sig = await api.post('/payments/simulate-signature', { orderId: pendingOrder.orderId });
      await completePaymentVerification(pendingOrder.orderId, sig);
    } catch (err) {
      toast.error(err.message);
      setError(err.message);
    }
  };

  const handleSimFailure = async (reason) => {
    try {
      await api.post('/payments/fail', { orderId: pendingOrder.orderId, reason });
      setSimModalOpen(false);
      toast.error('Test payment failed. Your cart is preserved so you can retry.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-white border border-[#E8E0D5] flex items-center justify-center mx-auto text-[#A8A29E]">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#1C1917]">Your order bag is empty</h1>
        <p className="text-sm text-[#78716C]">Add a signature pizza or craft a custom pie before checking out.</p>
        <div className="flex justify-center gap-3 pt-2">
          <Link to="/dashboard" className="px-5 py-2.5 rounded-xl bg-white border border-[#E8E0D5] text-sm font-semibold">
            Browse Menu
          </Link>
          <Link to="/builder" className="px-5 py-2.5 rounded-xl bg-[#C83E2B] text-white text-sm font-semibold">
            Build Custom Pizza
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#78716C] hover:text-[#1C1917] mb-5"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Continue shopping
      </Link>

      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mb-8">
        Order Summary &amp; Checkout
      </h1>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Items + Delivery Address */}
        <div className="lg:col-span-7 space-y-6">
          {/* Items review */}
          <section className="bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1C1917]">
              Items in your order ({summary.count})
            </h2>
            <div className="divide-y divide-[#F2ECE1]">
              {items.map((item) => (
                <div key={item.cartId} className="py-4 first:pt-0 last:pb-0 flex gap-4">
                  <img
                    src={item.image || '/images/margherita.jpg'}
                    alt={item.name}
                    className="w-20 h-20 rounded-xl object-cover shrink-0 bg-[#F2ECE1]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-[#1C1917]">{item.name}</h3>
                        <p className="text-xs text-[#78716C] mt-0.5">
                          Size: <span className="font-medium text-[#44403C]">{item.size}</span>
                        </p>
                        {item.subtitle && (
                          <p className="text-xs text-[#78716C] mt-0.5">{item.subtitle}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.cartId)}
                        className="text-[#A8A29E] hover:text-[#C83E2B] cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center gap-2 rounded-lg bg-[#FAF7F2] border border-[#E8E0D5] px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartId, -1)}
                          className="p-1 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartId, 1)}
                          className="p-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-bold text-[#1C1917]">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Delivery address */}
          <section className="bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#C83E2B]" />
              <h2 className="font-display text-xl font-semibold text-[#1C1917]">Delivery Details</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Street Address *</label>
                <input
                  type="text"
                  required
                  value={address.line1}
                  onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                  placeholder="Flat / House No., Building, Street"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/25 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Landmark / Apartment (optional)</label>
                <input
                  type="text"
                  value={address.line2}
                  onChange={(e) => setAddress({ ...address, line2: e.target.value })}
                  placeholder="Near central park, Gate 2..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/25 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  placeholder="Bengaluru"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/25 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Pincode *</label>
                <input
                  type="text"
                  required
                  value={address.pincode}
                  onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                  placeholder="560001"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/25 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">State</label>
                <input
                  type="text"
                  value={address.state}
                  onChange={(e) => setAddress({ ...address, state: e.target.value })}
                  placeholder="Karnataka"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/25 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Contact Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/25 text-sm"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right: Payment Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm-lg space-y-5">
          <h2 className="font-display text-xl font-semibold text-[#1C1917]">Bill Summary</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-[#78716C]">
              <span>Items Subtotal</span>
              <span className="font-medium text-[#1C1917]">{formatCurrency(summary.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#78716C]">
              <span>Delivery Fee {summary.subtotal >= 599 && '(Free over ₹599)'}</span>
              <span className="font-medium text-[#1C1917]">
                {summary.deliveryFee === 0 ? 'FREE' : formatCurrency(summary.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between text-[#78716C]">
              <span>GST (5%)</span>
              <span className="font-medium text-[#1C1917]">{formatCurrency(summary.tax)}</span>
            </div>
            <div className="pt-3 border-t border-[#E8E0D5] flex justify-between text-lg font-bold text-[#1C1917]">
              <span>To Pay</span>
              <span className="text-[#C83E2B]">{formatCurrency(summary.total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer shadow-warm"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Pay {formatCurrency(summary.total)} with Razorpay
          </button>

          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E0D5] text-xs text-[#78716C]">
            <ShieldCheck className="w-4 h-4 text-[#2E6F40] shrink-0 mt-0.5" />
            {paymentConfig.hasKeys ? (
              <span>
                <strong>Razorpay {paymentConfig.environment === 'live' ? 'Live' : 'Test'} Checkout Active.</strong>{' '}
                Pay securely via UPI, Cards, Netbanking, or Wallets. Payments are HMAC-SHA256 verified before confirming your order.
              </span>
            ) : (
              <span>
                Currently using the built-in <strong>Razorpay Test Simulator</strong> because <code className="font-mono">RAZORPAY_KEY_ID</code> &amp; <code className="font-mono">RAZORPAY_KEY_SECRET</code> are blank in <code className="font-mono">server/.env</code>. Add your Razorpay keys to enable real UPI/Card/Netbanking checkout.
              </span>
            )}
          </div>
        </aside>
      </form>

      <RazorpayModal
        open={simModalOpen}
        orderData={pendingOrder}
        user={user}
        onSuccess={handleSimSuccess}
        onFailure={handleSimFailure}
        onClose={() => setSimModalOpen(false)}
      />
    </div>
  );
}
