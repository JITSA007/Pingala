import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Lock,
  ShieldCheck,
  Sparkles,
  Target,
  Video,
  X,
} from 'lucide-react';
import { STUDY_VAULT_RESOURCES } from '../../data/pingalData';
import type { NextMilestoneRecommendation, ReadinessBreakdown } from '../../lib/careerEngine';
import type {
  CareerRole,
  DomainTrack,
  JobListing,
  MentorProfile,
  MockInterviewBooking,
  ModuleVisibility,
  NavSection,
  SkillNode,
} from '../../types/pingal';
import { KineticCounter, ProgressRing } from '../ui/MotionPrimitives';

interface CommandCenterViewProps {
  displayName: string;
  college: string;
  degree: string;
  track: DomainTrack;
  primaryRole: CareerRole | undefined;
  secondaryRole: CareerRole | undefined;
  readiness: ReadinessBreakdown;
  streakDays: number;
  skills: SkillNode[];
  completedDaysCount: number;
  totalPlanDays: number;
  matchedJobs: JobListing[];
  appliedJobIds: string[];
  nextMilestone: NextMilestoneRecommendation;
  assignedMentor: MentorProfile;
  upcomingMock?: MockInterviewBooking;
  initialVaultResourceId?: string | null;
  onClearInitialVaultResource?: () => void;
  moduleVisibility: ModuleVisibility;
  isPro: boolean;
  onNavigate: (section: NavSection) => void;
  onStartSkillTest: (skillId: string) => void;
  onApplyJob: (jobId: string) => void;
  onOpenPricing: (context: string) => void;
}

export function CommandCenterView({
  displayName,
  college,
  degree,
  track,
  primaryRole,
  secondaryRole,
  readiness,
  streakDays,
  skills,
  completedDaysCount,
  totalPlanDays,
  matchedJobs,
  appliedJobIds,
  nextMilestone,
  assignedMentor,
  upcomingMock,
  initialVaultResourceId,
  onClearInitialVaultResource,
  moduleVisibility,
  isPro,
  onNavigate,
  onStartSkillTest,
  onApplyJob,
  onOpenPricing,
}: CommandCenterViewProps) {
  const [selectedSkillId, setSelectedSkillId] = useState<string>(skills[0]?.id ?? 'sk-ts-react');
  const [vaultFilter, setVaultFilter] = useState<'all' | 'tech' | 'non-tech'>(
    track === 'hybrid' ? 'all' : track,
  );
  const [expandedResourceId, setExpandedResourceId] = useState<string | null>(
    STUDY_VAULT_RESOURCES[0].id,
  );
  const [activeJob, setActiveJob] = useState<JobListing | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setVaultFilter(track === 'hybrid' ? 'all' : track);
  }, [track]);

  useEffect(() => {
    if (!initialVaultResourceId) return;
    const match = STUDY_VAULT_RESOURCES.find((r) => r.id === initialVaultResourceId);
    if (match) {
      setVaultFilter('all');
      setExpandedResourceId(match.id);
    }
    onClearInitialVaultResource?.();
  }, [initialVaultResourceId, onClearInitialVaultResource]);

  const filteredVault = useMemo(() => {
    if (vaultFilter === 'all') return STUDY_VAULT_RESOURCES;
    return STUDY_VAULT_RESOURCES.filter((r) => r.domain === vaultFilter);
  }, [vaultFilter]);

  const currentSkill = skills.find((s) => s.id === selectedSkillId) ?? skills[0];
  const scoredSkills = skills.filter((s) => s.score > 0);
  const avgSkillScore =
    scoredSkills.length > 0
      ? Math.round(scoredSkills.reduce((a, b) => a + b.score, 0) / scoredSkills.length)
      : 0;

  const toggleChecklist = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-8">
      {/* Executive Welcome + 4-Column KPI Strip */}
      <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs text-slate-400">
              <span className="text-cyan-300 font-medium">
                {track === 'hybrid'
                  ? 'Hybrid Dual-Track'
                  : track === 'tech'
                    ? 'Tech Track'
                    : 'Non-Tech Track'}
              </span>
              {college ? (
                <>
                  <span className="mx-2 text-slate-600">·</span>
                  <span>{college}</span>
                </>
              ) : null}
              {degree ? (
                <>
                  <span className="mx-2 text-slate-600">·</span>
                  <span>{degree}</span>
                </>
              ) : null}
              {!college && !degree && (
                <>
                  <span className="mx-2 text-slate-600">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('settings')}
                    className="text-indigo-300 hover:text-indigo-200 underline underline-offset-2"
                  >
                    Add your university & degree
                  </button>
                </>
              )}
            </p>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-50">
              {displayName}’s Placement Command Center
            </h1>
            <p className="text-xs text-slate-400">
              Primary: <span className="text-slate-200">{primaryRole?.title}</span>
              <span className="mx-2 text-slate-600">/</span>
              Secondary: <span className="text-slate-200">{secondaryRole?.title}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('roles')}
              className="px-3.5 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              Switch Track / Override
            </button>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              Enter Skill Arena
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4-Column Metric Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 border-t border-white/[0.08] pt-5">
          <div className="flex items-center gap-4">
            <ProgressRing
              value={readiness.overall}
              size={72}
              strokeWidth={6}
              color={readiness.overall >= 75 ? '#10B981' : '#6366F1'}
            />
            <div>
              <p className="text-xs text-slate-400">Placement Readiness Index</p>
              <p className="text-sm font-semibold text-emerald-300 mt-0.5">
                {readiness.overall === 0 ? 'Not Scored Yet' : readiness.band}
              </p>
              <p className="text-[11px] font-mono-num text-slate-400 mt-0.5">
                ATS {readiness.atsWeight} · Skills {readiness.skillWeight} · Mock{' '}
                {readiness.interviewWeight}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-center border-t sm:border-t-0 sm:border-l border-white/[0.07] pt-3 sm:pt-0 sm:pl-5">
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              Active Prep Streak
            </p>
            <p className="text-2xl font-bold text-slate-100 mt-1">
              <KineticCounter value={streakDays} suffix=" days" />
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {completedDaysCount} of {totalPlanDays} active plan milestones done
            </p>
          </div>

          <div className="flex flex-col justify-center border-t xl:border-t-0 xl:border-l border-white/[0.07] pt-3 xl:pt-0 xl:pl-5">
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-cyan-400" />
              Verified Skills
            </p>
            <p className="text-2xl font-bold text-slate-100 mt-1">
              <KineticCounter
                value={skills.filter((s) => s.status === 'verified').length}
                suffix={` / ${skills.length}`}
              />
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {scoredSkills.length > 0 ? (
                <>
                  Avg competency{' '}
                  <span className="font-mono-num text-cyan-300">{avgSkillScore}%</span>
                </>
              ) : (
                'Take a skill test to set baseline'
              )}
            </p>
          </div>

          <div className="flex flex-col justify-center border-t sm:border-t-0 sm:border-l border-white/[0.07] pt-3 sm:pt-0 sm:pl-5">
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-indigo-400" />
              Active Applications
            </p>
            <p className="text-2xl font-bold text-slate-100 mt-1">
              <KineticCounter value={appliedJobIds.length} suffix={` / ${matchedJobs.length}`} />
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              {upcomingMock
                ? `Upcoming Mock: ${upcomingMock.slotLabel}`
                : `Next: ${nextMilestone.title}`}
            </p>
          </div>
        </div>

        {/* Unified Action Bar: Recommended Next Step + Mentor/Mock Continuity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 border-t border-white/[0.08] pt-5">
          <div className="lg:col-span-7 rounded-lg border border-indigo-400/25 bg-indigo-500/[0.06] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-medium text-cyan-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Recommended Next Step
              </p>
              <p className="text-sm font-semibold text-slate-100">{nextMilestone.title}</p>
              <p className="text-xs text-slate-400">{nextMilestone.description}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (nextMilestone.targetSkillId) {
                  onStartSkillTest(nextMilestone.targetSkillId);
                } else {
                  onNavigate(nextMilestone.targetNav);
                }
              }}
              className="px-3.5 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors whitespace-nowrap self-start sm:self-center shrink-0"
            >
              {nextMilestone.actionLabel}
            </button>
          </div>

          <div className="lg:col-span-5 rounded-lg border border-white/[0.08] bg-[#07090E]/70 px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={assignedMentor.avatar}
                alt={assignedMentor.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-lg object-cover border border-white/10 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[11px] text-slate-400 truncate">
                  {upcomingMock
                    ? `Booked Mock · ${upcomingMock.slotLabel}`
                    : isPro
                      ? 'Assigned Personal Mentor'
                      : 'Matched Track Mentor'}
                </p>
                <p className="text-xs font-semibold text-slate-100 truncate">
                  {upcomingMock ? upcomingMock.interviewerName : assignedMentor.name}
                </p>
                <p className="text-[11px] text-cyan-300 truncate">
                  {upcomingMock
                    ? upcomingMock.interviewerRole
                    : `${assignedMentor.role}, ${assignedMentor.company}`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(upcomingMock ? 'interviews' : 'roadmaps')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 hover:border-cyan-400/50 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Video className="w-3.5 h-3.5 text-cyan-300" />
              {upcomingMock ? 'Open Room' : 'Mentors'}
            </button>
          </div>
        </div>
      </section>

      {/* Executive Skill Competency Matrix + Inspector (Replaces 3D Slop) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Skill Competency Matrix</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Synced with your Resume Audit & timed verification tests. Select any domain to
                inspect or verify.
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {skills.map((sk) => {
              const selected = sk.id === currentSkill.id;
              const statusLabel =
                sk.status === 'verified'
                  ? sk.tier ?? 'Verified'
                  : sk.status === 'strong'
                    ? 'Strong on Resume'
                    : sk.status === 'missing'
                      ? 'Gap Identified'
                      : 'Unverified';
              const statusColor =
                sk.status === 'verified'
                  ? 'text-emerald-300'
                  : sk.status === 'strong'
                    ? 'text-cyan-300'
                    : sk.status === 'missing'
                      ? 'text-amber-300'
                      : 'text-slate-400';

              return (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => setSelectedSkillId(sk.id)}
                  className={`text-left rounded-xl border p-4 space-y-3 transition-colors ${
                    selected
                      ? 'border-indigo-400/70 bg-indigo-500/[0.09]'
                      : 'border-white/[0.07] bg-[#07090E]/80 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-400">
                        {sk.domain === 'tech' ? 'Tech' : 'Non-Tech'}
                        <span className="mx-1.5 text-slate-600">·</span>
                        <span className={statusColor}>{statusLabel}</span>
                      </p>
                      <p className="text-sm font-semibold text-slate-100 mt-0.5 truncate">
                        {sk.name}
                      </p>
                    </div>
                    <span className="text-sm font-bold font-mono-num text-slate-100 shrink-0">
                      {sk.score > 0 ? `${sk.score}` : '—'}
                    </span>
                  </div>

                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        sk.status === 'verified'
                          ? 'bg-emerald-400'
                          : sk.status === 'strong'
                            ? 'bg-cyan-400'
                            : 'bg-indigo-500'
                      }`}
                      style={{ width: `${sk.score}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Skill Inspector */}
        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400">
                  {currentSkill.domain === 'tech' ? 'Tech Competency' : 'Non-Tech Competency'}
                  <span className="mx-1.5 text-slate-600">·</span>
                  <span className="text-cyan-300">
                    {currentSkill.tier ??
                      (currentSkill.score > 0 ? currentSkill.status : 'Awaiting Baseline')}
                  </span>
                </p>
                <h3 className="text-lg font-semibold text-slate-100 mt-1">{currentSkill.name}</h3>
              </div>
              <span className="text-2xl font-bold font-mono-num text-emerald-300">
                {currentSkill.score > 0 ? (
                  <>
                    {currentSkill.score}
                    <span className="text-xs text-slate-400">/100</span>
                  </>
                ) : (
                  <span className="text-sm text-slate-400">Unscored</span>
                )}
              </span>
            </div>

            {/* Weekly Growth Trajectory Bars */}
            <div className="space-y-2">
              <p className="text-xs text-slate-400">Weekly Checkpoint Trajectory</p>
              {currentSkill.weeklyScores.length > 0 ? (
                <div className="grid grid-cols-4 gap-2 items-end h-20 pt-2">
                  {currentSkill.weeklyScores.map((val, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1 h-full justify-end">
                      <span className="text-[11px] font-mono-num text-slate-300">{val}</span>
                      <div className="w-full bg-white/[0.06] rounded-t-md h-14 flex items-end overflow-hidden">
                        <div
                          className="w-full bg-gradient-to-t from-indigo-500 to-cyan-400 rounded-t-md"
                          style={{ height: `${val}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-500">W{idx + 1}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-white/[0.07] bg-[#07090E] p-3.5 text-xs text-slate-400">
                  No verification checkpoints logged yet. Complete the timed assessment below to
                  record your baseline score.
                </div>
              )}
            </div>

            <div className="border-t border-white/[0.07] pt-3 space-y-2.5 text-xs">
              <div>
                <p className="text-emerald-300 font-medium">Verified Strengths</p>
                <p className="text-slate-300 mt-0.5">
                  {currentSkill.strongConcepts.join(' · ') || 'Complete verification test to unlock'}
                </p>
              </div>
              <div>
                <p className="text-amber-300 font-medium">Focus Gaps to Close</p>
                <p className="text-slate-300 mt-0.5">
                  {currentSkill.weakConcepts.join(' · ') || 'No gaps logged yet'}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartSkillTest(currentSkill.id)}
            className="w-full py-2.5 px-4 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
          >
            Take {currentSkill.name} Verification Test
          </button>
        </div>
      </section>

      {/* Curated Study & Prep Vault */}
      {moduleVisibility.studyVault && (
        <section
          id="study-vault"
          className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <BookOpen className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-semibold text-slate-100">Curated Study & Prep Vault</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Coding patterns, system design & GitHub checklists for Tech; MECE cases,
                  guesstimates & SQL/Excel packs for Non-Tech.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-[#07090E] border border-white/[0.08] self-start">
              {(['all', 'tech', 'non-tech'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setVaultFilter(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    vaultFilter === tab
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab === 'all' ? 'All Guides' : tab === 'tech' ? 'Tech Vault' : 'Non-Tech Vault'}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
            {filteredVault.map((res) => {
              const isExpanded = expandedResourceId === res.id;
              const locked = Boolean(res.isPro && !isPro);
              return (
                <div key={res.id} className="py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-400">
                        <span
                          className={res.domain === 'tech' ? 'text-indigo-300' : 'text-emerald-300'}
                        >
                          {res.category}
                        </span>
                        <span className="mx-1.5 text-slate-600">·</span>
                        <span>{res.duration}</span>
                        <span className="mx-1.5 text-slate-600">·</span>
                        <span>{res.level}</span>
                        {res.isPro && (
                          <>
                            <span className="mx-1.5 text-slate-600">·</span>
                            <span className="text-amber-300">Pro Template</span>
                          </>
                        )}
                      </p>
                      <h3 className="text-sm font-semibold text-slate-100">{res.title}</h3>
                      <p className="text-xs text-slate-400 max-w-3xl">{res.summary}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (locked) {
                          onOpenPricing(`Pro Prep Vault: ${res.title}`);
                        } else {
                          setExpandedResourceId(isExpanded ? null : res.id);
                        }
                      }}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 hover:border-indigo-400/50 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                    >
                      {locked ? (
                        <>
                          <Lock className="w-3.5 h-3.5 text-amber-300" />
                          Unlock Pro
                        </>
                      ) : isExpanded ? (
                        <>
                          Hide Guide
                          <ChevronUp className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          Open Guide
                          <ChevronDown className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>

                  {isExpanded && !locked && (
                    <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-lg bg-[#07090E] border border-white/[0.07] p-4">
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-200">Action Checklist</p>
                        <ul className="space-y-1.5 text-xs text-slate-300">
                          {res.checklist.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-200">
                          Reference Snippet / Framework
                        </p>
                        <pre className="rounded-md bg-[#0D111A] border border-white/[0.06] p-3 text-[11px] font-mono text-cyan-200 overflow-x-auto leading-relaxed">
                          {res.codeOrFrameworkSnippet}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Smart Job & Internship Feed */}
      {moduleVisibility.jobFeed && (
        <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                Smart Job & Internship Feed
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {readiness.overall > 0
                  ? `Live match percentages scored against your target roles, verified skills, and readiness index (${readiness.overall}/100).`
                  : 'Complete your Resume Audit or first Skill Verification test to calculate personalized match percentages.'}
              </p>
            </div>
            {!isPro && (
              <button
                type="button"
                onClick={() => onOpenPricing('Priority Campus & Off-Campus Job Alerts')}
                className="text-xs text-indigo-300 hover:text-indigo-200 transition-colors"
              >
                Enable Pro Priority Alerts →
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {matchedJobs.map((job) => {
              const applied = appliedJobIds.includes(job.id);
              const eligible = readiness.overall >= job.minReadiness;
              return (
                <article
                  key={job.id}
                  className="rounded-xl border border-white/[0.08] bg-[#07090E]/80 p-5 flex flex-col justify-between space-y-4 hover:border-indigo-400/40 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">{job.company}</span>
                      <span className="font-mono-num text-cyan-300">
                        {job.matchPercent > 0 ? `${job.matchPercent}% Match` : 'Unscored'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-100 leading-snug">
                      {job.roleTitle}
                    </h3>
                    <p className="text-xs text-slate-400">
                      <span>{job.type}</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span>{job.location}</span>
                    </p>
                    <p className="text-xs font-mono-num text-emerald-300">{job.ctcLpa}</p>
                    <p className="text-[11px] text-slate-400">
                      {job.deadline}
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span className={eligible ? 'text-emerald-300' : 'text-amber-300'}>
                        {eligible ? 'Readiness Met' : `Target Readiness ${job.minReadiness}+`}
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveJob(job)}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-medium transition-colors ${
                      applied
                        ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                        : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                    }`}
                  >
                    {applied ? 'Applied · View Checklist' : 'Open Application Page'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Dedicated Job Application Drawer / Page */}
      {activeJob && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Apply to ${activeJob.company} ${activeJob.roleTitle}`}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-xl border border-white/15 bg-[#0D111A] p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <p className="text-xs text-cyan-300 font-medium">
                  Dedicated Application Page · {activeJob.company}
                  {activeJob.matchPercent > 0 ? ` · ${activeJob.matchPercent}% Match` : ''}
                </p>
                <h2 className="text-xl font-bold text-slate-50 mt-1">{activeJob.roleTitle}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  {activeJob.location} ·{' '}
                  <span className="font-mono-num text-emerald-300">{activeJob.ctcLpa}</span> ·{' '}
                  {activeJob.deadline}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                aria-label="Close application page"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-100">Company Hiring Insight</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{activeJob.companyInsight}</p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-100">Selection Rounds</h3>
              <ol className="space-y-1.5 text-xs text-slate-300 list-decimal list-inside">
                {activeJob.hiringProcess.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-100">
                Pre-Filled Application Checklist
              </h3>
              <div className="space-y-2">
                {activeJob.applicationChecklist.map((item, idx) => {
                  const key = `${activeJob.id}-${idx}`;
                  const checked = Boolean(checkedSteps[key]);
                  return (
                    <label
                      key={key}
                      className="flex items-start gap-2.5 rounded-lg bg-[#07090E] border border-white/[0.07] p-3 text-xs text-slate-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleChecklist(key)}
                        className="mt-0.5 accent-indigo-500"
                      />
                      <span className={checked ? 'line-through text-slate-400' : ''}>{item}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-slate-300 hover:text-white"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyJob(activeJob.id);
                  setActiveJob(null);
                }}
                className="px-5 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
              >
                {appliedJobIds.includes(activeJob.id)
                  ? 'Application Logged'
                  : 'Confirm & Submit Application'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
