import React from 'react';
import { Check, ClipboardCheck, Flame, Bike, PackageCheck } from 'lucide-react';

const STEPS = [
  { key: 'Order Received', label: 'Order Received', desc: 'Confirmed & queued', icon: ClipboardCheck },
  { key: 'In Kitchen', label: 'In Kitchen', desc: 'Baking in wood oven', icon: Flame },
  { key: 'Sent to Delivery', label: 'Sent to Delivery', desc: 'On the way to you', icon: Bike },
];

export default function StatusStepper({ status, compact = false }) {
  const isDelivered = status === 'Delivered';
  const isCancelled = status === 'Cancelled';

  let activeIndex = STEPS.findIndex((s) => s.key === status);
  if (isDelivered) activeIndex = STEPS.length;

  if (isCancelled) {
    return (
      <div className="px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium inline-flex items-center gap-2">
        Order Cancelled
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="relative flex items-start justify-between">
        {/* Track background */}
        <div className="absolute top-5 left-0 right-0 h-1 bg-[#E8E0D5] rounded-full mx-8" />
        {/* Active track */}
        <div
          className="absolute top-5 left-0 h-1 bg-[#2E6F40] rounded-full mx-8 transition-all duration-500"
          style={{
            width:
              activeIndex <= 0
                ? '0%'
                : activeIndex === 1
                ? 'calc(50% - 2rem)'
                : 'calc(100% - 4rem)',
          }}
        />

        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const completed = isDelivered || idx < activeIndex;
          const current = !isDelivered && idx === activeIndex;

          return (
            <div key={step.key} className="relative z-10 flex flex-col items-center text-center flex-1">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                  completed
                    ? 'bg-[#2E6F40] border-[#2E6F40] text-white'
                    : current
                    ? 'bg-[#C83E2B] border-[#C83E2B] text-white ring-4 ring-[#C83E2B]/15'
                    : 'bg-white border-[#E8E0D5] text-[#A8A29E]'
                }`}
              >
                {completed ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
              </div>
              <span
                className={`mt-2 font-semibold ${compact ? 'text-xs' : 'text-xs sm:text-sm'} ${
                  completed || current ? 'text-[#1C1917]' : 'text-[#A8A29E]'
                }`}
              >
                {step.label}
              </span>
              {!compact && (
                <span className="text-[11px] text-[#78716C] mt-0.5 hidden sm:block">{step.desc}</span>
              )}
            </div>
          );
        })}
      </div>

      {isDelivered && (
        <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <PackageCheck className="w-4 h-4" />
          Delivered — enjoy your fresh pizza!
        </div>
      )}
    </div>
  );
}
