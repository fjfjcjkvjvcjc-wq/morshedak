import React from 'react';
import { getRangeMarkerPercent } from '../utils/medicalEngine.js';

export default function RangeBar({ value, low, high, unit = '' }) {
  const percent = getRangeMarkerPercent(value, low, high);

  return (
    <div className="w-full space-y-1.5 mt-2">
      <div className="relative h-2.5 w-full rounded-full overflow-visible bg-slate-100">
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              'linear-gradient(90deg, #D97706 0%, #D97706 20%, #15803D 20%, #15803D 80%, #DC2626 80%, #DC2626 100%)',
          }}
        />
        <div
          className="absolute -top-1 w-4 h-4 rounded-full bg-[#0F172A] border-2 border-white shadow-md transition-all duration-300"
          style={{ left: `calc(${percent}% - 8px)` }}
          title={`القيمة: ${value} ${unit}`}
        />
      </div>
      <div className="flex items-center justify-between text-[11px] font-semibold text-[#475569] ltr-value w-full">
        <span>Low &lt; {low}</span>
        <span className="text-[#15803D]">
          Normal: {low} - {high} {unit}
        </span>
        <span>High &gt; {high}</span>
      </div>
    </div>
  );
}
