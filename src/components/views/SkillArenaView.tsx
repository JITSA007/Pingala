import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lock,
  Play,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DAILY_PLAN_ITEMS, SKILL_TESTS } from '../../data/pingalData';
import { gradeSkillAssessment, type EntitlementSummary } from '../../lib/careerEngine';
import type {
  CareerRole,
  DailyPlanItem,
  SkillNode,
  SkillTestDefinition,
} from '../../types/pingal';

interface SkillArenaViewProps {
  skills: SkillNode[];
  completedDayIds: string[];
  customDailyPlan?: DailyPlanItem[];
  primaryRole: CareerRole | undefined;
  entitlements: EntitlementSummary;
  isPro: boolean;
  initialTestSkillId: string | null;
  onClearInitialTest: () => void;
  onCompleteSkillTest: (
    skillId: string,
    score: number,
    tier: 'Foundational' | 'Industry Ready' | 'Distinction',
    strongConcepts: string[],
    weakConcepts: string[],
  ) => void;
  onToggleWeeklyTrack: (skillId: string) => void;
  onToggleDayTask: (dayId: string) => void;
  onSaveAdaptivePlan: (items: DailyPlanItem[]) => void;
  onOpenPlanResource: (resourceLabel: string, skillTarget: string) => void;
  onOpenPricing: (context: string) => void;
  onNotify: (msg: string) => void;
}

export function SkillArenaView({
  skills,
  completedDayIds,
  customDailyPlan,
  primaryRole,
  entitlements,
  isPro,
  initialTestSkillId,
  onClearInitialTest,
  onCompleteSkillTest,
  onToggleWeeklyTrack,
  onToggleDayTask,
  onSaveAdaptivePlan,
  onOpenPlanResource,
  onOpenPricing,
  onNotify,
}: SkillArenaViewProps) {
  const [activeTest, setActiveTest] = useState<SkillTestDefinition | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitWarning, setSubmitWarning] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<{
    skillName: string;
    score: number;
    tier: 'Foundational' | 'Industry Ready' | 'Distinction';
    correctCount: number;
    totalCount: number;
    strongConcepts: string[];
    weakConcepts: string[];
  } | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [showExpertHelp, setShowExpertHelp] = useState(false);
  const [clarityTopic, setClarityTopic] = useState('');
  const [claritySubmitted, setClaritySubmitted] = useState(false);

  const planItems =
    customDailyPlan && customDailyPlan.length > 0 ? customDailyPlan : DAILY_PLAN_ITEMS;

  const startTest = useCallback((testDef: SkillTestDefinition) => {
    setActiveTest(testDef);
    setAnswers({});
    setSubmitWarning(null);
    setSecondsLeft(testDef.durationMinutes * 60);
    setLastResult(null);
  }, []);

  const finalizeSubmit = useCallback(
    (testDef: SkillTestDefinition, pickedAnswers: Record<string, number>) => {
      const graded = gradeSkillAssessment(testDef.questions, pickedAnswers);
      onCompleteSkillTest(
        testDef.skillId,
        graded.score,
        graded.tier,
        graded.strongConcepts,
        graded.weakConcepts,
      );
      setLastResult({
        skillName: testDef.skillName,
        ...graded,
      });
      setActiveTest(null);
      setSubmitWarning(null);
      onNotify(
        `Verified ${testDef.skillName}: ${graded.score}/100 (${graded.tier})${
          graded.weakConcepts.length > 0 ? ' — weak concepts queued in 30-Day Plan.' : ''
        }`,
      );
    },
    [onCompleteSkillTest, onNotify],
  );

  // Launch exact matching test when navigated from 3D Skill Constellation or Resume Diagnostic
  useEffect(() => {
    if (!initialTestSkillId) return;
    const match = SKILL_TESTS.find((t) => t.skillId === initialTestSkillId) ?? SKILL_TESTS[0];
    startTest(match);
    onClearInitialTest();
  }, [initialTestSkillId, onClearInitialTest, startTest]);

  // Countdown timer with automatic submission at 00:00
  const isTestActive = Boolean(activeTest);
  useEffect(() => {
    if (!isTestActive) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [isTestActive]);

  useEffect(() => {
    if (activeTest && secondsLeft === 0) {
      finalizeSubmit(activeTest, answers);
    }
  }, [activeTest, secondsLeft, answers, finalizeSubmit]);

  const handleManualSubmit = () => {
    if (!activeTest) return;
    const answeredCount = Object.keys(answers).length;
    if (answeredCount === 0) {
      setSubmitWarning('Please select an answer for at least one question before submitting.');
      return;
    }
    finalizeSubmit(activeTest, answers);
  };

  const regenerateAdaptivePlan = async () => {
    if (!isPro) {
      onOpenPricing('Adaptive AI Day-by-Day Improvement Roadmaps');
      return;
    }
    setIsGeneratingPlan(true);
    setPlanError(null);
    try {
      const weak = skills.filter((s) => s.score < 75).map((s) => s.name);
      const missing = skills.filter((s) => s.status === 'missing').map((s) => s.name);
      const res = await fetch('/api/plan/adaptive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          primaryRoleTitle: primaryRole?.title ?? 'Software Development Engineer',
          weakSkills: weak,
          missingSkills: missing,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not generate adaptive roadmap.');
      if (Array.isArray(data.items) && data.items.length > 0) {
        onSaveAdaptivePlan(data.items);
        onNotify('Adaptive AI Day 1–30+ plan refreshed for your exact skill gaps.');
      }
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Unable to refresh adaptive plan.');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const weeklyChartData = useMemo(() => {
    const tracked = skills.filter((s) => s.isTrackedWeekly);
    const activeList = tracked.length > 0 ? tracked : skills.slice(0, 1);
    return [0, 1, 2, 3].map((wIdx) => {
      const row: Record<string, string | number> = { week: `Week ${wIdx + 1}` };
      activeList.forEach((sk) => {
        const val =
          sk.weeklyScores[wIdx] ?? sk.weeklyScores[sk.weeklyScores.length - 1] ?? sk.score;
        row[sk.name] = val;
      });
      return row;
    });
  }, [skills]);

  const trackedSkills = skills.filter((s) => s.isTrackedWeekly);
  const lineColors = ['#6366F1', '#22D3EE', '#10B981', '#F59E0B', '#A855F7', '#F43F5E'];

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-300">
            Step 4 · Skill Verification Arena & Adaptive 30-Day Improvement Plan
          </p>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-50">
            Prove Resume Claims with Industry-Grade Assessments
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Every skill in your Competency Matrix has a timed verification test. Missed concepts
            automatically queue into your Day 1–30 plan and update your Placement Readiness Index.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowExpertHelp(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cyan-400/35 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-medium text-cyan-200 transition-colors whitespace-nowrap self-start"
        >
          <HelpCircle className="w-4 h-4" />
          Feeling Confused? Connect with Experts
        </button>
      </section>

      {/* Active Timed Proctored Test Runner */}
      {activeTest && (
        <section className="rounded-xl border border-indigo-400/50 bg-[#0D111A] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div>
              <p className="text-xs text-cyan-300 font-medium">{activeTest.formatLabel}</p>
              <h2 className="text-xl font-bold text-slate-50 mt-0.5">
                {activeTest.skillName} Verification Assessment
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#07090E] border border-white/10 px-3 py-1.5 font-mono-num text-sm text-amber-300">
                <Clock className="w-4 h-4" />
                {formatTimer(secondsLeft)}
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTest(null);
                  setSubmitWarning(null);
                }}
                className="px-3 py-1.5 rounded-lg border border-white/10 text-xs text-slate-400 hover:text-white"
              >
                Exit Test
              </button>
            </div>
          </div>

          <div className="space-y-6">
            {activeTest.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-lg bg-[#07090E] border border-white/[0.07] p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    Question {idx + 1} of {activeTest.questions.length} · {q.concept}
                  </span>
                  <span className="text-indigo-300">{q.type.toUpperCase()}</span>
                </div>
                <p className="text-sm font-medium text-slate-100 leading-relaxed">{q.prompt}</p>
                {q.codeTemplate && (
                  <pre className="rounded-md bg-[#0D111A] border border-white/[0.07] p-3.5 text-xs font-mono text-cyan-200 overflow-x-auto">
                    {q.codeTemplate}
                  </pre>
                )}
                <div className="space-y-2 pt-1">
                  {q.options.map((opt, optIdx) => {
                    const picked = answers[q.id] === optIdx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                          setSubmitWarning(null);
                        }}
                        className={`w-full text-left px-4 py-2.5 rounded-lg border text-xs transition-colors ${
                          picked
                            ? 'border-indigo-400 bg-indigo-500/20 text-white'
                            : 'border-white/[0.08] bg-[#0D111A] text-slate-300 hover:border-white/20'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {submitWarning && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-300" />
              <span>{submitWarning}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
            <p className="text-xs text-slate-400 font-mono-num">
              Answered {Object.keys(answers).length} / {activeTest.questions.length} questions
            </p>
            <button
              type="button"
              onClick={handleManualSubmit}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-semibold text-slate-950 transition-colors"
            >
              Submit & Generate Verified Scorecard
            </button>
          </div>
        </section>
      )}

      {/* Shareable Verified Skill Scorecard */}
      {lastResult && (
        <section className="rounded-xl border border-emerald-500/40 bg-emerald-500/[0.06] p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Award className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-emerald-300 font-medium">
                  Verified Pingal Skill Credential · {lastResult.tier}
                </p>
                <h2 className="text-xl font-bold text-slate-50 mt-0.5">
                  {lastResult.skillName} —{' '}
                  <span className="font-mono-num text-emerald-300">{lastResult.score}/100</span>
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  {lastResult.correctCount} of {lastResult.totalCount} industry scenarios solved
                  accurately. Your Placement Readiness Index, Job Matches, and Skill Matrix are
                  updated.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(
                  `Pingal Verified Skill: ${lastResult.skillName} — ${lastResult.score}/100 (${lastResult.tier})`,
                );
                onNotify('Shareable verified skill badge text copied to clipboard.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-400/40 text-xs font-medium text-emerald-200 hover:bg-emerald-500/15 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              Copy Shareable Badge
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs border-t border-emerald-500/20 pt-4">
            <div>
              <p className="font-medium text-emerald-300">Strong Concepts Demonstrated</p>
              <p className="text-slate-200 mt-1">
                {lastResult.strongConcepts.join(' · ') || 'Continue practicing fundamentals'}
              </p>
            </div>
            <div>
              <p className="font-medium text-amber-300">Weak Concepts Queued in 30-Day Plan</p>
              <p className="text-slate-200 mt-1">
                {lastResult.weakConcepts.join(' · ') || 'Zero weak concepts detected'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Assessment Catalog Grid (All 6 Core Skills Covered) */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {SKILL_TESTS.map((testDef) => {
          const sk = skills.find((s) => s.id === testDef.skillId);
          return (
            <article
              key={testDef.id}
              className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={testDef.domain === 'tech' ? 'text-indigo-300' : 'text-emerald-300'}
                  >
                    {testDef.domain === 'tech' ? 'Tech Verification' : 'Non-Tech Case Test'}
                    <span className="mx-1.5 text-slate-600">·</span>
                    <span className="text-slate-400">{testDef.durationMinutes} mins</span>
                  </span>
                  <span className="font-mono-num text-slate-200">
                    Current: {sk?.score ?? 0}/100
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-100">{testDef.skillName}</h3>
                <p className="text-xs text-slate-400">{testDef.formatLabel}</p>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
                <span className="text-xs text-slate-400">
                  {testDef.questions.length} graded scenarios
                </span>
                <button
                  type="button"
                  onClick={() => startTest(testDef)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  Start Test
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Weekly Skill Checkpoints Curve & Tracker */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                Weekly Skill Checkpoint Growth Curve
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Week-over-week score trajectory across active weekly tracked skills.
              </p>
            </div>
            <span className="text-xs font-mono-num text-cyan-300">
              {trackedSkills.length} /{' '}
              {entitlements.maxActiveWeeklySkills === 'unlimited' ? '∞' : '1'} Tracked
            </span>
          </div>

          {skills.some((s) => s.weeklyScores.length > 0) ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="week" stroke="#94A3B8" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D111A',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  {(trackedSkills.length > 0 ? trackedSkills : skills.slice(0, 1)).map((sk, idx) => (
                    <Line
                      key={sk.id}
                      type="monotone"
                      dataKey={sk.name}
                      stroke={lineColors[idx % lineColors.length]}
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 rounded-lg border border-white/[0.07] bg-[#07090E] flex flex-col items-center justify-center p-6 text-center space-y-2">
              <p className="text-sm font-medium text-slate-200">No verification checkpoints yet</p>
              <p className="text-xs text-slate-400 max-w-sm">
                Start any timed skill verification test above to log Week 1 and begin plotting your
                verified progress curve.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Active Weekly Checkpoint Slots</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {isPro
                ? 'Pro Plan active: track unlimited simultaneous skills every week.'
                : 'Free Starter tracks 1 active skill per week. Upgrade to Pro for unlimited simultaneous tracking.'}
            </p>
          </div>
          <div className="divide-y divide-white/[0.07]">
            {skills.map((sk) => {
              const wouldExceedFree = !isPro && !sk.isTrackedWeekly && trackedSkills.length >= 1;
              return (
                <div key={sk.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-200">{sk.name}</p>
                    <p className="text-xs font-mono-num text-slate-400">
                      Latest: {sk.score}/100 · {sk.weeklyScores.length} checkpoints
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (wouldExceedFree) {
                        onOpenPricing('Unlimited Simultaneous Weekly Skill Tracking');
                      } else {
                        onToggleWeeklyTrack(sk.id);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      sk.isTrackedWeekly
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : wouldExceedFree
                          ? 'border border-white/10 text-slate-400 hover:border-indigo-400/50'
                          : 'border border-white/15 text-slate-200 hover:bg-white/[0.05]'
                    }`}
                  >
                    {sk.isTrackedWeekly ? 'Tracking' : wouldExceedFree ? 'Pro Unlock' : 'Track Weekly'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Day-by-Day Improvement Roadmap (Day 1 to Day 30+) */}
      <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              AI Day-by-Day Improvement Roadmap (Day 1 – Day 30+)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Bite-sized daily drills synced with your Resume Gaps & Verification Tests. Click any
              resource link to open it directly.
            </p>
          </div>
          <button
            type="button"
            onClick={regenerateAdaptivePlan}
            disabled={isGeneratingPlan}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-indigo-400/40 bg-indigo-500/10 hover:bg-indigo-500/20 text-xs font-medium text-indigo-200 transition-colors whitespace-nowrap self-start"
          >
            {!isPro && <Lock className="w-3.5 h-3.5" />}
            <Sparkles className="w-3.5 h-3.5" />
            {isGeneratingPlan ? 'Regenerating Plan...' : 'Regenerate Adaptive AI Plan'}
          </button>
        </div>

        {planError && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
            {planError}
          </p>
        )}

        <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
          {planItems.map((item) => {
            const done = completedDayIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => onToggleDayTask(item.id)}
                    aria-label={`Mark Day ${item.day} ${item.title} as ${done ? 'incomplete' : 'complete'}`}
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      done
                        ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                        : 'border-white/25 hover:border-indigo-400'
                    }`}
                  >
                    {done && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </button>
                  <div className="space-y-1">
                    <p className="text-xs text-slate-400">
                      <span className="font-mono-num text-cyan-300 font-medium">
                        Day {item.day}
                      </span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span>{item.phase}</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span>{item.skillTarget}</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span className="font-mono-num">{item.durationMinutes} min</span>
                    </p>
                    <h3
                      className={`text-sm font-semibold ${
                        done ? 'line-through text-slate-500' : 'text-slate-100'
                      }`}
                    >
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-400 max-w-2xl">{item.drillPrompt}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPlanResource(item.resourceLabel, item.skillTarget)}
                  className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0 sm:mt-1 self-start"
                >
                  {item.resourceLabel}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Persistent Floating "Feeling Confused? Connect with Experts" Trigger */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setShowExpertHelp(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0D111A] hover:bg-[#141B2B] border border-cyan-400/45 shadow-lg shadow-black/50 px-4 py-3 text-xs font-semibold text-cyan-200 transition-colors"
        >
          <HelpCircle className="w-4 h-4 text-cyan-300" />
          Feeling Confused? Connect with Experts
        </button>
      </div>

      {/* Expert Clarity Call Drawer / Modal */}
      {showExpertHelp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Connect with Industry Experts"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="max-w-lg w-full rounded-xl border border-white/15 bg-[#0D111A] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-cyan-300 font-medium">1-on-1 Expert Clarity Desk</p>
                <h2 className="text-lg font-bold text-slate-50 mt-0.5">
                  Stuck on a concept, case framework, or career pivot?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowExpertHelp(false);
                  setClaritySubmitted(false);
                }}
                aria-label="Close expert help dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!isPro ? (
              <div className="space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Priority 1-on-1 expert doubt calls are exclusive to the{' '}
                  <span className="text-indigo-300 font-semibold">Pingal Pro Plan</span> (₹499/month
                  or ₹1,499/semester), alongside a dedicated personal industry mentor and 2 free mock
                  interviews every month.
                </p>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowExpertHelp(false)}
                    className="px-4 py-2 rounded-lg border border-white/15 text-xs text-slate-300"
                  >
                    Maybe Later
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExpertHelp(false);
                      onOpenPricing('Unlimited Priority Expert Doubt Sessions');
                    }}
                    className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white"
                  >
                    Upgrade to Pro (₹499/mo)
                  </button>
                </div>
              </div>
            ) : claritySubmitted ? (
              <div className="space-y-4">
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-4 text-xs text-emerald-200">
                  Priority clarity call queued! Your assigned domain specialist will join your
                  15-minute Pingal Room today at 8:00 PM IST.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowExpertHelp(false);
                    setClaritySubmitted(false);
                    setClarityTopic('');
                  }}
                  className="w-full py-2 rounded-lg bg-indigo-500 text-xs font-semibold text-white"
                >
                  Back to Skill Arena
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <label htmlFor="clarity-topic-input" className="block text-xs text-slate-300">
                  What topic or skill gap do you want clarity on?
                </label>
                <textarea
                  id="clarity-topic-input"
                  rows={3}
                  value={clarityTopic}
                  onChange={(e) => setClarityTopic(e.target.value)}
                  placeholder="Example: Choosing between System Design caching trade-offs vs preparing for Swiggy APM root-cause cases..."
                  className="w-full rounded-lg border border-white/15 bg-[#07090E] p-3 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                />
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowExpertHelp(false)}
                    className="px-4 py-2 rounded-lg border border-white/15 text-xs text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={clarityTopic.trim().length < 5}
                    onClick={() => {
                      setClaritySubmitted(true);
                      onNotify('1-on-1 Expert Clarity Call scheduled.');
                    }}
                    className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-xs font-semibold text-slate-950"
                  >
                    Request Priority Expert Call
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
