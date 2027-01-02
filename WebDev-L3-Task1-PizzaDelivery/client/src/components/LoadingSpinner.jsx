import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 text-[#78716C]">
      <Loader2 className="w-7 h-7 animate-spin text-[#C83E2B]" />
      {label && <p className="text-sm font-medium">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#FAF7F2]">
        {content}
      </div>
    );
  }
  return <div className="py-12 flex items-center justify-center">{content}</div>;
}
