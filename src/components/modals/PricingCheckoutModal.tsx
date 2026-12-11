import { useEffect, useState } from 'react';
import { Check, ShieldCheck, Smartphone, X } from 'lucide-react';
import type { BillingCycle, SubscriptionPlan } from '../../types/pingal';

export type CheckoutIntent =
  | { kind: 'pro'; context: string }
  | { kind: 'single-mock'; mentorName: string; priceInr: number }
  | { kind: 'course'; courseId: string; courseTitle: string; priceInr: number };

interface PricingCheckoutModalProps {
  intent: CheckoutIntent | null;
  currentPlan: SubscriptionPlan;
  onClose: () => void;
  onCompleteProUpgrade: (cycle: BillingCycle) => void;
  onCompleteSingleMockPurchase: () => void;
  onCompleteCoursePurchase: (courseId: string) => void;
}

const COMPARISON_ROWS: [string, string, string, string][] = [
  ['AI Resume Upload & Audit', '2 scans + basic ATS', 'Unlimited scans + AI rewrites', '—'],
  ['Role Matching & Override', 'Full access (Tech & Non-Tech)', 'Full + multi-role comparison', '—'],
  ['Dashboard, Vault & Jobs', 'Full access', 'Priority alerts + Pro templates', '—'],
  ['Skill Verification & Daily Plan', 'Core tests + basic plan', 'Adaptive AI plans + analytics', '—'],
  ['Weekly Skill Improvement Tests', '1 active skill/week', 'Unlimited simultaneous skills', '—'],
  ['"Feeling Confused?" Expert Help', 'Locked', 'Unlimited priority calls', '—'],
  ['Dedicated 1-on-1 Mentor', 'Locked', 'Included (Personal mentor)', '—'],
  ['Expert Mock Interviews', '1st Mock FREE', '2 free/mo + 40% off extras', '₹299 – ₹499 / session'],
  ['Roadmap Courses', 'Free preview lessons', '25% member discount', '₹799 – ₹2,499 / course'],
  ['Global Language Studio', 'Basic beginner modules', 'Full CEFR/JLPT + speaking', '—'],
];

export function PricingCheckoutModal({
  intent,
  currentPlan,
  onClose,
  onCompleteProUpgrade,
  onCompleteSingleMockPurchase,
  onCompleteCoursePurchase,
}: PricingCheckoutModalProps) {
  const [proCycle, setProCycle] = useState<'monthly' | 'semester'>('semester');
  const [upiId, setUpiId] = useState('aarav@okhdfcbank');
  const [upiError, setUpiError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    setUpiError(null);
    setProcessing(false);
  }, [intent]);

  useEffect(() => {
    if (!intent) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [intent, onClose]);

  if (!intent) return null;

  const amountInr =
    intent.kind === 'pro'
      ? proCycle === 'semester'
        ? 1499
        : 499
      : intent.priceInr;

  const handlePayNow = () => {
    if (!upiId.trim().includes('@') || upiId.trim().length < 5) {
      setUpiError('Please enter a valid UPI ID (e.g. name@okicici or student@ybl).');
      return;
    }
    setUpiError(null);
    setProcessing(true);
    window.setTimeout(() => {
      setProcessing(false);
      if (intent.kind === 'pro') {
        onCompleteProUpgrade(proCycle);
      } else if (intent.kind === 'single-mock') {
        onCompleteSingleMockPurchase();
      } else {
        onCompleteCoursePurchase(intent.courseId);
      }
      onClose();
    }, 350);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pingal Student Pricing and UPI Checkout"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    >
      <div className="max-w-4xl w-full max-h-[92vh] overflow-y-auto rounded-xl border border-white/15 bg-[#0D111A] p-6 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <p className="text-xs font-medium text-cyan-300">
              Student-Friendly INR Pricing · Razorpay & UPI Instant Activation
            </p>
            <h2 className="text-xl font-bold text-slate-50 mt-0.5">
              {intent.kind === 'pro'
                ? `Unlock Pingal Pro — ${intent.context}`
                : intent.kind === 'single-mock'
                  ? `Single Mock Interview Pass — ${intent.mentorName}`
                  : `Enroll in ${intent.courseTitle}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pricing checkout"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Billing Cycle Selector when upgrading to Pro */}
        {intent.kind === 'pro' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setProCycle('monthly')}
              className={`text-left rounded-xl border p-4 transition-colors ${
                proCycle === 'monthly'
                  ? 'border-indigo-400 bg-indigo-500/15'
                  : 'border-white/[0.08] bg-[#07090E]'
              }`}
            >
              <p className="text-xs text-slate-400">Pro Monthly · Flexible</p>
              <p className="text-2xl font-bold font-mono-num text-slate-50 mt-1">
                ₹499 <span className="text-xs font-normal text-slate-400">/ month</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">
                2 free mock interviews/month + personal mentor + unlimited scans.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setProCycle('semester')}
              className={`text-left rounded-xl border p-4 transition-colors ${
                proCycle === 'semester'
                  ? 'border-emerald-400 bg-emerald-500/10'
                  : 'border-white/[0.08] bg-[#07090E]'
              }`}
            >
              <p className="text-xs text-emerald-300 font-medium">
                Pro Semester Pass · Save 50% (6 Months)
              </p>
              <p className="text-2xl font-bold font-mono-num text-slate-50 mt-1">
                ₹1,499 <span className="text-xs font-normal text-slate-400">/ semester</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Covers entire campus placement season + 25% off all roadmap courses.
              </p>
            </button>
          </div>
        )}

        {/* Single Mock vs Pro Upsell Strip */}
        {intent.kind === 'single-mock' && currentPlan === 'free' && (
          <div className="rounded-lg border border-indigo-400/35 bg-indigo-500/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-200">
              Tip: Pingal Pro (₹499/mo) includes <strong>2 free mock interviews every month</strong>{' '}
              plus 40% off extra sessions and a dedicated mentor.
            </span>
            <button
              type="button"
              onClick={() => {
                onCompleteProUpgrade('monthly');
                onClose();
              }}
              className="px-3.5 py-1.5 rounded-md bg-indigo-500 hover:bg-indigo-400 font-semibold text-white whitespace-nowrap"
            >
              Switch to Pro Instead (₹499/mo)
            </button>
          </div>
        )}

        {/* Transparent Comparison Matrix */}
        {intent.kind === 'pro' && (
          <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[#07090E]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-slate-400">
                  <th className="py-2.5 px-3 font-medium">Feature / Module</th>
                  <th className="py-2.5 px-3 font-medium">Free Starter</th>
                  <th className="py-2.5 px-3 font-medium text-indigo-300">Pro Plan</th>
                  <th className="py-2.5 px-3 font-medium">À La Carte</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-slate-300">
                {COMPARISON_ROWS.map(([feat, free, pro, ala]) => (
                  <tr key={feat}>
                    <td className="py-2 px-3 font-medium text-slate-200">{feat}</td>
                    <td className="py-2 px-3 text-slate-400">{free}</td>
                    <td className="py-2 px-3 text-emerald-300">{pro}</td>
                    <td className="py-2 px-3 font-mono-num text-slate-400">{ala}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Razorpay / UPI Payment Form */}
        <div className="rounded-xl border border-white/10 bg-[#07090E] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Smartphone className="w-4 h-4 text-emerald-400" />
              Instant UPI Checkout (GPay · PhonePe · Paytm · BHIM)
            </div>
            <span className="font-mono-num text-lg font-bold text-emerald-300">
              ₹{amountInr.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label htmlFor="upi-id-input" className="sr-only">
                UPI ID
              </label>
              <input
                id="upi-id-input"
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="yourname@okaxis"
                className="w-full rounded-lg border border-white/15 bg-[#0D111A] px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-400"
              />
              {upiError && <p className="text-xs text-rose-400 mt-1">{upiError}</p>}
            </div>

            <button
              type="button"
              disabled={processing}
              onClick={handlePayNow}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-sm font-semibold text-slate-950 transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              {processing ? 'Verifying UPI...' : `Pay ₹${amountInr.toLocaleString('en-IN')} Now`}
            </button>
          </div>

          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            Demo student checkout — activates entitlements immediately in your workspace without
            charging a real card.
          </p>
        </div>
      </div>
    </div>
  );
}
