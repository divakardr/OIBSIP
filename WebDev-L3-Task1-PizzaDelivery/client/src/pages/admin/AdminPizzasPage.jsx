import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatCurrency } from '../../utils/format';

export default function AdminPizzasPage() {
  const toast = useToast();
  const [pizzas, setPizzas] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/admin/pizzas');
      setPizzas(res.pizzas);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (pizza, field) => {
    try {
      await api.patch(`/admin/pizzas/${pizza._id}`, { [field]: !pizza[field] });
      toast.success(`Updated ${pizza.name}`);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading signature pizzas..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">Menu Varieties</h1>
        <p className="text-sm text-[#78716C] mt-1">
          Each signature pizza is linked to live inventory recipes so ordering auto-decrements exact ingredients.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {pizzas.map((pizza) => (
          <div key={pizza._id} className="bg-white rounded-2xl border border-[#E8E0D5] overflow-hidden shadow-warm flex flex-col">
            <img src={pizza.image} alt={pizza.name} className="w-full h-44 object-cover bg-[#F2ECE1]" />
            <div className="p-5 flex-1 flex flex-col space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-xl font-semibold text-[#1C1917]">{pizza.name}</h3>
                <span className="font-bold text-[#C83E2B]">{formatCurrency(pizza.basePrice)}</span>
              </div>
              <p className="text-xs text-[#78716C]">
                Recipe: {pizza.recipe?.base?.name} · {pizza.recipe?.sauce?.name} · {pizza.recipe?.cheese?.name}
              </p>
              <div className="flex items-center justify-between pt-3 border-t border-[#F2ECE1] mt-auto">
                <span className={`text-xs font-semibold ${pizza.inStock ? 'text-[#2E6F40]' : 'text-[#C83E2B]'}`}>
                  Max buildable: {pizza.maxQty}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggle(pizza, 'isFeatured')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                      pizza.isFeatured
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-white border-[#E8E0D5] text-[#78716C]'
                    }`}
                  >
                    {pizza.isFeatured ? 'Featured' : 'Feature'}
                  </button>
                  <button
                    onClick={() => toggle(pizza, 'isAvailable')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                      pizza.isAvailable
                        ? 'bg-emerald-50 border-emerald-200 text-[#2E6F40]'
                        : 'bg-red-50 border-red-200 text-red-700'
                    }`}
                  >
                    {pizza.isAvailable ? 'Active' : 'Paused'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
