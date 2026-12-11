import { Link } from 'react-router-dom';
import { ArrowLeft, Wallet } from 'lucide-react';

export default function LegalPage({ type = 'privacy' }) {
  const isPrivacy = type === 'privacy';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-display font-bold text-slate-900">
            <Wallet className="h-5 w-5 text-indigo-600" />
            SubTrack
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">Last updated: December 2026</p>

          <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600">
            {isPrivacy ? (
              <>
                <p>
                  SubTrack stores only the account details (name, email, optional college name,
                  and monthly budget cap) and the recurring subscription entries you explicitly add
                  to your workspace.
                </p>
                <p>
                  Passwords are hashed with bcrypt before storage, and API requests are
                  authenticated with signed JSON Web Tokens. SubTrack does not connect to bank
                  accounts, read SMS messages, or share data with third-party ad networks.
                </p>
                <p>
                  You can export your subscription records as a CSV file or delete individual
                  entries at any time directly from your dashboard.
                </p>
              </>
            ) : (
              <>
                <p>
                  SubTrack is a student personal budgeting and subscription tracking tool intended
                  to help you estimate monthly/annual INR expenses, split shared hostel bills, and
                  monitor upcoming renewal dates.
                </p>
                <p>
                  SubTrack does not directly charge payment methods or cancel third-party vendor
                  plans on your behalf—marking a plan as Paused or Cancelled in SubTrack updates
                  your personal budget tracker only.
                </p>
                <p>
                  Demo accounts (`demo@subtrack.app`) are shared evaluation sandboxes whose entries
                  can be reset via the Load Demo Data action.
                </p>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
