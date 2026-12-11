import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileCheck2,
  Lock,
  Sparkles,
  Star,
  Video,
} from 'lucide-react';
import { ASSET_IMAGES, MENTORS } from '../../data/pingalData';
import type { EntitlementSummary } from '../../lib/careerEngine';
import type {
  CareerRole,
  MentorProfile,
  MockInterviewBooking,
  MockInterviewEvaluation,
  ResumeAuditResult,
  SkillNode,
} from '../../types/pingal';
import { TiltCard } from '../ui/TiltCard';

interface MockInterviewsViewProps {
  skills: SkillNode[];
  audit: ResumeAuditResult | null;
  primaryRole: CareerRole | undefined;
  bookings: MockInterviewBooking[];
  entitlements: EntitlementSummary;
  isPro: boolean;
  mockCredits: number;
  focusedMentorId?: string | null;
  appliedAnnotationBookingIds: string[];
  onBookInterview: (mentor: MentorProfile, slot: string, isFreeFirst: boolean) => void;
  onCompleteInterview: (bookingId: string, evaluation: MockInterviewEvaluation) => void;
  onApplyAnnotationsToResume: (booking: MockInterviewBooking) => void;
  onGoToSkillArena: () => void;
  onGoToResumeAudit: () => void;
  onOpenPaywall: (mentor: MentorProfile) => void;
  onOpenPricing: (context: string) => void;
  onNotify: (msg: string) => void;
}

export function MockInterviewsView({
  skills,
  audit,
  primaryRole,
  bookings,
  entitlements,
  isPro,
  mockCredits,
  focusedMentorId,
  appliedAnnotationBookingIds,
  onBookInterview,
  onCompleteInterview,
  onApplyAnnotationsToResume,
  onGoToSkillArena,
  onGoToResumeAudit,
  onOpenPaywall,
  onOpenPricing,
  onNotify,
}: MockInterviewsViewProps) {
  const [domainFilter, setDomainFilter] = useState<'all' | 'tech' | 'non-tech'>('all');
  const [selectedSlots, setSelectedSlots] = useState<Record<string, string>>({});
  const [evaluatingBookingId, setEvaluatingBookingId] = useState<string | null>(null);
  const [defenseNotes, setDefenseNotes] = useState<Record<string, string>>({});
  const [evalError, setEvalError] = useState<string | null>(null);

  const verifiedCount = skills.filter((s) => s.status === 'verified').length;
  const baselineReady = verifiedCount >= 1;

  const filteredMentors = useMemo(() => {
    const base =
      domainFilter === 'all' ? [...MENTORS] : MENTORS.filter((m) => m.domain === domainFilter);
    return base.sort((a, b) => {
      if (focusedMentorId) {
        if (a.id === focusedMentorId) return -1;
        if (b.id === focusedMentorId) return 1;
      }
      const aMatch = primaryRole && a.domain === primaryRole.domain ? 1 : 0;
      const bMatch = primaryRole && b.domain === primaryRole.domain ? 1 : 0;
      return bMatch - aMatch;
    });
  }, [domainFilter, focusedMentorId, primaryRole]);

  const handleBookClick = (mentor: MentorProfile) => {
    const slot = selectedSlots[mentor.id] || mentor.availableSlots[0];
    if (entitlements.canBookMockInterview) {
      onBookInterview(mentor, slot, entitlements.nextMockIsFree);
      onNotify(
        entitlements.nextMockIsFree
          ? `1st FREE Mock Interview booked with ${mentor.name} (${slot}).`
          : `Mock Interview booked with ${mentor.name} using credit (${slot}).`,
      );
    } else {
      onOpenPaywall(mentor);
    }
  };

  const runLiveEvaluation = async (booking: MockInterviewBooking) => {
    const note = (defenseNotes[booking.id] ?? '').trim();
    if (note.length < 15) {
      setEvalError(
        'Please enter a brief summary (at least 15 characters) of how you defended your project or case during the session.',
      );
      return;
    }
    setEvaluatingBookingId(booking.id);
    setEvalError(null);
    try {
      const res = await fetch('/api/interview/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interviewerName: booking.interviewerName,
          roleTitle: primaryRole?.title ?? 'Software Development Engineer',
          domain: booking.domain,
          resumeSummary:
            audit?.summary ??
            'Candidate has not uploaded a resume diagnostic yet; evaluate directly from their live project defense summary.',
          projectDefenseNote: note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Evaluation service returned an error.');
      onCompleteInterview(booking.id, data as MockInterviewEvaluation);
      onNotify(`Dual Post-Interview Scorecard ready — Overall ${data.overallScore}/100.`);
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Unable to generate interview evaluation.');
    } finally {
      setEvaluatingBookingId(null);
    }
  };

  const completedBookings = bookings.filter((b) => b.status === 'completed');
  const scheduledBookings = bookings.filter((b) => b.status === 'scheduled');

  return (
    <div className="space-y-8">
      {/* Header & Smart Freemium Gate Banner with HD Editorial Photo */}
      <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-cyan-300">
                Step 6 · Live Expert Mock Interviews & Dual Post-Interview Scorecard
              </p>
              <h1 className="text-2xl lg:text-3xl font-bold text-slate-50">
                Rehearse with Vetted Hiring Managers Before Campus Day-0
              </h1>
              <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
                Every session delivers two scorecards: structured Interview Performance Feedback
                (communication, domain depth, STAR clarity) plus an Expert Resume Review annotated
                from how you defended your projects.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-lg border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs flex items-center gap-2">
                <span className="text-slate-400">Baseline Skill Gate:</span>
                {baselineReady ? (
                  <span className="text-emerald-300 font-semibold">
                    Unlocked ({verifiedCount} verified)
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onGoToSkillArena}
                    className="text-amber-300 hover:text-amber-200 font-semibold underline underline-offset-2"
                  >
                    Verify 1 Skill in Arena →
                  </button>
                )}
              </div>
              <div className="rounded-lg border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs">
                <span className="text-slate-400">Session Access: </span>
                <span className="font-mono-num font-semibold text-cyan-300">
                  {entitlements.nextMockIsFree
                    ? '1st Session 100% FREE'
                    : mockCredits > 0
                      ? `${mockCredits} Credit${mockCredits > 1 ? 's' : ''} Available`
                      : `Paywall Active (₹${entitlements.nextMockPriceInr}/session)`}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-white/10 bg-[#111622] aspect-[16/9]">
              <img
                src={ASSET_IMAGES.featureInterview}
                alt="One-on-one mock interview session in a sunlit Bengaluru office"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Clear Paywall Notice once 1st free mock is consumed and 0 credits remain */}
        {!entitlements.canBookMockInterview && (
          <div className="rounded-lg border border-amber-400/35 bg-amber-500/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-100">
                  {scheduledBookings.some((b) => b.isFreeFirst)
                    ? 'Your 1st FREE Mock Interview is Reserved — Unlock Additional Sessions'
                    : 'Your 1st FREE Mock Interview is Complete — Unlock Subsequent Sessions'}
                </p>
                <p className="text-xs text-amber-200/80 mt-0.5">
                  Purchase a single mock pass (₹299–₹499) via UPI or upgrade to Pingal Pro (₹499/mo)
                  for 2 free mock interviews every month + 40% off extra sessions.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenPricing('Live Mock Interview Bundle (2 Free/mo + 40% Off)')}
              className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white whitespace-nowrap self-start sm:self-center"
            >
              Upgrade to Pro · ₹499/mo
            </button>
          </div>
        )}
      </section>

      {/* Active Scheduled Sessions -> Complete & Generate Dual Evaluation */}
      {scheduledBookings.length > 0 && (
        <section className="rounded-xl border border-indigo-400/45 bg-indigo-500/[0.06] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <Video className="w-4 h-4 text-cyan-300" />
              Upcoming Booked Mock Session
            </h2>
          </div>

          {scheduledBookings.map((booking) => (
            <div
              key={booking.id}
              className="rounded-lg bg-[#0D111A] border border-white/[0.08] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    {booking.interviewerName} · {booking.interviewerRole}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Slot: <span className="text-cyan-300">{booking.slotLabel}</span>
                    <span className="mx-2 text-slate-600">·</span>
                    <span>{booking.isFreeFirst ? '1st Free Session' : 'Credit Session'}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`defense-note-${booking.id}`}
                  className="block text-xs text-slate-300"
                >
                  Summarize how you defended your key project during this session (used by the
                  interviewer for your Dual Scorecard):
                </label>
                <input
                  id={`defense-note-${booking.id}`}
                  type="text"
                  value={defenseNotes[booking.id] ?? ''}
                  placeholder="Describe the project architecture, metrics, or case trade-offs you walked through in this interview..."
                  onChange={(e) =>
                    setDefenseNotes((prev) => ({ ...prev, [booking.id]: e.target.value }))
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#07090E] px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                />
              </div>

              {evalError && (
                <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
                  {evalError}
                </p>
              )}

              <button
                type="button"
                disabled={evaluatingBookingId === booking.id}
                onClick={() => runLiveEvaluation(booking)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-xs font-semibold text-slate-950 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {evaluatingBookingId === booking.id
                  ? 'Submitting Dual Post-Interview Scorecard...'
                  : 'Complete Live Session & Receive Dual Scorecard'}
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Completed Dual Post-Interview Evaluations */}
      {completedBookings.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-100">
            Dual Post-Interview Evaluation Scorecards
          </h2>
          {completedBookings.map((booking) => {
            const ev = booking.evaluation;
            if (!ev) return null;
            const rubric = [
              { label: 'Communication', val: ev.communication },
              { label: 'Domain Depth', val: ev.domainDepth },
              { label: 'Problem-Solving', val: ev.problemSolving },
              { label: 'Body Language', val: ev.bodyLanguage },
              { label: 'STAR-Method Clarity', val: ev.starClarity },
            ];
            return (
              <article
                key={booking.id}
                className="rounded-xl border border-emerald-500/35 bg-[#0D111A] p-6 space-y-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                  <div>
                    <p className="text-xs text-emerald-300 font-medium">
                      Completed Mock Session · {booking.interviewerName} ({booking.interviewerRole})
                    </p>
                    <h3 className="text-lg font-bold text-slate-50 mt-0.5">
                      Overall Interview Readiness:{' '}
                      <span className="font-mono-num text-emerald-300">{ev.overallScore}/100</span>
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400">{booking.slotLabel}</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Part 1: Interview Performance Feedback */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-cyan-300" />
                      1. Interview Performance Feedback
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed">{ev.performanceSummary}</p>
                    <div className="space-y-2.5">
                      {rubric.map((r) => (
                        <div key={r.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-400">{r.label}</span>
                            <span className="font-mono-num text-slate-200">{r.val}/100</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400"
                              style={{ width: `${r.val}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Part 2: Expert Resume Review */}
                  <div className="space-y-4 border-t lg:border-t-0 lg:border-l border-white/[0.08] pt-4 lg:pt-0 lg:pl-6">
                    <h4 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-indigo-400" />
                      2. Expert Resume Review (Project Defense Annotations)
                    </h4>
                    <div className="divide-y divide-white/[0.07]">
                      {ev.resumeAnnotations.map((ann, i) => (
                        <div key={i} className="py-3 first:pt-0 last:pb-0 space-y-1.5 text-xs">
                          <p className="font-semibold text-cyan-300">{ann.section}</p>
                          <p className="text-slate-400">{ann.finding}</p>
                          <p className="text-slate-200 bg-[#07090E] border border-white/[0.07] rounded-md p-2.5">
                            <span className="text-emerald-300 font-medium mr-1">Edit:</span>
                            {ann.recommendedEdit}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2">
                      {appliedAnnotationBookingIds.includes(booking.id) ? (
                        <button
                          type="button"
                          onClick={onGoToResumeAudit}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Applied to Resume Diagnostic · View Updated Report
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onApplyAnnotationsToResume(booking)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Apply Annotations to Resume Diagnostic (+ATS Lift)
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Vetted Industry Interviewers Directory */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              Book a Vetted Industry Interviewer
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select a live slot below. Calendar reminders are scheduled automatically.
            </p>
          </div>
          <div className="inline-flex items-center p-1 rounded-lg bg-[#0D111A] border border-white/[0.08] self-start">
            {(['all', 'tech', 'non-tech'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setDomainFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  domainFilter === tab
                    ? 'bg-indigo-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab === 'all' ? 'All Domains' : tab === 'tech' ? 'Tech' : 'Non-Tech'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredMentors.map((mentor) => {
            const chosenSlot = selectedSlots[mentor.id] || mentor.availableSlots[0];
            const discountedPrice = isPro
              ? Math.round(mentor.singleSessionInr * 0.6)
              : mentor.singleSessionInr;
            const isFocused = focusedMentorId === mentor.id;
            const matchesTrack = primaryRole && mentor.domain === primaryRole.domain;
            return (
              <TiltCard
                key={mentor.id}
                className={`p-5 flex flex-col justify-between space-y-4 ${
                  isFocused
                    ? 'border-cyan-400/70 bg-cyan-500/[0.05]'
                    : matchesTrack
                      ? 'border-indigo-400/35'
                      : ''
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <img
                      src={mentor.avatar}
                      alt={mentor.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-slate-100 truncate">
                          {mentor.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 text-xs font-mono-num text-amber-300 shrink-0">
                          <Star className="w-3.5 h-3.5 fill-amber-300" />
                          {mentor.rating.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-xs text-cyan-300 mt-0.5">
                        {mentor.role} · {mentor.company}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {mentor.college} · {mentor.sessionsCompleted} mocks evaluated
                        {isFocused ? (
                          <span className="ml-2 text-cyan-300 font-medium">· Selected Mentor</span>
                        ) : matchesTrack ? (
                          <span className="ml-2 text-indigo-300 font-medium">
                            · Matches Your Track
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">{mentor.bio}</p>

                  <div className="space-y-2">
                    <p className="text-xs text-slate-300 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                      Select Available Slot
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {mentor.availableSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() =>
                            setSelectedSlots((prev) => ({ ...prev, [mentor.id]: slot }))
                          }
                          className={`px-2.5 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap ${
                            chosenSlot === slot
                              ? 'bg-indigo-500/25 border border-indigo-400 text-indigo-100'
                              : 'bg-[#07090E] border border-white/[0.08] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/[0.08] pt-4 flex items-center justify-between gap-3">
                  <div className="text-xs">
                    {entitlements.nextMockIsFree ? (
                      <span className="font-semibold text-emerald-300">
                        ₹0 · Your 1st Mock is FREE
                      </span>
                    ) : mockCredits > 0 ? (
                      <span className="font-semibold text-cyan-300">
                        Use 1 Credit ({mockCredits} left)
                      </span>
                    ) : (
                      <span className="font-mono-num text-slate-200">
                        ₹{discountedPrice}{' '}
                        {isPro && (
                          <span className="text-slate-500 line-through ml-1">
                            ₹{mentor.singleSessionInr}
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleBookClick(mentor)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      entitlements.canBookMockInterview
                        ? 'bg-indigo-500 hover:bg-indigo-400 text-white'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    {!entitlements.canBookMockInterview && <Lock className="w-3.5 h-3.5" />}
                    {entitlements.nextMockIsFree
                      ? 'Book 1st Free Mock'
                      : mockCredits > 0
                        ? 'Book with Credit'
                        : `Unlock Pass · ₹${discountedPrice}`}
                  </button>
                </div>
              </TiltCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
