import { useEffect, useRef } from 'react';
import {
  Check,
  CheckCircle2,
  Edit3,
  PauseCircle,
  PlayCircle,
  Search,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_BADGE_STYLES,
  STATUSES,
  STATUS_BADGE_STYLES,
  USAGE_BADGE_STYLES,
  formatINRSmart,
  formatShortDate,
  getCostPerUse,
  getMonthlyEquivalent,
  getPersonalAmount,
  getRenewalCountdown,
} from '../utils/formatters';

export default function SubscriptionTable({
  subscriptions,
  loading,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
  ownershipFilter,
  onOwnershipFilterChange,
  onEdit,
  onDeleteRequest,
  onQuickStatusChange,
  onMarkPaid,
  updatingId,
  onOpenAddModal,
}) {
  const searchInputRef = useRef(null);
  const categoryOptions = ['All', ...CATEGORIES];
  const statusOptions = ['All', ...STATUSES];
  const ownershipOptions = ['All', 'Personal', 'Shared'];

  // Press `/` anywhere outside inputs to jump to search
  useEffect(() => {
    const onKey = (e) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const getNextToggleAction = (status) => {
    if (status === 'Active') {
      return {
        nextStatus: 'Paused',
        label: 'Pause',
        icon: PauseCircle,
        style: 'text-amber-700 hover:bg-amber-50 border-amber-200',
      };
    }
    if (status === 'Paused') {
      return {
        nextStatus: 'Active',
        label: 'Resume',
        icon: PlayCircle,
        style: 'text-emerald-700 hover:bg-emerald-50 border-emerald-200',
      };
    }
    return {
      nextStatus: 'Active',
      label: 'Reactivate',
      icon: CheckCircle2,
      style: 'text-indigo-700 hover:bg-indigo-50 border-indigo-200',
    };
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Toolbar Header */}
      <div className="border-b border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Subscription Manager</h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              Track your share on split bills, cost-per-use efficiency, and renewal schedules
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search */}
            <div className="relative flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search plans..."
                aria-label="Search subscriptions by name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 sm:w-56"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                /
              </span>
            </div>

            {/* Ownership Filter */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              {ownershipOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onOwnershipFilterChange(opt)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    ownershipFilter === opt
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            {/* Status Filter */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              {statusOptions.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onStatusChange(st)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    selectedStatus === st
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {categoryOptions.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3 p-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-14 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="text-sm font-semibold text-slate-700">No matching subscriptions found</p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your filters or add a new subscription to start tracking.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-4 inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            + Add Subscription
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3.5">Subscription</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Your Share</th>
                  <th className="px-4 py-3.5">Norm. / Mo</th>
                  <th className="px-4 py-3.5">Next Renewal</th>
                  <th className="px-4 py-3.5">Usage &amp; Cost/Use</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subscriptions.map((sub) => {
                  const countdown = getRenewalCountdown(sub.nextRenewalDate, sub.status);
                  const cpu = getCostPerUse(sub);
                  const toggle = getNextToggleAction(sub.status);
                  const ToggleIcon = toggle.icon;
                  const isBusy = updatingId === sub._id;
                  const personalAmt = getPersonalAmount(sub);

                  return (
                    <tr
                      key={sub._id}
                      className={`transition hover:bg-slate-50/80 ${
                        sub.status === 'Cancelled' ? 'opacity-65' : ''
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{sub.name}</span>
                          {sub.isShared && sub.splitCount > 1 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                              <Users className="h-3 w-3" />
                              Split ÷{sub.splitCount}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {sub.paymentMethod || 'UPI AutoPay'}
                          {sub.isShared && sub.splitCount > 1
                            ? ` · Total bill ${formatINRSmart(sub.amount)}`
                            : ''}
                          {sub.notes ? ` · ${sub.notes}` : ''}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                            CATEGORY_BADGE_STYLES[sub.category] || CATEGORY_BADGE_STYLES.Other
                          }`}
                        >
                          {sub.category}
                        </span>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="font-mono font-semibold tabular-nums text-slate-900">
                          {formatINRSmart(personalAmt)}
                        </span>
                        <span className="ml-1 text-xs text-slate-500">
                          / {sub.billingCycle}
                        </span>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap font-mono font-medium tabular-nums text-slate-700">
                        {formatINRSmart(getMonthlyEquivalent(sub))}/mo
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-xs font-medium text-slate-700">
                          {formatShortDate(sub.nextRenewalDate)}
                        </div>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${countdown.badgeClass}`}
                        >
                          {countdown.label}
                        </span>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                              USAGE_BADGE_STYLES[sub.usageFrequency] ||
                              USAGE_BADGE_STYLES.Weekly
                            }`}
                          >
                            {sub.usageFrequency}
                          </span>
                          <span className={`font-mono text-xs ${cpu.tone}`}>{cpu.label}</span>
                        </div>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                            STATUS_BADGE_STYLES[sub.status] || STATUS_BADGE_STYLES.Active
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {sub.status === 'Active' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onMarkPaid(sub)}
                              title="Mark bill paid and advance renewal date"
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Paid
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onQuickStatusChange(sub, toggle.nextStatus)}
                            title={toggle.label}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${toggle.style}`}
                          >
                            <ToggleIcon className="h-3.5 w-3.5" />
                            {toggle.label}
                          </button>
                          {sub.status !== 'Cancelled' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onQuickStatusChange(sub, 'Cancelled')}
                              title="Cancel subscription"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEdit(sub)}
                            title="Edit subscription"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRequest(sub)}
                            title="Delete subscription"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Grid */}
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:hidden">
            {subscriptions.map((sub) => {
              const countdown = getRenewalCountdown(sub.nextRenewalDate, sub.status);
              const cpu = getCostPerUse(sub);
              const toggle = getNextToggleAction(sub.status);
              const ToggleIcon = toggle.icon;
              const isBusy = updatingId === sub._id;
              const personalAmt = getPersonalAmount(sub);

              return (
                <div
                  key={sub._id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900">{sub.name}</h3>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                              CATEGORY_BADGE_STYLES[sub.category] || CATEGORY_BADGE_STYLES.Other
                            }`}
                          >
                            {sub.category}
                          </span>
                          {sub.isShared && sub.splitCount > 1 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              Split ÷{sub.splitCount}
                            </span>
                          )}
                        </div>
                      </div>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                          STATUS_BADGE_STYLES[sub.status] || STATUS_BADGE_STYLES.Active
                        }`}
                      >
                        {sub.status}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2.5 text-xs">
                      <div>
                        <span className="text-slate-400">Your Share</span>
                        <p className="font-mono font-bold text-slate-900">
                          {formatINRSmart(personalAmt)} / {sub.billingCycle}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Monthly Norm.</span>
                        <p className="font-mono font-semibold text-slate-800">
                          {formatINRSmart(getMonthlyEquivalent(sub))}/mo
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Next Renewal</span>
                        <p className="font-medium text-slate-800">
                          {formatShortDate(sub.nextRenewalDate)}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Efficiency</span>
                        <p className={cpu.tone}>
                          {sub.usageFrequency} · {cpu.label}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      <span className="text-slate-500">{sub.paymentMethod || 'UPI AutoPay'}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${countdown.badgeClass}`}
                      >
                        {countdown.label}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-1.5">
                      {sub.status === 'Active' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onMarkPaid(sub)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Paid
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onQuickStatusChange(sub, toggle.nextStatus)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${toggle.style}`}
                      >
                        <ToggleIcon className="h-3.5 w-3.5" />
                        {toggle.label}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(sub)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRequest(sub)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
