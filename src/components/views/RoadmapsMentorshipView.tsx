import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Lock,
  Map,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { MENTORS, ROADMAP_COURSES } from '../../data/pingalData';
import { getCoursePriceInr } from '../../lib/careerEngine';
import type { CareerRole, RoadmapCourse, SubscriptionPlan } from '../../types/pingal';
import { TiltCard } from '../ui/TiltCard';

interface RoadmapsMentorshipViewProps {
  plan: SubscriptionPlan;
  primaryRole?: CareerRole;
  secondaryRole?: CareerRole;
  unlockedCourseIds: string[];
  completedStationIds: string[];
  assignedMentorId: string;
  onBuyCourse: (course: RoadmapCourse, finalPriceInr: number) => void;
  onToggleStation: (stationId: string) => void;
  onAssignMentor: (mentorId: string) => void;
  onBookMockWithMentor: (mentorId: string) => void;
  onOpenPricing: (context: string) => void;
  onNotify: (msg: string) => void;
}

export function RoadmapsMentorshipView({
  plan,
  primaryRole,
  secondaryRole,
  unlockedCourseIds,
  completedStationIds,
  assignedMentorId,
  onBuyCourse,
  onToggleStation,
  onAssignMentor,
  onBookMockWithMentor,
  onOpenPricing,
  onNotify,
}: RoadmapsMentorshipViewProps) {
  const isPro = plan === 'pro';
  const [domainTab, setDomainTab] = useState<'all' | 'tech' | 'non-tech'>('all');
  const [previewStation, setPreviewStation] = useState<{
    courseTitle: string;
    stationId: string;
    stationTitle: string;
    deliverable: string;
  } | null>(null);
  const [showMentorCompare, setShowMentorCompare] = useState(false);

  const visibleCourses = useMemo(() => {
    const filtered =
      domainTab === 'all'
        ? [...ROADMAP_COURSES]
        : ROADMAP_COURSES.filter((c) => c.domain === domainTab);
    const primaryDom = primaryRole?.domain;
    return filtered.sort((a, b) => {
      const aMatch = primaryDom && a.domain === primaryDom ? 1 : 0;
      const bMatch = primaryDom && b.domain === primaryDom ? 1 : 0;
      return bMatch - aMatch;
    });
  }, [domainTab, primaryRole?.domain]);

  const activeMentor = MENTORS.find((m) => m.id === assignedMentorId) ?? MENTORS[0];

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-300">
            Step 5 · Visual Roadmap Marketplace & Dedicated 1-on-1 Mentorship
          </p>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-50">
            Outcome-Driven Metro-Map Courses & Personal Mentors
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Follow station-by-station placement roadmaps with free preview lessons, or unlock a
            dedicated industry mentor who reviews your weekly test curves.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-[#0D111A] border border-white/[0.08] self-start">
          {(['all', 'tech', 'non-tech'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setDomainTab(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                domainTab === tab
                  ? 'bg-indigo-500 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'all' ? 'All Roadmaps' : tab === 'tech' ? 'Tech' : 'Non-Tech'}
            </button>
          ))}
        </div>
      </section>

      {/* Dedicated 1-on-1 Mentor Banner & Comparison Drawer */}
      <section className="rounded-xl border border-indigo-400/35 bg-[#0D111A] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <img
              src={activeMentor.avatar}
              alt={activeMentor.name}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover border border-white/15 shrink-0"
            />
            <div className="space-y-1">
              <p className="text-xs font-medium text-indigo-300">
                {isPro ? 'Dedicated Personal Mentor Active' : 'Dedicated 1-on-1 Mentorship Hub'}
              </p>
              <h2 className="text-lg font-bold text-slate-50">
                {isPro
                  ? `${activeMentor.name} · ${activeMentor.role}, ${activeMentor.company}`
                  : 'Pair with a Dedicated Industry Mentor Who Tracks Your Weekly Progress'}
              </h2>
              <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
                {isPro
                  ? `${activeMentor.college} · ${activeMentor.experienceYears}+ yrs experience. Reviews your weekly checkpoint curves and approves resume edits before campus Day-0.`
                  : 'Upgrade to Pingal Pro (₹499/mo or ₹1,499/semester) to unlock a dedicated mentor from Atlassian, Swiggy, Bain, or Google Research plus 25% off every roadmap course.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onBookMockWithMentor(activeMentor.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-cyan-400/40 hover:bg-cyan-500/10 text-xs font-medium text-cyan-200 transition-colors whitespace-nowrap"
            >
              Book Mock with {activeMentor.name.split(' ')[0]}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowMentorCompare((v) => !v)}
              className="px-4 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              {showMentorCompare ? 'Hide Mentor Directory' : 'Compare Mentors & Pro Perks'}
            </button>
            {!isPro && (
              <button
                type="button"
                onClick={() => onOpenPricing('Dedicated 1-on-1 Industry Mentor')}
                className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                Unlock Pro Mentor · ₹499/mo
              </button>
            )}
          </div>
        </div>

        {showMentorCompare && (
          <div className="border-t border-white/[0.08] pt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {MENTORS.map((m) => {
              const isAssigned = m.id === assignedMentorId;
              return (
                <TiltCard key={m.id} className="p-4 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={m.avatar}
                        alt={m.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover border border-white/10 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-100 truncate">{m.name}</p>
                        <p className="text-[11px] text-cyan-300 truncate">{m.company}</p>
                        <p className="text-[11px] text-slate-400 truncate">{m.role}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{m.bio}</p>
                    <p className="text-[11px] text-slate-300">{m.specialties.slice(0, 3).join(' · ')}</p>
                  </div>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isPro) {
                          onOpenPricing(`Dedicated 1-on-1 Mentor: ${m.name}`);
                        } else {
                          onAssignMentor(m.id);
                          onNotify(`${m.name} is now your dedicated 1-on-1 mentor.`);
                        }
                      }}
                      className={`w-full py-2 rounded-lg text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 ${
                        isPro && isAssigned
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-white/[0.05] hover:bg-indigo-500 text-slate-200 hover:text-white border border-white/[0.08]'
                      }`}
                    >
                      {!isPro ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Pro Exclusive Mentor
                        </>
                      ) : isAssigned ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          Assigned Mentor
                        </>
                      ) : (
                        'Assign as My Mentor'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onBookMockWithMentor(m.id)}
                      className="w-full py-1.5 rounded-lg border border-white/[0.08] hover:border-cyan-400/40 text-[11px] font-medium text-cyan-300 hover:text-cyan-200 transition-colors"
                    >
                      Book Live Mock →
                    </button>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Free Preview Lesson Drawer Banner */}
      {previewStation && (
        <section className="rounded-xl border border-cyan-400/40 bg-cyan-500/[0.07] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-cyan-300">
              Preview Station · {previewStation.courseTitle}
            </p>
            <h3 className="text-sm font-semibold text-slate-100">{previewStation.stationTitle}</h3>
            <p className="text-xs text-slate-300">
              Hands-on deliverable: {previewStation.deliverable}. Mark this station complete once
              you finish the deliverable to log progress in your Placement Portfolio.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
            <button
              type="button"
              onClick={() => {
                onToggleStation(previewStation.stationId);
                onNotify(
                  completedStationIds.includes(previewStation.stationId)
                    ? `Unmarked "${previewStation.stationTitle}".`
                    : `Completed station "${previewStation.stationTitle}"!`,
                );
              }}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-xs font-medium text-emerald-200 hover:bg-emerald-500/30 whitespace-nowrap"
            >
              {completedStationIds.includes(previewStation.stationId)
                ? 'Completed ✓'
                : 'Mark Complete'}
            </button>
            <button
              type="button"
              onClick={() => setPreviewStation(null)}
              className="px-3.5 py-1.5 rounded-lg border border-cyan-400/40 text-xs text-cyan-200 hover:bg-cyan-500/15 whitespace-nowrap"
            >
              Close
            </button>
          </div>
        </section>
      )}

      {/* Metro-Map Roadmap Courses Catalog */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {visibleCourses.map((course) => {
          const owned = unlockedCourseIds.includes(course.id);
          const finalPrice = getCoursePriceInr(course.priceInr, plan);
          const isAligned =
            course.domain === primaryRole?.domain || course.domain === secondaryRole?.domain;
          const completedInCourse = course.stations.filter((st) =>
            completedStationIds.includes(st.id),
          ).length;

          return (
            <TiltCard
              key={course.id}
              className={`flex flex-col justify-between ${
                isAligned ? 'border-indigo-400/35' : ''
              }`}
            >
              {/* Visual Header Banner */}
              <div className="relative h-44 w-full overflow-hidden border-b border-white/[0.08] bg-[#111622]">
                {course.bannerImage ? (
                  <img
                    src={course.bannerImage}
                    alt={course.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-slate-900 to-slate-800" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D111A] via-[#0D111A]/40 to-transparent" />
                <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-300">
                      <span className={course.domain === 'tech' ? 'text-indigo-300' : 'text-emerald-300'}>
                        {course.domain === 'tech' ? 'Tech Roadmap' : 'Non-Tech Roadmap'}
                      </span>
                      <span className="mx-1.5 text-slate-500">·</span>
                      <span className="font-mono-num">{course.durationWeeks} weeks</span>
                      {course.domain === primaryRole?.domain && (
                        <>
                          <span className="mx-1.5 text-slate-500">·</span>
                          <span className="text-cyan-300 font-medium">Matches Primary Track</span>
                        </>
                      )}
                    </p>
                    <h3 className="text-lg font-bold text-slate-50 mt-0.5">{course.title}</h3>
                  </div>
                </div>
              </div>

              {/* Metro-Map Station Timeline */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <p className="text-xs text-slate-400 leading-relaxed">{course.subtitle}</p>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Map className="w-3.5 h-3.5 text-cyan-300" />
                        Interactive Metro-Map Stations
                      </span>
                      <span className="font-mono-num text-[11px] text-emerald-300">
                        {completedInCourse}/{course.stations.length} completed
                      </span>
                    </div>

                    <div className="relative pl-5 space-y-3 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-white/15">
                      {course.stations.map((st) => {
                        const unlockedStation = owned || st.freePreview;
                        const isDone = completedStationIds.includes(st.id);
                        return (
                          <div key={st.id} className="relative flex items-start justify-between gap-3">
                            <span
                              className={`absolute -left-5 top-1 w-3.5 h-3.5 rounded-full border-2 ${
                                isDone
                                  ? 'bg-emerald-400 border-emerald-200'
                                  : owned
                                    ? 'bg-cyan-400 border-cyan-200'
                                    : st.freePreview
                                      ? 'bg-indigo-500 border-indigo-300'
                                      : 'bg-[#07090E] border-slate-600'
                              }`}
                            />
                            <div className="min-w-0">
                              <p
                                className={`text-xs font-medium ${
                                  isDone ? 'text-slate-400 line-through' : 'text-slate-200'
                                }`}
                              >
                                <span className="font-mono-num text-slate-400 mr-1.5">{st.week}</span>
                                {st.title}
                              </p>
                              <p className="text-[11px] text-slate-400">{st.deliverable}</p>
                            </div>
                            {unlockedStation ? (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onToggleStation(st.id)}
                                  aria-label={`Mark ${st.title} ${isDone ? 'incomplete' : 'complete'}`}
                                  className="text-slate-400 hover:text-emerald-300 transition-colors"
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                  ) : (
                                    <Circle className="w-4 h-4" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewStation({
                                      courseTitle: course.title,
                                      stationId: st.id,
                                      stationTitle: st.title,
                                      deliverable: st.deliverable,
                                    })
                                  }
                                  className="text-[11px] text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
                                >
                                  {owned ? 'Open' : 'Free Preview'}
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                                Enrolled Only
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Outcomes & Pricing CTA */}
                <div className="border-t border-white/[0.08] pt-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-bold font-mono-num text-slate-50">
                        ₹{finalPrice.toLocaleString('en-IN')}
                      </span>
                      {isPro && (
                        <span className="text-xs font-mono-num text-slate-500 line-through">
                          ₹{course.priceInr.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-emerald-300">
                      {isPro ? '25% Pro member discount applied' : 'Pro members save 25%'}
                    </p>
                  </div>

                  {owned ? (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      Enrolled & Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onBuyCourse(course, finalPrice)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Enroll via UPI · ₹{finalPrice.toLocaleString('en-IN')}
                    </button>
                  )}
                </div>
              </div>
            </TiltCard>
          );
        })}
      </section>

      {/* Value Checklist */}
      <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-6">
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-4 h-4 text-emerald-400" />
            Lifetime syllabus access
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-4 h-4 text-emerald-400" />
            Verified capstone certificate for university placements
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-4 h-4 text-emerald-400" />
            Instant UPI & student card checkout
          </span>
        </div>
      </section>
    </div>
  );
}
