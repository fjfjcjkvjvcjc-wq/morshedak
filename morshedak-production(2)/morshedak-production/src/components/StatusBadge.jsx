import React from 'react';

const STATUS_MAP = {
  normal: {
    label: 'طبيعي',
    bg: 'bg-[#15803D]',
    softBg: 'bg-[#15803D]/10 text-[#15803D]',
  },
  high: {
    label: 'مرتفع ▲',
    shortLabel: 'زيادة',
    bg: 'bg-[#DC2626]',
    softBg: 'bg-[#DC2626]/10 text-[#DC2626]',
  },
  low: {
    label: 'منخفض ▼',
    shortLabel: 'نقصان',
    bg: 'bg-[#D97706]',
    softBg: 'bg-[#D97706]/10 text-[#D97706]',
  },
  info: {
    label: 'معلوماتي',
    bg: 'bg-[#2563EB]',
    softBg: 'bg-[#2563EB]/10 text-[#2563EB]',
  },
};

export default function StatusBadge({ status = 'normal', compact = false, soft = false }) {
  const cfg = STATUS_MAP[status] || STATUS_MAP.normal;
  const text = compact && cfg.shortLabel ? cfg.shortLabel : cfg.label;
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-extrabold whitespace-nowrap ${
        soft ? cfg.softBg : `${cfg.bg} text-white`
      }`}
    >
      {text}
    </span>
  );
}
