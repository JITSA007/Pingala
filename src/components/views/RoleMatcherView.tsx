import { useMemo, useState } from 'react';
import { ArrowRight, Check, Compass, Lock, Search } from 'lucide-react';
import { resolveDomainTrack } from '../../lib/careerEngine';
import type { CareerRole, ResumeAuditResult } from '../../types/pingal';

interface RoleMatcherViewProps {
  audit: ResumeAuditResult | null;
  dynamicRoles: CareerRole[];
  primaryRoleId: string;
  secondaryRoleId: string;
  highlightedRoleId?: string | null;
  isPro: boolean;
  onSelectRoles: (primaryId: string, secondaryId: string) => void;
  onLaunchDashboard: () => void;
  onOpenPricing: (context: string) => void;
}

export function RoleMatcherView({
  audit,
  dynamicRoles,
  primaryRoleId,
  secondaryRoleId,
  highlightedRoleId,
  isPro,
  onSelectRoles,
  onLaunchDashboard,
  onOpenPricing,
}: RoleMatcherViewProps) {
  const [domainFilter, setDomainFilter] = useState<'all' | 'tech' | 'non-tech'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCompare, setShowCompare] = useState(false);

  const recommendedRoles = useMemo(() => {
    const idSet = new Set(audit?.topRoleIds ?? []);
    const matched = dynamicRoles.filter((r) => idSet.has(r.id));
    if (matched.length >= 4) return matched.slice(0, 4);
    const fallback = dynamicRoles.filter((r) => !idSet.has(r.id));
    return [...matched, ...fallback].slice(0, 4);
  }, [audit?.topRoleIds, dynamicRoles]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dynamicRoles.filter((role) => {
      if (domainFilter !== 'all' && role.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        role.title.toLowerCase().includes(q) ||
        role.category.toLowerCase().includes(q) ||
        role.coreSkills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [domainFilter, searchQuery, dynamicRoles]);

  const primaryRole = dynamicRoles.find((r) => r.id === primaryRoleId) ?? dynamicRoles[0];
  const secondaryRole =
    dynamicRoles.find((r) => r.id === secondaryRoleId && r.id !== primaryRole?.id) ??
    dynamicRoles.find((r) => r.id !== primaryRole?.id) ??
    dynamicRoles[1];
  const activeTrack = resolveDomainTrack(primaryRole, secondaryRole);

  const trackLabel =
    activeTrack === 'hybrid'
      ? 'Hybrid Dual-Track (Tech + Non-Tech)'
      : activeTrack === 'tech'
        ? 'Tech Engineering Track'
        : 'Non-Tech Business & Strategy Track';

  // Prevent selecting the identical role for both Primary and Secondary by cleanly swapping
  const handleSetPrimary = (role: CareerRole) => {
    if (role.id === primaryRoleId) return;
    if (role.id === secondaryRoleId) {
      onSelectRoles(role.id, primaryRoleId);
    } else {
      onSelectRoles(role.id, secondaryRoleId);
    }
  };

  const handleSetSecondary = (role: CareerRole) => {
    if (role.id === secondaryRoleId) return;
    if (role.id === primaryRoleId) {
      onSelectRoles(secondaryRoleId, role.id);
    } else {
      onSelectRoles(primaryRoleId, role.id);
    }
  };

  return (
    <div className="space-y-10">
      {/* Header + Selected Track Summary Bar */}
      <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 lg:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-cyan-300">
              Step 2 · Intelligent Role Matcher with Full Student Autonomy
            </p>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-50">
              Live Resume-Matched Career Tracks & Manual Override
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl">
              Match scores dynamically recalculate from your audited resume and verified skills.
              Override freely to reconfigure your Command Center, Study Vault, Job Feed, and
              Mentors.
            </p>
          </div>
          <button
            type="button"
            onClick={onLaunchDashboard}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            Launch Command Center
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Current Active Selection Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-white/[0.08] pt-5">
          <div className="space-y-1">
            <p className="text-xs text-slate-400">Primary Target Profile</p>
            <p className="text-sm font-semibold text-slate-100">{primaryRole?.title}</p>
            <p className="text-xs font-mono-num text-emerald-300">
              {primaryRole?.salaryRangeLpa} ·{' '}
              {primaryRole && primaryRole.matchScore > 0
                ? `${primaryRole.matchScore}% live match`
                : 'Audit resume to score'}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-slate-400">Secondary Target Profile</p>
            <p className="text-sm font-semibold text-slate-100">{secondaryRole?.title}</p>
            <p className="text-xs font-mono-num text-cyan-300">
              {secondaryRole?.salaryRangeLpa} ·{' '}
              {secondaryRole && secondaryRole.matchScore > 0
                ? `${secondaryRole.matchScore}% live match`
                : 'Audit resume to score'}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-slate-400">Active Command Center Mode</p>
            <p className="text-sm font-semibold text-indigo-300">{trackLabel}</p>
            <div className="pt-0.5">
              <button
                type="button"
                onClick={() => {
                  if (!isPro) {
                    onOpenPricing('Multi-Role Side-by-Side Comparison');
                  } else {
                    setShowCompare((v) => !v);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-cyan-200 transition-colors"
              >
                {!isPro && <Lock className="w-3 h-3 text-indigo-400" />}
                {showCompare ? 'Hide Multi-Role Comparison' : 'Compare Primary vs Secondary Roles'}
              </button>
            </div>
          </div>
        </div>

        {showCompare && primaryRole && secondaryRole && (
          <div className="border-t border-white/[0.08] pt-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-slate-400">
                  <th className="py-2 pr-4 font-medium">Dimension</th>
                  <th className="py-2 pr-4 font-medium text-slate-200">{primaryRole.title}</th>
                  <th className="py-2 font-medium text-slate-200">{secondaryRole.title}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-slate-300">
                <tr>
                  <td className="py-2.5 pr-4 text-slate-400">Live Resume Match</td>
                  <td className="py-2.5 pr-4 font-mono-num text-cyan-300">{primaryRole.matchScore}%</td>
                  <td className="py-2.5 font-mono-num text-cyan-300">{secondaryRole.matchScore}%</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-slate-400">Fresher CTC Range</td>
                  <td className="py-2.5 pr-4 font-mono-num text-emerald-300">
                    {primaryRole.salaryRangeLpa}
                  </td>
                  <td className="py-2.5 font-mono-num text-cyan-300">
                    {secondaryRole.salaryRangeLpa}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-slate-400">Hiring Demand</td>
                  <td className="py-2.5 pr-4">{primaryRole.demandLevel}</td>
                  <td className="py-2.5">{secondaryRole.demandLevel}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-slate-400">Core Skills</td>
                  <td className="py-2.5 pr-4">{primaryRole.coreSkills.join(' · ')}</td>
                  <td className="py-2.5">{secondaryRole.coreSkills.join(' · ')}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-slate-400">Top Hiring Firms</td>
                  <td className="py-2.5 pr-4">{primaryRole.keyCompanies.join(' · ')}</td>
                  <td className="py-2.5">{secondaryRole.keyCompanies.join(' · ')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* AI Recommendations Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {audit ? 'Top AI Role Recommendations' : 'Featured Career Tracks'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {audit
                ? `Live match gauges computed from ${audit.fileName} and your verified skills`
                : 'Upload your resume in Step 1 to calculate live AI match percentages, or select your target tracks manually below.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {recommendedRoles.map((role) => {
            const isPrimary = role.id === primaryRoleId;
            const isSecondary = role.id === secondaryRoleId;
            const isHighlighted = role.id === highlightedRoleId;
            return (
              <article
                key={role.id}
                className={`rounded-xl border p-5 space-y-4 transition-colors ${
                  isPrimary
                    ? 'border-indigo-400/60 bg-indigo-500/[0.07]'
                    : isHighlighted
                      ? 'border-cyan-400/60 bg-cyan-500/[0.06]'
                      : 'border-white/[0.08] bg-[#0D111A]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-400">
                      <span
                        className={role.domain === 'tech' ? 'text-indigo-300' : 'text-emerald-300'}
                      >
                        {role.domain === 'tech' ? 'Tech Track' : 'Non-Tech Track'}
                      </span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span>{role.category}</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span>{role.demandLevel} Demand</span>
                    </p>
                    <h3 className="text-base font-semibold text-slate-100">{role.title}</h3>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xl font-bold font-mono-num text-cyan-300">
                      {role.matchScore > 0 ? `${role.matchScore}%` : '—'}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {role.matchScore > 0 ? 'Live Match' : 'Unscored'}
                    </p>
                  </div>
                </div>

                {/* Match Progress Bar */}
                <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                    style={{ width: `${role.matchScore}%` }}
                  />
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">{role.summary}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-white/[0.07] pt-3">
                  <span className="font-mono-num font-medium text-emerald-300">
                    {role.salaryRangeLpa}
                  </span>
                  <span className="text-slate-400">{role.hiringHubs.slice(0, 3).join(' · ')}</span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(role)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      isPrimary
                        ? 'bg-indigo-500 text-white'
                        : 'bg-white/[0.05] hover:bg-indigo-500/20 text-slate-200 border border-white/[0.08]'
                    }`}
                  >
                    {isPrimary && <Check className="w-3.5 h-3.5" />}
                    {isPrimary ? 'Primary Selected' : 'Set as Primary'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetSecondary(role)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      isSecondary
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                        : 'bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 border border-white/[0.08]'
                    }`}
                  >
                    {isSecondary && <Check className="w-3.5 h-3.5" />}
                    {isSecondary ? 'Secondary Selected' : 'Set as Secondary'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Explore & Override Full Catalog */}
      <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Compass className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                Explore & Override — Full Tech & Non-Tech Catalog
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Ignore AI suggestions anytime to pivot into Product, Consulting, Finance, AI/ML, or
                Cloud Engineering.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roles or skills..."
                aria-label="Search career roles"
                className="pl-9 pr-3 py-2 rounded-lg border border-white/[0.1] bg-[#07090E] text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 w-52"
              />
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-[#07090E] border border-white/[0.08]">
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
                  {tab === 'all' ? 'All Roles' : tab === 'tech' ? 'Tech' : 'Non-Tech'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-slate-400">
                <th className="py-3 pr-4 font-medium">Role Profile</th>
                <th className="py-3 pr-4 font-medium">Live Match</th>
                <th className="py-3 pr-4 font-medium">Track</th>
                <th className="py-3 pr-4 font-medium">Fresher CTC</th>
                <th className="py-3 pr-4 font-medium">Key Hiring Companies</th>
                <th className="py-3 text-right font-medium">Manual Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredCatalog.map((role) => {
                const isPrimary = role.id === primaryRoleId;
                const isSecondary = role.id === secondaryRoleId;
                const isHighlighted = role.id === highlightedRoleId;
                return (
                  <tr
                    key={role.id}
                    className={`transition-colors ${
                      isHighlighted ? 'bg-cyan-500/[0.07]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-slate-100">{role.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {role.coreSkills.slice(0, 3).join(' · ')}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 font-mono-num text-xs text-cyan-300 whitespace-nowrap">
                      {role.matchScore > 0 ? `${role.matchScore}%` : '—'}
                    </td>
                    <td className="py-3.5 pr-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          role.domain === 'tech' ? 'text-indigo-300' : 'text-emerald-300'
                        }
                      >
                        {role.domain === 'tech' ? 'Tech' : 'Non-Tech'}
                      </span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span className="text-slate-400">{role.category}</span>
                    </td>
                    <td className="py-3.5 pr-4 font-mono-num text-xs text-emerald-300 whitespace-nowrap">
                      {role.salaryRangeLpa}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-400">
                      {role.keyCompanies.slice(0, 3).join(', ')}
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(role)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                            isPrimary
                              ? 'bg-indigo-500 text-white'
                              : 'border border-white/10 text-slate-300 hover:border-indigo-400/60 hover:text-white'
                          }`}
                        >
                          {isPrimary ? 'Primary' : 'Pick Primary'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetSecondary(role)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                            isSecondary
                              ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                              : 'border border-white/10 text-slate-400 hover:border-cyan-400/50 hover:text-slate-200'
                          }`}
                        >
                          {isSecondary ? 'Secondary' : 'Pick Secondary'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
