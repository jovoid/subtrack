import { useEffect, useState } from 'react';
import { Loader2, Sparkles, Users, X } from 'lucide-react';
import {
  BILLING_CYCLES,
  CATEGORIES,
  PAYMENT_METHODS,
  STATUSES,
  STUDENT_PRESETS,
  USAGE_FREQUENCIES,
  formatINRSmart,
  toDateInputValue,
} from '../utils/formatters';

function getInitialFormState(editingSubscription) {
  if (editingSubscription) {
    return {
      name: editingSubscription.name || '',
      category: editingSubscription.category || 'Entertainment',
      amount: editingSubscription.amount != null ? String(editingSubscription.amount) : '',
      billingCycle: editingSubscription.billingCycle || 'Monthly',
      nextRenewalDate: toDateInputValue(editingSubscription.nextRenewalDate),
      usageFrequency: editingSubscription.usageFrequency || 'Weekly',
      paymentMethod: editingSubscription.paymentMethod || 'UPI AutoPay',
      status: editingSubscription.status || 'Active',
      isShared: Boolean(editingSubscription.isShared),
      splitCount: editingSubscription.splitCount || 2,
      notes: editingSubscription.notes || '',
    };
  }

  const defaultDate = new Date();
  defaultDate.setDate(defaultDate.getDate() + 7);
  const yyyy = defaultDate.getFullYear();
  const mm = String(defaultDate.getMonth() + 1).padStart(2, '0');
  const dd = String(defaultDate.getDate()).padStart(2, '0');

  return {
    name: '',
    category: 'Education & Dev',
    amount: '',
    billingCycle: 'Monthly',
    nextRenewalDate: `${yyyy}-${mm}-${dd}`,
    usageFrequency: 'Weekly',
    paymentMethod: 'UPI AutoPay',
    status: 'Active',
    isShared: false,
    splitCount: 2,
    notes: '',
  };
}

export default function SubscriptionModal({
  isOpen,
  editingSubscription,
  onClose,
  onSave,
  submitting,
}) {
  const [form, setForm] = useState(() => getInitialFormState(editingSubscription));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      setForm(getInitialFormState(editingSubscription));
      setErrors({});
    }
  }, [isOpen, editingSubscription]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const applyPreset = (preset) => {
    setForm((prev) => ({
      ...prev,
      name: preset.name,
      category: preset.category,
      amount: String(preset.amount),
      billingCycle: preset.billingCycle,
      usageFrequency: preset.usageFrequency,
      paymentMethod: preset.paymentMethod,
      isShared: preset.isShared,
      splitCount: preset.splitCount > 1 ? preset.splitCount : 2,
    }));
    setErrors({});
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) {
      nextErrors.name = 'Subscription name is required';
    }
    const numericAmount = Number(form.amount);
    if (form.amount === '' || Number.isNaN(numericAmount) || numericAmount < 1) {
      nextErrors.amount = 'Enter a valid amount of at least ₹1';
    }
    if (!form.nextRenewalDate) {
      nextErrors.nextRenewalDate = 'Next renewal date is required';
    } else {
      const parsed = new Date(form.nextRenewalDate);
      if (Number.isNaN(parsed.getTime())) {
        nextErrors.nextRenewalDate = 'Enter a valid date';
      }
    }
    if (!CATEGORIES.includes(form.category)) {
      nextErrors.category = 'Select a valid category';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    await onSave({
      name: form.name.trim(),
      category: form.category,
      amount: Number(form.amount),
      billingCycle: form.billingCycle,
      nextRenewalDate: form.nextRenewalDate,
      usageFrequency: form.usageFrequency,
      paymentMethod: form.paymentMethod.trim() || 'UPI AutoPay',
      status: form.status,
      isShared: Boolean(form.isShared),
      splitCount: form.isShared ? Math.max(2, Number(form.splitCount) || 2) : 1,
      notes: form.notes.trim(),
    });
  };

  const isEditing = Boolean(editingSubscription);
  const numericAmt = Number(form.amount) || 0;
  const effectiveSplit = form.isShared ? Math.max(2, Number(form.splitCount) || 2) : 1;
  const personalSharePreview = numericAmt / effectiveSplit;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="modal-title" className="text-lg font-bold text-slate-900">
              {isEditing ? 'Edit Subscription' : 'Add New Subscription'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEditing
                ? 'Update billing details, roommate split, or renewal date'
                : 'Pick a popular student preset or enter any custom recurring bill'}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          {/* Quick Student Presets (Add Mode Only) */}
          {!isEditing && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                Quick Student Presets
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STUDENT_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {preset.label} · ₹{preset.amount}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Name */}
          <div>
            <label htmlFor="sub-name" className="block text-xs font-semibold text-slate-700">
              Subscription Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="sub-name"
              type="text"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g., GitHub Copilot, Spotify Student, Hostel Wi-Fi"
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                errors.name
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
              }`}
            />
            {errors.name && <p className="mt-1 text-xs font-medium text-rose-600">{errors.name}</p>}
          </div>

          {/* Category + Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-category" className="block text-xs font-semibold text-slate-700">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                id="sub-category"
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sub-status" className="block text-xs font-semibold text-slate-700">
                Status
              </label>
              <select
                id="sub-status"
                value={form.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Amount + Billing Cycle */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-amount" className="block text-xs font-semibold text-slate-700">
                Total Plan Amount (₹ INR) <span className="text-rose-500">*</span>
              </label>
              <input
                id="sub-amount"
                type="number"
                min="1"
                step="1"
                value={form.amount}
                onChange={(e) => handleChange('amount', e.target.value)}
                placeholder="e.g., 149"
                className={`mt-1.5 w-full rounded-xl border px-3.5 py-2 font-mono text-sm text-slate-900 outline-none transition focus:ring-2 ${
                  errors.amount
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {errors.amount && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.amount}</p>
              )}
            </div>

            <div>
              <label htmlFor="sub-cycle" className="block text-xs font-semibold text-slate-700">
                Billing Cycle
              </label>
              <select
                id="sub-cycle"
                value={form.billingCycle}
                onChange={(e) => handleChange('billingCycle', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
              >
                {BILLING_CYCLES.map((cycle) => (
                  <option key={cycle} value={cycle}>
                    {cycle}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Roommate / Shared Split Toggle */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <label htmlFor="sub-shared" className="text-xs font-semibold text-slate-900">
                    Split with roommates or friends
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Track only your personal INR share in budgets and KPIs
                  </p>
                </div>
              </div>
              <input
                id="sub-shared"
                type="checkbox"
                checked={form.isShared}
                onChange={(e) => handleChange('isShared', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
            </div>

            {form.isShared && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="sub-split" className="text-xs font-medium text-slate-700">
                    Split between
                  </label>
                  <select
                    id="sub-split"
                    value={form.splitCount}
                    onChange={(e) => handleChange('splitCount', Number(e.target.value))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900"
                  >
                    {[2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} people
                      </option>
                    ))}
                  </select>
                </div>
                <span className="font-mono text-xs font-semibold text-emerald-700">
                  Your share: {numericAmt > 0 ? formatINRSmart(personalSharePreview) : '₹0'}/
                  {form.billingCycle === 'Yearly' ? 'yr' : 'mo'}
                </span>
              </div>
            )}
          </div>

          {/* Next Renewal Date + Usage Frequency */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-renewal" className="block text-xs font-semibold text-slate-700">
                Next Renewal Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="sub-renewal"
                type="date"
                value={form.nextRenewalDate}
                onChange={(e) => handleChange('nextRenewalDate', e.target.value)}
                className={`mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                  errors.nextRenewalDate
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                }`}
              />
              {errors.nextRenewalDate && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.nextRenewalDate}</p>
              )}
            </div>

            <div>
              <label htmlFor="sub-usage" className="block text-xs font-semibold text-slate-700">
                Usage Frequency
              </label>
              <select
                id="sub-usage"
                value={form.usageFrequency}
                onChange={(e) => handleChange('usageFrequency', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
              >
                {USAGE_FREQUENCIES.map((freq) => (
                  <option key={freq} value={freq}>
                    {freq}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <label htmlFor="sub-payment" className="block text-xs font-semibold text-slate-700">
              Payment Method
            </label>
            <select
              id="sub-payment"
              value={form.paymentMethod}
              onChange={(e) => handleChange('paymentMethod', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="sub-notes" className="block text-xs font-semibold text-slate-700">
              Notes (Optional)
            </label>
            <textarea
              id="sub-notes"
              rows="2"
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="e.g., Shared with hostel roommate, student discount verified..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Add Subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
