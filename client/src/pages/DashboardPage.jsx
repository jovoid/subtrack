import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Download,
  IndianRupee,
  Layers,
  LogOut,
  PiggyBank,
  Plus,
  RotateCcw,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  createSubscription,
  deleteSubscription,
  extractErrorMessage,
  fetchSubscriptions,
  markSubscriptionPaid,
  seedDemoSubscriptions,
  updateSubscription,
} from '../api/subscriptions';
import AnalyticsAndInsights from '../components/AnalyticsAndInsights';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import SubscriptionModal from '../components/SubscriptionModal';
import SubscriptionTable from '../components/SubscriptionTable';
import ToastContainer from '../components/ToastContainer';
import { useAuth } from '../context/AuthContext';
import {
  exportSubscriptionsToCsv,
  formatINR,
  getAnnualEquivalent,
  getGrossMonthlyEquivalent,
  getMonthlyEquivalent,
} from '../utils/formatters';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout, savePreferences } = useAuth();

  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [ownershipFilter, setOwnershipFilter] = useState('All');

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Toasts
  const [toasts, setToasts] = useState([]);

  // Budget cap synced to MongoDB user preferences
  const [budgetCap, setBudgetCap] = useState(user?.monthlyBudgetCap ?? 2500);
  const budgetTimerRef = useRef(null);

  useEffect(() => {
    if (user?.monthlyBudgetCap !== undefined) {
      setBudgetCap(user.monthlyBudgetCap);
    }
  }, [user?.monthlyBudgetCap]);

  const addToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadAllSubscriptions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSubscriptions();
      setSubscriptions(Array.isArray(data) ? data : []);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to load subscriptions'), 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAllSubscriptions();
  }, [loadAllSubscriptions]);

  const handleBudgetInput = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setBudgetCap('');
      return;
    }
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      setBudgetCap(parsed);
      if (budgetTimerRef.current) clearTimeout(budgetTimerRef.current);
      budgetTimerRef.current = setTimeout(() => {
        savePreferences({ monthlyBudgetCap: parsed }).catch(() => {
          // Silent retry fallback
        });
      }, 600);
    }
  };

  // Financial KPI derivations
  const metrics = useMemo(() => {
    let monthlySpend = 0;
    let grossMonthlySpend = 0;
    let annualSpend = 0;
    let activeCount = 0;
    let pausedCount = 0;
    let cancelledCount = 0;
    let sharedCount = 0;
    let potentialMonthlySavings = 0;

    for (const sub of subscriptions) {
      if (sub.status === 'Active') {
        activeCount += 1;
        const m = getMonthlyEquivalent(sub);
        const g = getGrossMonthlyEquivalent(sub);
        const a = getAnnualEquivalent(sub);
        monthlySpend += m;
        grossMonthlySpend += g;
        annualSpend += a;
        if (sub.isShared && sub.splitCount > 1) {
          sharedCount += 1;
        }
        if (sub.usageFrequency === 'Rarely' || sub.usageFrequency === 'Unused') {
          potentialMonthlySavings += m;
        }
      } else if (sub.status === 'Paused') {
        pausedCount += 1;
      } else if (sub.status === 'Cancelled') {
        cancelledCount += 1;
      }
    }

    const splitSavingsMonthly = Math.max(0, grossMonthlySpend - monthlySpend);
    const dailyBurn = monthlySpend / 30;

    return {
      monthlySpend,
      annualSpend,
      activeCount,
      pausedCount,
      cancelledCount,
      sharedCount,
      splitSavingsMonthly,
      potentialMonthlySavings,
      dailyBurn,
    };
  }, [subscriptions]);

  const filteredSubscriptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return subscriptions.filter((sub) => {
      const matchesSearch = !query || sub.name.toLowerCase().includes(query);
      const matchesCategory =
        selectedCategory === 'All' || sub.category === selectedCategory;
      const matchesStatus = selectedStatus === 'All' || sub.status === selectedStatus;
      const isShared = Boolean(sub.isShared && sub.splitCount > 1);
      const matchesOwnership =
        ownershipFilter === 'All' ||
        (ownershipFilter === 'Shared' && isShared) ||
        (ownershipFilter === 'Personal' && !isShared);
      return matchesSearch && matchesCategory && matchesStatus && matchesOwnership;
    });
  }, [subscriptions, searchQuery, selectedCategory, selectedStatus, ownershipFilter]);

  const handleSaveSubscription = async (payload) => {
    setSubmitting(true);
    try {
      if (editingSubscription) {
        const updated = await updateSubscription(editingSubscription._id, payload);
        setSubscriptions((prev) =>
          prev.map((item) => (item._id === updated._id ? updated : item))
        );
        addToast(`Updated "${updated.name}"`);
      } else {
        const created = await createSubscription(payload);
        setSubscriptions((prev) =>
          [...prev, created].sort(
            (a, b) => new Date(a.nextRenewalDate) - new Date(b.nextRenewalDate)
          )
        );
        addToast(`Added "${created.name}" to your tracker`);
      }
      setModalOpen(false);
      setEditingSubscription(null);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not save subscription'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatusChange = async (sub, nextStatus) => {
    setUpdatingId(sub._id);
    try {
      const updated = await updateSubscription(sub._id, { status: nextStatus });
      setSubscriptions((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      addToast(`Marked "${updated.name}" as ${nextStatus}`);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not update status'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkPaid = async (sub) => {
    setUpdatingId(sub._id);
    try {
      const updated = await markSubscriptionPaid(sub._id);
      setSubscriptions((prev) =>
        prev
          .map((item) => (item._id === updated._id ? updated : item))
          .sort((a, b) => new Date(a.nextRenewalDate) - new Date(b.nextRenewalDate))
      );
      addToast(`Marked "${updated.name}" paid — advanced to next cycle`);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not advance renewal date'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSubscription(deleteTarget._id);
      setSubscriptions((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      addToast(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not delete subscription'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleLoadDemoData = async () => {
    setSeeding(true);
    try {
      const res = await seedDemoSubscriptions();
      const seededList = Array.isArray(res.subscriptions) ? res.subscriptions : [];
      setSubscriptions(
        seededList.sort((a, b) => new Date(a.nextRenewalDate) - new Date(b.nextRenewalDate))
      );
      setSearchQuery('');
      setSelectedCategory('All');
      setSelectedStatus('All');
      setOwnershipFilter('All');
      addToast(`Loaded ${seededList.length} realistic student demo subscriptions`);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to load demo data'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleExportCsv = () => {
    if (subscriptions.length === 0) {
      addToast('Add at least one subscription before exporting', 'error');
      return;
    }
    exportSubscriptionsToCsv(subscriptions);
    addToast('Downloaded SubTrack CSV expense report');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const numericCap = Number(budgetCap) || 0;
  const pctUsed = numericCap > 0 ? Math.round((metrics.monthlySpend / numericCap) * 100) : 0;
  const isOverBudget = numericCap > 0 && metrics.monthlySpend > numericCap;
  const budgetDiff = Math.abs(metrics.monthlySpend - numericCap);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-500 text-white shadow-sm">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                    SubTrack
                  </span>
                  {user?.isDemo && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      Demo
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {user?.name}
                  {user?.college ? ` · ${user.college}` : ''}
                </p>
              </div>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={handleLoadDemoData}
              disabled={seeding}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RotateCcw className={`h-3.5 w-3.5 text-slate-500 ${seeding ? 'animate-spin' : ''}`} />
              {seeding ? 'Loading...' : 'Load Demo Data'}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingSubscription(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              Add Subscription
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Dark Financial Command Center Strip */}
        <section className="bg-grid-dark overflow-hidden rounded-2xl border border-slate-800 p-6 text-white shadow-lg">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            {/* Left: Budget Cap Health */}
            <div className="max-w-xl flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Monthly Budget Health
                </span>
                {numericCap > 0 && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                      isOverBudget
                        ? 'bg-rose-500/20 text-rose-300 ring-1 ring-inset ring-rose-400/40'
                        : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-inset ring-emerald-400/40'
                    }`}
                  >
                    {isOverBudget ? (
                      <>
                        <AlertTriangle className="h-3 w-3" />
                        Over cap by {formatINR(budgetDiff)} ({pctUsed}%)
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3 w-3" />
                        {pctUsed}% used · {formatINR(budgetDiff)} left
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-3xl font-bold tabular-nums text-white sm:text-4xl">
                  {formatINR(metrics.monthlySpend)}
                </span>
                <span className="text-sm text-slate-400">/ month (your personal share)</span>
              </div>

              {/* Editable Cap Input + Progress Bar */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 focus-within:border-indigo-400">
                  <label
                    htmlFor="monthly-budget-cap"
                    className="whitespace-nowrap text-xs font-medium text-slate-300"
                  >
                    Budget Cap
                  </label>
                  <div className="flex items-center gap-0.5">
                    <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                    <input
                      id="monthly-budget-cap"
                      type="number"
                      min="0"
                      step="100"
                      value={budgetCap}
                      onChange={handleBudgetInput}
                      aria-label="Monthly Budget Cap in INR"
                      className="w-20 bg-transparent font-mono text-sm font-semibold text-white outline-none"
                    />
                  </div>
                </div>

                {numericCap > 0 && (
                  <div className="h-2.5 min-w-[140px] flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isOverBudget
                          ? 'bg-rose-500'
                          : pctUsed >= 85
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                      }`}
                      style={{ width: `${Math.min(pctUsed, 100)}%` }}
                    />
                  </div>
                )}

                <span className="font-mono text-xs text-slate-400">
                  ~{formatINR(metrics.dailyBurn)}/day burn
                </span>
              </div>
            </div>

            {/* Right: Roommate Split Savings Highlight */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:w-80">
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Users className="h-3.5 w-3.5 text-emerald-400" />
                  Split Savings
                </div>
                <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-emerald-400">
                  {formatINR(metrics.splitSavingsMonthly)}/mo
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {metrics.sharedCount} shared plan{metrics.sharedCount === 1 ? '' : 's'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <PiggyBank className="h-3.5 w-3.5 text-amber-400" />
                  Waste Detected
                </div>
                <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-amber-300">
                  {formatINR(metrics.potentialMonthlySavings * 12)}/yr
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">From Rarely/Unused</p>
              </div>
            </div>
          </div>

          {/* Over Budget Alert Strip inside Dark Banner */}
          {isOverBudget && (
            <div
              role="alert"
              className="mt-5 flex flex-col gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-100 sm:flex-row sm:items-center sm:justify-between sm:text-sm"
            >
              <div className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>
                  Monthly Budget Cap Exceeded by{' '}
                  <strong className="font-mono text-white">{formatINR(budgetDiff)}</strong> —
                  pause or cancel Rarely/Unused subscriptions below to get back under{' '}
                  {formatINR(numericCap)}.
                </span>
              </div>
            </div>
          )}
        </section>

        {/* 4 KPI Summary Cards */}
        <section
          aria-label="Key Financial Metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Monthly Spend
                </p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                  {formatINR(metrics.monthlySpend)}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">
              Your normalized share (Yearly ÷ 12, after splits)
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Projected Annual Spend
                </p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                  {formatINR(metrics.annualSpend)}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <CalendarClock className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">
              Estimated 12-month personal outflow
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Subscriptions
                </p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                  {metrics.activeCount}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Layers className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">
              {metrics.pausedCount} paused · {metrics.cancelledCount} cancelled
            </p>
          </div>

          <div
            className={`rounded-2xl border bg-white p-5 shadow-sm ${
              metrics.potentialMonthlySavings > 0 ? 'border-amber-200' : 'border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Potential Monthly Savings
                </p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                  {formatINR(metrics.potentialMonthlySavings)}
                </p>
              </div>
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  metrics.potentialMonthlySavings > 0
                    ? 'bg-amber-50 text-amber-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <PiggyBank className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">
              {metrics.potentialMonthlySavings > 0
                ? `Save ${formatINR(metrics.potentialMonthlySavings * 12)}/yr on Rarely/Unused`
                : 'All active plans are used regularly'}
            </p>
          </div>
        </section>

        {/* Analytics & Renewal Alerts */}
        <AnalyticsAndInsights
          subscriptions={subscriptions}
          onQuickStatusChange={handleQuickStatusChange}
          onMarkPaid={handleMarkPaid}
          updatingId={updatingId}
        />

        {/* Subscription Manager */}
        <SubscriptionTable
          subscriptions={filteredSubscriptions}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          ownershipFilter={ownershipFilter}
          onOwnershipFilterChange={setOwnershipFilter}
          onEdit={(sub) => {
            setEditingSubscription(sub);
            setModalOpen(true);
          }}
          onDeleteRequest={setDeleteTarget}
          onQuickStatusChange={handleQuickStatusChange}
          onMarkPaid={handleMarkPaid}
          updatingId={updatingId}
          onOpenAddModal={() => {
            setEditingSubscription(null);
            setModalOpen(true);
          }}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        SubTrack · Student Subscription &amp; Recurring Bill Tracker ·{' '}
        <Link to="/terms" className="underline hover:text-slate-700">
          Terms
        </Link>{' '}
        ·{' '}
        <Link to="/privacy" className="underline hover:text-slate-700">
          Privacy
        </Link>
      </footer>

      <SubscriptionModal
        isOpen={modalOpen}
        editingSubscription={editingSubscription}
        onClose={() => {
          if (!submitting) {
            setModalOpen(false);
            setEditingSubscription(null);
          }
        }}
        onSave={handleSaveSubscription}
        submitting={submitting}
      />

      <DeleteConfirmModal
        subscription={deleteTarget}
        deleting={deleting}
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
