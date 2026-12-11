import { useState } from 'react';
import { BellRing, Check, PauseCircle, Sparkles, XCircle } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CATEGORY_COLORS,
  formatINR,
  formatINRSmart,
  formatShortDate,
  getAnnualEquivalent,
  getMonthlyEquivalent,
  getPersonalAmount,
  getRenewalCountdown,
  getSixMonthForecast,
} from '../utils/formatters';

function CategoryTooltip({ active, payload, totalSpend }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0];
  const pct = totalSpend > 0 ? Math.round((item.value / totalSpend) * 100) : 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <div className="flex items-center gap-2 font-semibold text-slate-900">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.payload.color }}
        />
        {item.name}
      </div>
      <div className="mt-1 font-mono text-slate-700">
        {formatINRSmart(item.value)}/mo <span className="text-slate-400">({pct}%)</span>
      </div>
    </div>
  );
}

function ForecastTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-semibold text-slate-900">{label}</p>
      <div className="mt-1.5 space-y-1 font-mono">
        <div className="flex items-center justify-between gap-4 text-slate-600">
          <span>Monthly plans:</span>
          <span className="font-semibold text-slate-900">{formatINR(row.recurring)}</span>
        </div>
        {row.yearlyRenewals > 0 && (
          <div className="flex items-center justify-between gap-4 text-amber-700">
            <span>Annual renewals:</span>
            <span className="font-semibold">{formatINR(row.yearlyRenewals)}</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1 text-indigo-700">
          <span className="font-sans font-semibold">Projected due:</span>
          <span className="font-bold">{formatINR(row.total)}</span>
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsAndInsights({
  subscriptions,
  onQuickStatusChange,
  onMarkPaid,
  updatingId,
}) {
  const [chartMode, setChartMode] = useState('category'); // 'category' | 'forecast'

  const activeSubs = subscriptions.filter((s) => s.status === 'Active');

  const categoryTotals = activeSubs.reduce((acc, sub) => {
    const monthly = getMonthlyEquivalent(sub);
    acc[sub.category] = (acc[sub.category] || 0) + monthly;
    return acc;
  }, {});

  const chartData = Object.entries(categoryTotals)
    .map(([name, value]) => ({
      name,
      value: Number(value.toFixed(2)),
      color: CATEGORY_COLORS[name] || '#64748b',
    }))
    .sort((a, b) => b.value - a.value);

  const totalMonthlySpend = chartData.reduce((sum, d) => sum + d.value, 0);
  const forecastData = getSixMonthForecast(subscriptions);

  // Upcoming renewals within next 7 days (also overdue active items)
  const upcomingRenewals = activeSubs
    .map((sub) => ({
      ...sub,
      countdown: getRenewalCountdown(sub.nextRenewalDate, sub.status),
    }))
    .filter((sub) => sub.countdown.days !== null && sub.countdown.days <= 7)
    .sort((a, b) => a.countdown.days - b.countdown.days);

  // Waste & Cost-per-use flags (Active + Rarely/Unused)
  const wasteCandidates = activeSubs
    .filter((sub) => sub.usageFrequency === 'Unused' || sub.usageFrequency === 'Rarely')
    .sort((a, b) => getAnnualEquivalent(b) - getAnnualEquivalent(a));

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Category Donut / 6-Month Cashflow Forecast */}
      <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {chartMode === 'category' ? 'Spend by Category' : '6-Month Cashflow Forecast'}
            </h2>
            <p className="text-xs text-slate-500">
              {chartMode === 'category'
                ? 'Your personal share per month (Active plans)'
                : 'Projected monthly bills + annual renewal spikes'}
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setChartMode('category')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                chartMode === 'category'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => setChartMode('forecast')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                chartMode === 'forecast'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              6-Mo Forecast
            </button>
          </div>
        </div>

        {activeSubs.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <p className="text-sm font-medium text-slate-500">No active spend to visualize</p>
            <p className="mt-1 text-xs text-slate-400">
              Add an active subscription or click Load Demo Data to populate charts.
            </p>
          </div>
        ) : chartMode === 'category' ? (
          <>
            <div className="relative mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CategoryTooltip totalSpend={totalMonthlySpend} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Your Share
                </span>
                <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
                  {formatINR(totalMonthlySpend)}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              {chartData.map((entry) => {
                const pct =
                  totalMonthlySpend > 0
                    ? Math.round((entry.value / totalMonthlySpend) * 100)
                    : 0;
                return (
                  <div
                    key={entry.name}
                    className="flex items-center justify-between text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span className="font-medium text-slate-700">{entry.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {formatINRSmart(entry.value)}
                      </span>
                      <span className="w-9 text-right font-mono text-xs text-slate-400">
                        {pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-5 flex flex-1 flex-col justify-between">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={forecastData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip content={<ForecastTooltip />} />
                  <Bar dataKey="recurring" stackId="cash" fill="#4f46e5" radius={[0, 0, 4, 4]} />
                  <Bar
                    dataKey="yearlyRenewals"
                    stackId="cash"
                    fill="#f59e0b"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
                  Monthly plans
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
                  Annual spikes
                </span>
              </div>
              <span className="font-mono font-semibold text-slate-700">
                6-mo est: {formatINR(forecastData.reduce((s, r) => s + r.total, 0))}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Right: Upcoming Renewals & Smart Insights */}
      <div className="flex flex-col gap-6 lg:col-span-7">
        {/* Upcoming Renewals (Next 7 Days) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <BellRing className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Upcoming Renewals (Next 7 Days)
                </h2>
                <p className="text-xs text-slate-500">
                  Mark bills paid once debited to auto-advance the next cycle
                </p>
              </div>
            </div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700">
              {upcomingRenewals.length} due
            </span>
          </div>

          {upcomingRenewals.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-xs text-slate-500">
              No active subscriptions renewing in the next 7 days.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {upcomingRenewals.map((sub) => {
                const personalAmt = getPersonalAmount(sub);
                const isBusy = updatingId === sub._id;
                return (
                  <li
                    key={sub._id}
                    className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{sub.name}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${sub.countdown.badgeClass}`}
                        >
                          {sub.countdown.label}
                        </span>
                        {sub.isShared && sub.splitCount > 1 && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Split ÷{sub.splitCount}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatShortDate(sub.nextRenewalDate)} · {sub.paymentMethod || 'UPI AutoPay'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                          {formatINRSmart(personalAmt)}
                        </span>
                        <span className="ml-1 text-xs text-slate-500">
                          /{sub.billingCycle === 'Yearly' ? 'yr' : 'mo'}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onMarkPaid(sub)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark Paid
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Smart Waste & Cost-Per-Use Insights */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Cost-Per-Use &amp; Waste Radar
                </h2>
                <p className="text-xs text-slate-500">
                  Active plans marked Rarely or Unused with instant 1-click savings
                </p>
              </div>
            </div>
            {wasteCandidates.length > 0 && (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 font-mono text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                {wasteCandidates.length} flagged
              </span>
            )}
          </div>

          {wasteCandidates.length === 0 ? (
            <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-4 text-xs font-medium text-emerald-800">
              Clean spend! None of your active subscriptions are marked Rarely or Unused.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {wasteCandidates.map((sub) => {
                const yearlySavings = Math.round(getAnnualEquivalent(sub));
                const isBusy = updatingId === sub._id;
                return (
                  <div
                    key={sub._id}
                    className="flex flex-col gap-3 rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{sub.name}</span>
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                          {sub.usageFrequency}
                        </span>
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          Consider Cancelling — Save {formatINR(yearlySavings)}/yr
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Your share: {formatINRSmart(getMonthlyEquivalent(sub))}/mo ({sub.billingCycle})
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onQuickStatusChange(sub, 'Paused')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-amber-800 shadow-sm transition hover:bg-amber-50 disabled:opacity-50"
                      >
                        <PauseCircle className="h-3.5 w-3.5" />
                        Pause
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onQuickStatusChange(sub, 'Cancelled')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
