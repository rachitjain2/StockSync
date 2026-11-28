import React from 'react';

interface StatusBadgeProps {
  status: string;
  type?: 'order' | 'product';
}

export default function StatusBadge({ status, type = 'order' }: StatusBadgeProps) {
  let colorStyles = 'bg-slate-100 text-slate-700 border-slate-200';

  if (type === 'order') {
    switch (status) {
      case 'CONFIRMED':
        colorStyles = 'bg-blue-50 text-blue-700 border-blue-200';
        break;
      case 'PROCESSING':
        colorStyles = 'bg-purple-50 text-purple-700 border-purple-200';
        break;
      case 'SHIPPED':
        colorStyles = 'bg-amber-50 text-amber-700 border-amber-200';
        break;
      case 'DELIVERED':
        colorStyles = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        break;
      case 'CANCELLED':
        colorStyles = 'bg-rose-50 text-rose-700 border-rose-200';
        break;
      default:
        colorStyles = 'bg-slate-50 text-slate-700 border-slate-200';
    }
  } else {
    // product status
    switch (status) {
      case 'IN_STOCK':
        colorStyles = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        break;
      case 'LOW_STOCK':
        colorStyles = 'bg-amber-50 text-amber-700 border-amber-200';
        break;
      case 'OUT_OF_STOCK':
        colorStyles = 'bg-rose-50 text-rose-700 border-rose-200';
        break;
    }
  }

  const formatText = (text: string) => {
    return text.replace(/_/g, ' ');
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide uppercase ${colorStyles}`}
    >
      {formatText(status)}
    </span>
  );
}
