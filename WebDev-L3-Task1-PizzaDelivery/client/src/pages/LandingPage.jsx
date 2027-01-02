import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChefHat, Flame, Radio, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import PizzaCard from '../components/PizzaCard';

export default function LandingPage() {
  const [featured, setFeatured] = useState([]);
  const { addItem, openDrawer } = useCart();
  const toast = useToast();

  useEffect(() => {
    api
      .get('/pizzas')
      .then((res) => setFeatured(res.pizzas.filter((p) => p.isFeatured).slice(0, 3)))
      .catch(() => {});
  }, []);

  const handleAdd = (item) => {
    addItem(item);
    toast.success(`Added ${item.name} (${item.size}) to your bag`);
    openDrawer();
  };

  return (
    <div className="bg-[#FAF7F2]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E8E0D5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E0D5] text-xs font-semibold text-[#C83E2B] shadow-xs">
              <Flame className="w-3.5 h-3.5" />
              48-Hour Fermented Dough · Wood-Fired Daily
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#1C1917] leading-[1.08] tracking-tight">
              Handcrafted pizza,{' '}
              <span className="text-[#C83E2B] italic">built your way</span> and tracked live.
            </h1>
            <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-xl">
              Choose from five artisan crusts, five house-simmered sauces, creamy cheeses, and fresh farm vegetables—then watch your pie move from kitchen to doorstep in real time.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/builder"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white font-semibold text-sm transition-all shadow-warm"
              >
                <ChefHat className="w-4 h-4" />
                Build Your Own Pizza
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#F2ECE1] text-[#1C1917] border border-[#E8E0D5] font-semibold text-sm transition-colors"
              >
                Explore Signature Menu
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs font-medium text-[#78716C]">
              <span className="inline-flex items-center gap-1.5">
                <Radio className="w-4 h-4 text-[#2E6F40]" /> Live order tracking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#2E6F40]" /> Razorpay secured checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#2E6F40]" /> Live ingredient inventory
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden shadow-warm-lg border border-[#E8E0D5] bg-[#F2ECE1]">
              <img
                src="/images/hero-pizza.jpg"
                alt="Artisan wood-fired Margherita pizza on rustic peel"
                className="w-full h-[360px] sm:h-[440px] object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-white/95 backdrop-blur-md rounded-2xl border border-[#E8E0D5] px-4 py-3 shadow-warm flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2E6F40] animate-pulse shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#1C1917]">Wood oven firing at 450°C</p>
                  <p className="text-[11px] text-[#78716C]">Average delivery time · 24 mins</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Pick or Craft',
              desc: 'Order chef-signature favorites or customize every layer across 5 bases, 5 sauces, 5 cheeses, and 10 veggies.',
            },
            {
              step: '02',
              title: 'Checkout Securely',
              desc: 'Review your full order summary and pay cleanly via Razorpay test checkout with instant stock verification.',
            },
            {
              step: '03',
              title: 'Track Live',
              desc: 'Follow real-time updates straight from our kitchen: Order Received → In Kitchen → Sent to Delivery.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-2xl border border-[#E8E0D5] p-6 shadow-warm"
            >
              <span className="font-mono text-xs font-bold text-[#C83E2B] tracking-widest">
                STEP {item.step}
              </span>
              <h3 className="mt-2 font-display text-2xl font-semibold text-[#1C1917]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-[#78716C] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured pizzas */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C83E2B]">
                From the Oven
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
                Chef&apos;s Signature Picks
              </h2>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C83E2B] hover:text-[#A93121]"
            >
              View full menu <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((pizza) => (
              <PizzaCard key={pizza._id} pizza={pizza} onAdd={handleAdd} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
