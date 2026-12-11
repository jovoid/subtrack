import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  Download,
  Loader2,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { extractErrorMessage, fetchPublicStats } from '../api/subscriptions';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, enterDemo } = useAuth();
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');
  const [stats, setStats] = useState({ totalUsers: 1, trackedPlans: 7 });

  useEffect(() => {
    fetchPublicStats()
      .then((res) => {
        if (res && typeof res.trackedPlans === 'number') {
          setStats(res);
        }
      })
      .catch(() => {
        // Silent fallback
      });
  }, []);

  const handleLaunchDemo = async () => {
    setDemoError('');
    setDemoLoading(true);
    try {
      await enterDemo();
      navigate('/dashboard');
    } catch (err) {
      setDemoError(extractErrorMessage(err, 'Could not launch demo workspace'));
    } finally {
      setDemoLoading(false);
    }
  };

  const features = [
    {
      icon: Wallet,
      title: 'Normalized INR Accounting',
      desc: 'Automatically converts annual bills like Amazon Prime (₹1,499/yr) into true monthly cost (₹125/mo) against your student budget cap.',
      tone: 'bg-indigo-50 text-indigo-600',
    },
    {
      icon: Users,
      title: 'Roommate & Hostel Bill Splitting',
      desc: 'Split shared Wi-Fi, OTT, or AI plans 2–6 ways so your dashboard tracks only your real personal share.',
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      icon: BarChart3,
      title: '6-Month Cashflow Forecast',
      desc: 'Spot upcoming annual renewal spikes months in advance before a surprise UPI AutoPay debit hits your account.',
      tone: 'bg-sky-50 text-sky-600',
    },
    {
      icon: Sparkles,
      title: 'Cost-Per-Use Waste Radar',
      desc: 'Flags plans marked Rarely or Unused with exact annual savings (e.g., Save ₹1,788/yr) and 1-click Pause or Cancel.',
      tone: 'bg-amber-50 text-amber-600',
    },
    {
      icon: BellRing,
      title: '7-Day Renewal Queue & Mark Paid',
      desc: 'Color-coded renewal countdowns plus a 1-click Mark Paid button that logs payment and advances the next due date.',
      tone: 'bg-rose-50 text-rose-600',
    },
    {
      icon: Download,
      title: 'Private Accounts & CSV Export',
      desc: 'Your subscriptions and monthly budget cap are saved privately to your account, with 1-click CSV export anytime.',
      tone: 'bg-violet-50 text-violet-600',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Dark Architectural Hero */}
      <div className="bg-grid-dark text-white">
        <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-400 text-white shadow-sm">
              <Wallet className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">SubTrack</span>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-5">
            <a
              href="#features"
              className="hidden text-sm font-medium text-slate-300 transition hover:text-white sm:inline"
            >
              Features
            </a>
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-200 transition hover:text-white"
                >
                  Log in
                </Link>
                <button
                  type="button"
                  onClick={handleLaunchDemo}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
                >
                  {demoLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Live Demo
                </button>
              </>
            )}
          </nav>
        </header>

        <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-8 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pb-24 lg:pt-14">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Built for Indian Students · INR (₹) &amp; UPI AutoPay Ready
            </div>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
              Stop leaking ₹3,000+ a year on forgotten subscriptions.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Track every recurring OTT, AI, cloud, and hostel Wi-Fi bill in one place. Split
              shared plans with roommates, forecast upcoming renewals, and cut unused plans before
              your next debit.
            </p>

            {demoError && (
              <p className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {demoError}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleLaunchDemo}
                disabled={demoLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {demoLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Launch Instant Demo
              </button>
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-800"
              >
                {isAuthenticated ? 'Go to My Workspace' : 'Create Free Account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-6 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                No credit card required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Private per-user MongoDB storage
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {stats.trackedPlans} active plans tracked
              </span>
            </div>
          </div>

          {/* Right Live Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-700/80 bg-slate-900/90 p-5 shadow-2xl backdrop-blur">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Live Student Snapshot
                  </span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-2xl font-bold text-white sm:text-3xl">
                      ₹1,710
                    </span>
                    <span className="text-xs text-slate-400">/ month (your share)</span>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-xs font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
                  68% of ₹2,500 Cap
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">
                        Hostel Wi-Fi (ACT Fibernet)
                      </span>
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        Split ÷3
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Total bill ₹999/mo · You save ₹666/mo with roommates
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold text-emerald-400">₹333</span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">Spotify Student</span>
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        Renews in 2 days
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">UPI AutoPay · Used Daily (₹2/use)</p>
                  </div>
                  <span className="font-mono text-sm font-bold text-white">₹59</span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">Netflix Mobile</span>
                      <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                        Unused · Save ₹1,788/yr
                      </span>
                    </div>
                    <p className="text-xs text-rose-200/80">
                      Flagged by Waste Radar for 1-click Pause or Cancel
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold text-rose-300">₹149</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <PiggyBank className="h-4 w-4" />
                  Roommate splits save ₹1,491/mo
                </span>
                <span className="font-mono">7 plans · ₹3,287/yr waste detected</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Feature Bento Grid */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Why Students Use SubTrack
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Designed around hostel splits, UPI AutoPay, and tight student budgets.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300 hover:shadow-md"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${f.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <Wallet className="h-4 w-4 text-indigo-600" />
            SubTrack — Student Subscription &amp; Recurring Bill Tracker
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/login" className="hover:text-slate-900">
              Log in
            </Link>
            <Link to="/register" className="hover:text-slate-900">
              Register
            </Link>
            <Link to="/terms" className="hover:text-slate-900">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-slate-900">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
