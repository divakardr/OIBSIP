import React, { useState } from 'react';
import { Plus, Clock, Flame, ShoppingBag } from 'lucide-react';
import { formatCurrency, SIZE_MULTIPLIERS } from '../utils/format';

export default function PizzaCard({ pizza, onAdd }) {
  const [size, setSize] = useState('Medium');
  const price = Math.round(pizza.basePrice * SIZE_MULTIPLIERS[size]);

  return (
    <article className="group bg-white rounded-2xl border border-[#E8E0D5] overflow-hidden shadow-warm hover:shadow-warm-lg transition-all duration-300 flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F2ECE1]">
        <img
          src={pizza.image}
          alt={pizza.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md ${
              pizza.isVeg
                ? 'bg-emerald-950/75 text-emerald-100'
                : 'bg-red-950/80 text-red-100'
            }`}
          >
            {pizza.isVeg ? 'Veg' : 'Non-Veg'}
          </span>
          {pizza.isFeatured && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#C83E2B] text-white">
              Chef&apos;s Pick
            </span>
          )}
        </div>
        {!pizza.inStock && (
          <div className="absolute inset-0 bg-stone-950/55 flex items-center justify-center">
            <span className="px-3.5 py-1.5 rounded-full bg-white text-stone-900 font-semibold text-xs">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl font-semibold text-[#1C1917] leading-tight">
            {pizza.name}
          </h3>
          <span className="font-bold text-lg text-[#C83E2B] whitespace-nowrap">
            {formatCurrency(price)}
          </span>
        </div>

        <p className="mt-2 text-sm text-[#78716C] line-clamp-2 leading-relaxed">
          {pizza.description}
        </p>

        <div className="mt-3 flex items-center gap-4 text-xs text-[#78716C]">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {pizza.prepTimeMins} min
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" />
            {pizza.calories} kcal
          </span>
        </div>

        {/* Size selector */}
        <div className="mt-4 pt-4 border-t border-[#F2ECE1] flex items-center justify-between gap-2 mt-auto">
          <div className="inline-flex rounded-lg bg-[#FAF7F2] p-0.5 border border-[#E8E0D5]">
            {['Regular', 'Medium', 'Large'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  size === s
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#78716C] hover:text-[#1C1917]'
                }`}
              >
                {s[0]}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!pizza.inStock}
            onClick={() =>
              onAdd({
                kind: 'signature',
                pizzaId: pizza._id,
                name: pizza.name,
                image: pizza.image,
                size,
                unitPrice: price,
                quantity: 1,
                subtitle: `${pizza.recipe?.base?.name || 'Artisan base'} · ${pizza.recipe?.sauce?.name || ''}`,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1917] hover:bg-[#C83E2B] text-white text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {pizza.inStock ? (
              <>
                <Plus className="w-3.5 h-3.5" />
                Add
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                Sold Out
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
