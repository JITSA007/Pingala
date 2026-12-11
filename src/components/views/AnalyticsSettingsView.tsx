import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Cloud, Download, LogIn, LogOut, Sliders } from 'lucide-react';
import {
  buildPlacementPortfolioReport,
  type ReadinessBreakdown,
} from '../../lib/careerEngine';
import type {
  CareerRole,
  MockInterviewBooking,
  ModuleVisibility,
  ResumeAuditResult,
  SkillNode,
} from '../../types/pingal';

interface AnalyticsSettingsViewProps {
  mode: 'analytics' | 'settings';
  displayName: string;
  college: string;
  degree: string;
  graduationYear: number;
  primaryRole: CareerRole | undefined;
  secondaryRole: CareerRole | undefined;
  readiness: ReadinessBreakdown;
  audit: ResumeAuditResult | null;
  skills: SkillNode[];
  completedDaysCount: number;
  completedDrillsCount: number;
  completedStationsCount: number;
  matchedJobsCount: number;
  appliedJobIds: string[];
  mockBookings: MockInterviewBooking[];
  moduleVisibility: ModuleVisibility;
  cloudUserEmail: string | null;
  onUpdateProfile: (patch: {
    displayName?: string;
    college?: string;
    degree?: string;
    graduationYear?: number;
  }) => void;
  onToggleModule: (key: keyof ModuleVisibility) => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onNotify: (msg: string) => void;
}

export function AnalyticsSettingsView({
  mode,
  displayName,
  college,
  degree,
  graduationYear,
  primaryRole,
  secondaryRole,
  readiness,
  audit,
  skills,
  completedDaysCount,
  completedDrillsCount,
  completedStationsCount,
  matchedJobsCount,
  appliedJobIds,
  mockBookings,
  moduleVisibility,
  cloudUserEmail,
  onUpdateProfile,
  onToggleModule,
  onSignInGoogle,
  onSignOutGoogle,
  onNotify,
}: AnalyticsSettingsViewProps) {
  const [nameInput, setNameInput] = useState(displayName);
  const [collegeInput, setCollegeInput] = useState(college);
  const [degreeInput, setDegreeInput] = useState(degree);

  // Sync local profile form whenever cloud hydration updates props
  useEffect(() => {
    setNameInput(displayName);
    setCollegeInput(college);
    setDegreeInput(degree);
  }, [displayName, college, degree]);

  const hasAnalyticsData = Boolean(audit) || skills.some((s) => s.score > 0);

  const radarData = useMemo(
    () =>
      skills.map((s) => ({
        skill: s.name.split(' ')[0],
        score: s.score,
        benchmark: 80,
      })),
    [skills],
  );

  const trajectoryData = useMemo(() => {
    const atsBase = audit?.atsScore ?? 0;
    return [0, 1, 2, 3].map((idx) => {
      const scored = skills.filter((sk) => sk.weeklyScores.length > 0 || sk.score > 0);
      const avg =
        scored.length > 0
          ? Math.round(
              scored.reduce(
                (sum, sk) =>
                  sum +
                  (sk.weeklyScores[idx] ?? sk.weeklyScores[sk.weeklyScores.length - 1] ?? sk.score),
                0,
              ) / scored.length,
            )
          : 0;
      return {
        week: `Week ${idx + 1}`,
        averageScore: avg,
        atsBenchmark: atsBase > 0 ? Math.max(0, Math.min(100, atsBase - (3 - idx) * 4)) : 0,
      };
    });
  }, [skills, audit?.atsScore]);

  const funnelData = useMemo(
    () => [
      { stage: 'Matched Jobs', count: matchedJobsCount },
      { stage: 'Applied', count: appliedJobIds.length },
      { stage: 'Verified Skills', count: skills.filter((s) => s.status === 'verified').length },
      {
        stage: 'Mocks Done',
        count: mockBookings.filter((b) => b.status === 'completed').length,
      },
    ],
    [matchedJobsCount, appliedJobIds.length, skills, mockBookings],
  );

  const exportPortfolioReport = () => {
    const content = buildPlacementPortfolioReport({
      displayName,
      college,
      degree,
      graduationYear,
      primaryRole,
      secondaryRole,
      readiness,
      audit,
      skills,
      completedDays: completedDaysCount,
      appliedJobsCount: appliedJobIds.length,
      completedMocksCount: mockBookings.filter((b) => b.status === 'completed').length,
      completedDrillsCount,
      completedStationsCount,
    });
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Pingal_Placement_Portfolio_${displayName.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('University Placement Portfolio Report exported.');
  };

  const moduleRows: {
    key: keyof ModuleVisibility;
    title: string;
    description: string;
  }[] = [
    {
      key: 'languageStudio',
      title: 'Global Career Language Studio',
      description: 'Hide if you are focusing strictly on domestic Indian campus placements.',
    },
    {
      key: 'courseMarketplace',
      title: 'Career Roadmap Courses & Marketplace',
      description: 'Show or hide structured metro-map courses in the workspace navigation.',
    },
    {
      key: 'studyVault',
      title: 'Curated Study & Prep Vault Widget',
      description: 'Toggle coding patterns, case frameworks, and SQL/Excel sheets on the Dashboard.',
    },
    {
      key: 'jobFeed',
      title: 'Smart Job & Internship Feed Widget',
      description: 'Toggle real-time curated job listings on the Dashboard.',
    },
    {
      key: 'mockInterviews',
      title: 'Live Expert Mock Interviews',
      description: 'Show or hide live interviewer booking and dual scorecards in navigation.',
    },
    {
      key: 'analytics',
      title: 'Progress Analytics & Portfolio Export',
      description: 'Show or hide competency radar and weekly growth telemetry charts.',
    },
  ];

  if (mode === 'settings') {
    return (
      <div className="space-y-8">
        <section className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-300">
            Step 8 · Modular Workspace Customization & Cloud Sync
          </p>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-50">
            Workspace Settings & Visibility Controls
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Toggle optional modules on or off for a distraction-free workspace, update your campus
            profile, and sync your placement records with Google Cloud Firestore.
          </p>
        </section>

        {/* Modular Feature Visibility Controls */}
        <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                Workspace Module Visibility
              </h2>
              <p className="text-xs text-slate-400">
                Changes update your navigation sidebar and command center immediately.
              </p>
            </div>
          </div>

          <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
            {moduleRows.map((row) => {
              const enabled = moduleVisibility[row.key];
              return (
                <div
                  key={row.key}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-100">{row.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{row.description}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={`Toggle ${row.title}`}
                    onClick={() => onToggleModule(row.key)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      enabled ? 'bg-indigo-500' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Profile & Cloud Persistence */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-100">Student Academic Profile</h2>
            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="profile-name" className="block text-slate-400 mb-1">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#07090E] px-3 py-2 text-slate-100 focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label htmlFor="profile-college" className="block text-slate-400 mb-1">
                  University / College
                </label>
                <input
                  id="profile-college"
                  type="text"
                  value={collegeInput}
                  onChange={(e) => setCollegeInput(e.target.value)}
                  placeholder="Enter your university or college"
                  className="w-full rounded-lg border border-white/10 bg-[#07090E] px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label htmlFor="profile-degree" className="block text-slate-400 mb-1">
                  Degree & Specialization
                </label>
                <input
                  id="profile-degree"
                  type="text"
                  value={degreeInput}
                  onChange={(e) => setDegreeInput(e.target.value)}
                  placeholder="e.g. B.Tech CSE, B.A. Economics, MBA"
                  className="w-full rounded-lg border border-white/10 bg-[#07090E] px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateProfile({
                    displayName: nameInput.trim() || displayName,
                    college: collegeInput.trim() || college,
                    degree: degreeInput.trim() || degree,
                  });
                  onNotify('Student profile saved.');
                }}
                className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
              >
                Save Academic Profile
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-cyan-300">
                <Cloud className="w-5 h-5" />
                <h2 className="text-base font-semibold text-slate-100">
                  Firebase Cloud Sync & Placement Records
                </h2>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {cloudUserEmail
                  ? `Signed in as ${cloudUserEmail}. Your resume diagnostics, verified skill scorecards, daily progress, and mock bookings sync automatically to Firestore.`
                  : 'Currently saving locally in this browser. Sign in with Google to back up your verified placement portfolio across devices.'}
              </p>
            </div>

            <div className="space-y-3">
              {cloudUserEmail ? (
                <button
                  type="button"
                  onClick={onSignOutGoogle}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 hover:border-rose-400/50 text-xs font-medium text-slate-200 hover:text-rose-200 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out ({cloudUserEmail})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Sign In with Google to Sync Cloud
                </button>
              )}
              <p className="text-[11px] text-slate-400">
                Signing out returns you to the public landing page and clears active session memory.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Analytics Header + Portfolio Export */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-300">
            Step 8 · Dual-Track Progress Analytics & Placement Portfolio
          </p>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-50">
            Competency Telemetry & University Portfolio Report
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Track Tech and Non-Tech skill balance, weekly test trajectories, mock interview
            readiness, and export a recruiter-ready placement report.
          </p>
        </div>

        <button
          type="button"
          onClick={exportPortfolioReport}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors whitespace-nowrap self-start"
        >
          <Download className="w-4 h-4" />
          Export Placement Portfolio Report
        </button>
      </section>

      {!hasAnalyticsData && (
        <section className="rounded-xl border border-indigo-400/30 bg-indigo-500/[0.06] p-5 text-xs text-slate-300 leading-relaxed">
          Your live competency radar and weekly growth curves start at zero until you run your
          first Resume Audit in Step 1 or complete a Skill Verification Test in Step 4.
        </section>
      )}

      {/* Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Radar Chart: Skill Balance */}
        <div className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Dual-Track Skill Balance Radar
            </h2>
            <p className="text-xs text-slate-400">
              Your verified competency scores vs. 80-point Indian Tier-1 hiring benchmark.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="skill" stroke="#94A3B8" fontSize={12} />
                <PolarRadiusAxis domain={[0, 100]} stroke="#475569" fontSize={10} />
                <Radar
                  name="Your Score"
                  dataKey="score"
                  stroke="#22D3EE"
                  fill="#22D3EE"
                  fillOpacity={0.28}
                />
                <Radar
                  name="Hiring Benchmark"
                  dataKey="benchmark"
                  stroke="#6366F1"
                  fill="#6366F1"
                  fillOpacity={0.1}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D111A',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Line Chart: Weekly Trajectory */}
        <div className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Weekly Checkpoint Growth & ATS Curve
            </h2>
            <p className="text-xs text-slate-400">
              Week-over-week verified skill average alongside resume ATS alignment.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trajectoryData}>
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
                <Line
                  type="monotone"
                  dataKey="averageScore"
                  name="Avg Skill Score"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="atsBenchmark"
                  name="Resume ATS Score"
                  stroke="#6366F1"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Application Funnel & Readiness Summary */}
      <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Placement Funnel & Verification Pipeline
          </h2>
          <p className="text-xs text-slate-400">
            Real-time conversion across curated openings, verified skills, and completed live mocks.
          </p>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnelData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="stage" stroke="#94A3B8" fontSize={12} />
              <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0D111A',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" name="Count" fill="#6366F1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
