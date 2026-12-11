import { AlertTriangle, Loader2 } from 'lucide-react';
import { formatINRSmart } from '../utils/formatters';

export default function DeleteConfirmModal({
  subscription,
  deleting,
  onCancel,
  onConfirm,
}) {
  if (!subscription) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deleting) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 id="delete-modal-title" className="text-base font-bold text-slate-900">
              Delete {subscription.name}?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              This will permanently remove{' '}
              <span className="font-semibold text-slate-900">{subscription.name}</span> (
              {formatINRSmart(subscription.amount)}/{subscription.billingCycle}) from your tracker.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Keep Plan
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
            Delete Subscription
          </button>
        </div>
      </div>
    </div>
  );
}
