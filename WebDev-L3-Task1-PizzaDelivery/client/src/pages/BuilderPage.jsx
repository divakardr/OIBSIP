import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ArrowLeft, ArrowRight, ShoppingBag, Sparkles, AlertTriangle } from 'lucide-react';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import PizzaPreviewSVG from '../components/PizzaPreviewSVG';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency, SIZE_MULTIPLIERS } from '../utils/format';

const STEPS = [
  { num: 1, title: 'Base', subtitle: 'Choose 1 of 5 crusts' },
  { num: 2, title: 'Sauce', subtitle: 'Choose 1 of 5 sauces' },
  { num: 3, title: 'Cheese', subtitle: 'Select your melt' },
  { num: 4, title: 'Veggies', subtitle: 'Multi-select toppings' },
];

export default function BuilderPage() {
  const { addItem, openDrawer } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [options, setOptions] = useState({ base: [], sauce: [], cheese: [], veggie: [] });
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);

  const [selectedBase, setSelectedBase] = useState(null);
  const [selectedSauce, setSelectedSauce] = useState(null);
  const [selectedCheese, setSelectedCheese] = useState(null);
  const [selectedVeggies, setSelectedVeggies] = useState([]);
  const [size, setSize] = useState('Medium');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    api
      .get('/inventory/options')
      .then((res) => {
        setOptions(res.options);
        const firstBase = res.options.base?.find((i) => i.isAvailable);
        const firstSauce = res.options.sauce?.find((i) => i.isAvailable);
        const firstCheese = res.options.cheese?.find((i) => i.isAvailable);
        if (firstBase) setSelectedBase(firstBase);
        if (firstSauce) setSelectedSauce(firstSauce);
        if (firstCheese) setSelectedCheese(firstCheese);
      })
      .catch(() => toast.error('Could not load ingredient options'))
      .finally(() => setLoading(false));
  }, [toast]);

  const toggleVeggie = (veg) => {
    if (!veg.isAvailable) return;
    setSelectedVeggies((prev) =>
      prev.some((v) => v.id === veg.id)
        ? prev.filter((v) => v.id !== veg.id)
        : [...prev, veg]
    );
  };

  const pricing = useMemo(() => {
    const raw =
      (selectedBase?.price || 0) +
      (selectedSauce?.price || 0) +
      (selectedCheese?.price || 0) +
      selectedVeggies.reduce((sum, v) => sum + v.price, 0);
    const total = Math.round(raw * SIZE_MULTIPLIERS[size]);
    return { raw, total };
  }, [selectedBase, selectedSauce, selectedCheese, selectedVeggies, size]);

  const canAdvance = () => {
    if (step === 1) return Boolean(selectedBase);
    if (step === 2) return Boolean(selectedSauce);
    if (step === 3) return Boolean(selectedCheese);
    return true;
  };

  const handleAddToCart = () => {
    if (!selectedBase || !selectedSauce || !selectedCheese) {
      toast.error('Please pick a base, sauce, and cheese.');
      return;
    }

    const veggieNames = selectedVeggies.map((v) => v.name);
    addItem({
      kind: 'custom',
      name: `Custom ${selectedBase.name}`,
      image: '/images/mediterranean.jpg',
      size,
      quantity: 1,
      unitPrice: pricing.total,
      notes,
      subtitle: `${selectedSauce.name} · ${selectedCheese.name}${veggieNames.length ? ` · ${veggieNames.join(', ')}` : ''}`,
      customization: {
        baseId: selectedBase.id,
        sauceId: selectedSauce.id,
        cheeseId: selectedCheese.id,
        veggieIds: selectedVeggies.map((v) => v.id),
      },
    });

    toast.success('Custom pizza added to your order!');
    openDrawer();
  };

  const handleBuyNow = () => {
    handleAddToCart();
    navigate('/checkout');
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading fresh ingredients..." />;

  const renderOptionCard = (item, isSelected, onClick, isMulti = false) => {
    const disabled = !item.isAvailable;
    return (
      <button
        key={item.id}
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`relative text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
          disabled
            ? 'opacity-50 cursor-not-allowed bg-stone-50 border-stone-200'
            : isSelected
            ? 'bg-white border-[#C83E2B] shadow-warm ring-2 ring-[#C83E2B]/15'
            : 'bg-white border-[#E8E0D5] hover:border-[#C83E2B]/40'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-8 h-8 rounded-full border border-black/10 shrink-0 shadow-inner"
              style={{ backgroundColor: item.colorHex }}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-[#1C1917]">{item.name}</span>
                {item.tag && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FAF7F2] text-[#78716C] border border-[#E8E0D5]">
                    {item.tag}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#78716C] mt-1 line-clamp-2">{item.description}</p>
            </div>
          </div>
          <div className="flex flex-col items-end shrink-0 gap-2">
            <span className="text-sm font-bold text-[#1C1917]">+{formatCurrency(item.price)}</span>
            <span
              className={`w-5 h-5 ${isMulti ? 'rounded-md' : 'rounded-full'} border-2 flex items-center justify-center transition-colors ${
                isSelected
                  ? 'bg-[#C83E2B] border-[#C83E2B] text-white'
                  : 'border-[#D6CEC2] bg-white'
              }`}
            >
              {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
          </div>
        </div>
        {disabled ? (
          <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-red-700">
            <AlertTriangle className="w-3 h-3" /> Out of stock
          </span>
        ) : item.status === 'low_stock' ? (
          <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
            Only {item.stock} left
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#C83E2B]">
          <Sparkles className="w-3.5 h-3.5" /> Custom Pizza Builder
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
          Build your dream pizza
        </h1>
      </div>

      {/* Stepper Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {STEPS.map((s) => {
          const active = step === s.num;
          const completed =
            (s.num === 1 && selectedBase) ||
            (s.num === 2 && selectedSauce) ||
            (s.num === 3 && selectedCheese) ||
            (s.num === 4 && selectedVeggies.length > 0);
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                active
                  ? 'bg-[#1C1917] text-white border-[#1C1917] shadow-warm'
                  : 'bg-white text-[#1C1917] border-[#E8E0D5] hover:border-[#C83E2B]/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`font-mono text-[11px] font-bold ${active ? 'text-amber-300' : 'text-[#C83E2B]'}`}>
                  STEP 0{s.num}
                </span>
                {completed && (
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center ${active ? 'bg-[#2E6F40] text-white' : 'bg-emerald-100 text-[#2E6F40]'}`}>
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className="font-semibold text-sm mt-1">{s.title}</p>
              <p className={`text-[11px] ${active ? 'text-stone-300' : 'text-[#78716C]'}`}>{s.subtitle}</p>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Step Selection */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
                {step === 1 && 'Step 1: Choose your pizza base'}
                {step === 2 && 'Step 2: Choose your signature sauce'}
                {step === 3 && 'Step 3: Choose your cheese type'}
                {step === 4 && 'Step 4: Load up on fresh vegetables'}
              </h2>
              <p className="text-sm text-[#78716C] mt-0.5">
                {step === 1 && `${options.base.length} freshly fermented crusts available today.`}
                {step === 2 && `${options.sauce.length} house-crafted sauces prepared daily.`}
                {step === 3 && 'Select one melted cheese blend for your pie.'}
                {step === 4 && `Select as many vegetables as you like (${selectedVeggies.length} selected).`}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            {step === 1 &&
              options.base.map((item) =>
                renderOptionCard(item, selectedBase?.id === item.id, () => setSelectedBase(item))
              )}
            {step === 2 &&
              options.sauce.map((item) =>
                renderOptionCard(item, selectedSauce?.id === item.id, () => setSelectedSauce(item))
              )}
            {step === 3 &&
              options.cheese.map((item) =>
                renderOptionCard(item, selectedCheese?.id === item.id, () => setSelectedCheese(item))
              )}
            {step === 4 &&
              options.veggie.map((item) =>
                renderOptionCard(
                  item,
                  selectedVeggies.some((v) => v.id === item.id),
                  () => toggleVeggie(item),
                  true
                )
              )}
          </div>

          {step === 4 && (
            <div className="bg-white rounded-2xl border border-[#E8E0D5] p-4">
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Special Kitchen Notes (optional)
              </label>
              <input
                type="text"
                maxLength={200}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., extra crisp edge, light sauce, chili flakes on side..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D5] bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/25 text-sm"
              />
            </div>
          )}

          {/* Step navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-[#E8E0D5]">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-[#E8E0D5] text-sm font-semibold text-[#1C1917] disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Previous
            </button>

            {step < 4 ? (
              <button
                type="button"
                disabled={!canAdvance()}
                onClick={() => setStep((s) => Math.min(4, s + 1))}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#C83E2B] text-white text-sm font-semibold transition-colors disabled:opacity-40 cursor-pointer"
              >
                Next Step <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleBuyNow}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Proceed to Order Summary <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Sticky Live Preview & Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white rounded-3xl border border-[#E8E0D5] shadow-warm-lg p-6 space-y-5">
          <div className="bg-[#FAF7F2] rounded-2xl p-4 border border-[#E8E0D5]">
            <PizzaPreviewSVG
              base={selectedBase}
              sauce={selectedSauce}
              cheese={selectedCheese}
              veggies={selectedVeggies}
              size={size}
            />
          </div>

          {/* Size selector */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#78716C] uppercase tracking-wider">Size</span>
            <div className="inline-flex rounded-xl bg-[#FAF7F2] p-1 border border-[#E8E0D5]">
              {['Regular', 'Medium', 'Large'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    size === s ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#78716C] hover:text-[#1C1917]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Selected recipe breakdown */}
          <div className="space-y-2 text-sm border-t border-[#F2ECE1] pt-4">
            <div className="flex justify-between">
              <span className="text-[#78716C]">Base</span>
              <span className="font-semibold text-[#1C1917]">{selectedBase?.name || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#78716C]">Sauce</span>
              <span className="font-semibold text-[#1C1917]">{selectedSauce?.name || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#78716C]">Cheese</span>
              <span className="font-semibold text-[#1C1917]">{selectedCheese?.name || '—'}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#78716C] shrink-0">Vegetables</span>
              <span className="font-semibold text-[#1C1917] text-right">
                {selectedVeggies.length > 0
                  ? selectedVeggies.map((v) => v.name).join(', ')
                  : 'None selected'}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E8E0D5] flex items-center justify-between">
            <div>
              <p className="text-xs text-[#78716C]">Estimated Total ({size})</p>
              <p className="font-display text-3xl font-bold text-[#1C1917]">
                {formatCurrency(pricing.total)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!selectedBase || !selectedSauce || !selectedCheese}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C83E2B] hover:bg-[#A93121] text-white font-semibold text-sm transition-colors disabled:opacity-40 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Bag
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
