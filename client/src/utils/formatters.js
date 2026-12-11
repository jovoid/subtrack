export const CATEGORIES = [
  'Entertainment',
  'Education & Dev',
  'Cloud & Storage',
  'Music & Audio',
  'Utilities',
  'Other',
];

export const BILLING_CYCLES = ['Monthly', 'Yearly'];
export const USAGE_FREQUENCIES = ['Daily', 'Weekly', 'Rarely', 'Unused'];
export const STATUSES = ['Active', 'Paused', 'Cancelled'];
export const PAYMENT_METHODS = ['UPI AutoPay', 'Debit Card', 'Credit Card', 'NetBanking', 'Wallet'];

export const STUDENT_PRESETS = [
  {
    label: 'Spotify Student',
    name: 'Spotify Student',
    category: 'Music & Audio',
    amount: 59,
    billingCycle: 'Monthly',
    usageFrequency: 'Daily',
    paymentMethod: 'UPI AutoPay',
    isShared: false,
    splitCount: 1,
  },
  {
    label: 'YouTube Student',
    name: 'YouTube Premium Student',
    category: 'Entertainment',
    amount: 89,
    billingCycle: 'Monthly',
    usageFrequency: 'Weekly',
    paymentMethod: 'UPI AutoPay',
    isShared: false,
    splitCount: 1,
  },
  {
    label: 'Netflix Mobile',
    name: 'Netflix Mobile',
    category: 'Entertainment',
    amount: 149,
    billingCycle: 'Monthly',
    usageFrequency: 'Weekly',
    paymentMethod: 'UPI AutoPay',
    isShared: false,
    splitCount: 1,
  },
  {
    label: 'Google One 100GB',
    name: 'Google One 100GB',
    category: 'Cloud & Storage',
    amount: 130,
    billingCycle: 'Monthly',
    usageFrequency: 'Daily',
    paymentMethod: 'Debit Card',
    isShared: false,
    splitCount: 1,
  },
  {
    label: 'ChatGPT Plus (Split ÷2)',
    name: 'ChatGPT Plus',
    category: 'Education & Dev',
    amount: 1650,
    billingCycle: 'Monthly',
    usageFrequency: 'Daily',
    paymentMethod: 'Credit Card',
    isShared: true,
    splitCount: 2,
  },
  {
    label: 'Hostel Wi-Fi (Split ÷3)',
    name: 'Hostel Wi-Fi',
    category: 'Utilities',
    amount: 999,
    billingCycle: 'Monthly',
    usageFrequency: 'Daily',
    paymentMethod: 'UPI AutoPay',
    isShared: true,
    splitCount: 3,
  },
];

export const CATEGORY_COLORS = {
  'Education & Dev': '#6366f1',
  Entertainment: '#0ea5e9',
  'Cloud & Storage': '#10b981',
  'Music & Audio': '#8b5cf6',
  Utilities: '#f59e0b',
  Other: '#64748b',
};

export const CATEGORY_BADGE_STYLES = {
  'Education & Dev': 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Entertainment: 'bg-sky-50 text-sky-700 ring-sky-200',
  'Cloud & Storage': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'Music & Audio': 'bg-violet-50 text-violet-700 ring-violet-200',
  Utilities: 'bg-amber-50 text-amber-700 ring-amber-200',
  Other: 'bg-slate-100 text-slate-700 ring-slate-200',
};

export const USAGE_BADGE_STYLES = {
  Daily: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Weekly: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Rarely: 'bg-amber-50 text-amber-700 ring-amber-200',
  Unused: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export const STATUS_BADGE_STYLES = {
  Active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Paused: 'bg-amber-50 text-amber-700 ring-amber-200',
  Cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export function formatINR(value, { decimals = 0 } = {}) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatINRSmart(value) {
  const num = Number(value) || 0;
  const isWhole = Math.abs(num - Math.round(num)) < 0.01;
  return formatINR(num, { decimals: isWhole ? 0 : 2 });
}

export function getPersonalAmount(sub) {
  const amount = Number(sub?.amount) || 0;
  const split = sub?.isShared && sub?.splitCount > 1 ? Number(sub.splitCount) : 1;
  return amount / split;
}

export function getMonthlyEquivalent(sub) {
  const personal = getPersonalAmount(sub);
  return sub?.billingCycle === 'Yearly' ? personal / 12 : personal;
}

export function getGrossMonthlyEquivalent(sub) {
  const amount = Number(sub?.amount) || 0;
  return sub?.billingCycle === 'Yearly' ? amount / 12 : amount;
}

export function getAnnualEquivalent(sub) {
  const personal = getPersonalAmount(sub);
  return sub?.billingCycle === 'Yearly' ? personal : personal * 12;
}

export function getDaysUntilRenewal(dateInput) {
  if (!dateInput) return null;
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;

  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate()
  );
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export function getRenewalCountdown(dateInput, status = 'Active') {
  const days = getDaysUntilRenewal(dateInput);
  if (days === null) {
    return { days: null, label: 'No date', badgeClass: 'bg-slate-100 text-slate-600' };
  }
  if (status !== 'Active') {
    return {
      days,
      label: status,
      badgeClass: 'bg-slate-100 text-slate-500',
    };
  }
  if (days < 0) {
    return {
      days,
      label: `${Math.abs(days)}d overdue`,
      badgeClass: 'bg-rose-100 text-rose-700 border border-rose-200',
    };
  }
  if (days === 0) {
    return {
      days,
      label: 'Due Today',
      badgeClass: 'bg-rose-100 text-rose-700 border border-rose-200',
    };
  }
  if (days === 1) {
    return {
      days,
      label: 'In 1 day',
      badgeClass: 'bg-rose-50 text-rose-700 border border-rose-200',
    };
  }
  if (days <= 3) {
    return {
      days,
      label: `In ${days} days`,
      badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
    };
  }
  if (days <= 7) {
    return {
      days,
      label: `In ${days} days`,
      badgeClass: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
    };
  }
  return {
    days,
    label: `In ${days} days`,
    badgeClass: 'bg-slate-100 text-slate-600 border border-slate-200',
  };
}

export function formatShortDate(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function toDateInputValue(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getCostPerUse(sub) {
  const monthly = getMonthlyEquivalent(sub);
  const usageMap = {
    Daily: 30,
    Weekly: 4,
    Rarely: 1,
    Unused: 0,
  };
  const estimatedUses = usageMap[sub?.usageFrequency] ?? 4;
  if (estimatedUses === 0) {
    return {
      value: Infinity,
      label: 'No usage',
      subLabel: 'Waste alert',
      tone: 'text-rose-600 font-semibold',
    };
  }
  const perUse = monthly / estimatedUses;
  const formatted = formatINR(perUse, { decimals: perUse < 10 ? 1 : 0 });
  const tone =
    sub?.usageFrequency === 'Rarely'
      ? 'text-amber-700 font-semibold'
      : sub?.usageFrequency === 'Daily'
        ? 'text-emerald-700 font-medium'
        : 'text-slate-700 font-medium';

  return {
    value: perUse,
    label: `${formatted}/use`,
    subLabel: `~${estimatedUses} uses/mo`,
    tone,
  };
}

/**
 * Projects actual cash outflow over the next 6 calendar months:
 * Monthly plans occur in every month; Yearly plans hit in the month of nextRenewalDate.
 */
export function getSixMonthForecast(subscriptions) {
  const activeSubs = subscriptions.filter((s) => s.status === 'Active');
  const now = new Date();
  const months = [];

  for (let i = 0; i < 6; i += 1) {
    const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() + i, 1));
    const year = d.getUTCFullYear();
    const monthIndex = d.getUTCMonth();
    const label = new Intl.DateTimeFormat('en-IN', {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    }).format(d);

    let monthlyTotal = 0;
    let yearlySpike = 0;

    for (const sub of activeSubs) {
      const share = getPersonalAmount(sub);
      if (sub.billingCycle === 'Monthly') {
        monthlyTotal += share;
      } else if (sub.billingCycle === 'Yearly' && sub.nextRenewalDate) {
        const rd = new Date(sub.nextRenewalDate);
        if (!Number.isNaN(rd.getTime())) {
          if (rd.getUTCFullYear() === year && rd.getUTCMonth() === monthIndex) {
            yearlySpike += share;
          }
        }
      }
    }

    months.push({
      label,
      recurring: Math.round(monthlyTotal),
      yearlyRenewals: Math.round(yearlySpike),
      total: Math.round(monthlyTotal + yearlySpike),
    });
  }

  return months;
}

export function exportSubscriptionsToCsv(subscriptions) {
  const headers = [
    'Name',
    'Category',
    'Total Bill (INR)',
    'Split Ways',
    'Your Share (INR)',
    'Billing Cycle',
    'Normalized Monthly (INR)',
    'Next Renewal Date',
    'Usage Frequency',
    'Payment Method',
    'Status',
    'Notes',
  ];

  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = subscriptions.map((s) => [
    s.name,
    s.category,
    s.amount,
    s.isShared ? s.splitCount : 1,
    getPersonalAmount(s).toFixed(2),
    s.billingCycle,
    getMonthlyEquivalent(s).toFixed(2),
    toDateInputValue(s.nextRenewalDate),
    s.usageFrequency,
    s.paymentMethod || 'UPI AutoPay',
    s.status,
    s.notes || '',
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsv).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `subtrack-report-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
