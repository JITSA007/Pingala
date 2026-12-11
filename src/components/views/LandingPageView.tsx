import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  FileSearch,
  Globe2,
  LogIn,
  Menu,
  ShieldCheck,
  Star,
  Video,
  X,
} from 'lucide-react';
import { ASSET_IMAGES, CAREER_ROLES, MENTORS } from '../../data/pingalData';
import type { NavSection, SubscriptionPlan } from '../../types/pingal';

interface LandingPageViewProps {
  isAuthenticated: boolean;
  userDisplayName: string | null;
  currentPlan: SubscriptionPlan;
  onRequestSignIn: (reason: string) => void;
  onEnterWorkspace: (section: NavSection) => void;
  onTargetRole: (roleId: string) => void;
  onBookMentor: (mentorId: string) => void;
  onOpenPricing: (context: string) => void;
}

const PROOF_METRICS = [
  {
    value: '8 Modules',
    label: 'Resume to Global Offer',
    detail: 'Unified diagnostic, verified tests, roadmaps & live mocks',
  },
  {
    value: '10 Tracks',
    label: 'Tech, Non-Tech & Hybrid',
    detail: 'SWE, AI/ML, PM, Consulting, Finance & Analytics',
  },
  {
    value: '₹0 First',
    label: 'Live Industry Mock',
    detail: '1st expert interview & dual scorecard 100% free',
  },
  {
    value: '5 Markets',
    label: 'Global Language Studio',
    detail: 'Goethe, JLPT, DELF, DELE & CEFR C1 drills',
  },
];

export function LandingPageView({
  isAuthenticated,
  userDisplayName,
  currentPlan,
  onRequestSignIn,
  onEnterWorkspace,
  onTargetRole,
  onBookMentor,
  onOpenPricing,
}: LandingPageViewProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [trackFilter, setTrackFilter] = useState<'all' | 'tech' | 'non-tech'>('all');

  // Validated Campus / University Placement Cell Inquiry Form
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactCollege, setContactCollege] = useState('');
  const [contactRole, setContactRole] = useState('Final-Year Student');
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const displayedRoles =
    trackFilter === 'all'
      ? CAREER_ROLES.slice(0, 6)
      : CAREER_ROLES.filter((r) => r.domain === trackFilter);

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = contactName.trim();
    const trimmedEmail = contactEmail.trim();
    const trimmedCollege = contactCollege.trim();

    if (trimmedName.length < 2) {
      setContactError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setContactError('Please enter a valid university or personal email address.');
      return;
    }
    if (trimmedCollege.length < 2) {
      setContactError('Please enter your university or college name.');
      return;
    }

    setContactError(null);
    setContactSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#07090E]/95">
        <div className="max-w-[1280px] mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single clean brand wordmark */}
          <a
            href="#top"
            className="inline-flex items-baseline gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-400 rounded-sm"
          >
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-50">
              Pingal
            </span>
            <span className="font-devanagari text-sm font-semibold text-cyan-300">पिंगल</span>
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Landing Page Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
          >
            <a
              href="#platform"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Platform
            </a>
            <a
              href="#tracks"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Tracks
            </a>
            <a
              href="#mentors"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Mentors
            </a>
            <a
              href="#pricing"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <a
              href="#campus"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Campus
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action (+ mobile menu trigger on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => onEnterWorkspace('onboarding')}
                className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
              >
                {userDisplayName ? `${userDisplayName.split(' ')[0]}’s Workspace` : 'Open Workspace'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onRequestSignIn(
                    'Sign in with your Google account to create your personal Pingal workspace and start auditing your resume.',
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              className="md:hidden p-2 rounded-lg text-slate-300 hover:bg-white/[0.06]"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileNavOpen && (
          <nav
            aria-label="Mobile Landing Navigation"
            className="md:hidden border-t border-white/[0.08] bg-[#0A0E17] px-4 py-3 flex flex-col gap-1 text-sm"
          >
            {[
              ['#platform', 'Platform'],
              ['#tracks', 'Tracks'],
              ['#mentors', 'Mentors'],
              ['#pricing', 'Pricing'],
              ['#campus', 'Campus'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileNavOpen(false)}
                className="py-2 px-2 rounded-md text-slate-300 hover:text-white hover:bg-white/[0.05]"
              >
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main id="top" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Section: Asymmetric 2-Column Editorial Split with HD Documentary Photography */}
        <section className="py-12 lg:py-16 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs sm:text-sm font-medium text-cyan-300">
                Indian University Career & Placement Ecosystem · Tech & Non-Tech
              </p>

              <h1
                className="font-display font-extrabold tracking-tight text-slate-50 leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.55rem)', textWrap: 'balance' }}
              >
                Bridge university academics to{' '}
                <span className="whitespace-nowrap">Tier-1</span> Indian & global hiring standards.
              </h1>

              <p className="text-base text-slate-400 max-w-xl leading-relaxed">
                Pingal audits your campus resume line by line, lets you target or override any
                Tech or Non-Tech role, verifies real skills through timed assessments, and connects
                you with practicing interviewers from Atlassian, Swiggy, Bain, and Google.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('onboarding')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  Audit Your Resume Free
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('dashboard')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/15 hover:border-cyan-400/50 text-sm font-medium text-slate-200 hover:text-cyan-200 transition-colors whitespace-nowrap"
                >
                  Open Command Center
                </button>
              </div>

              <p className="text-xs text-slate-400 pt-1">
                <span>2 free AI resume scans</span>
                <span className="mx-2 text-slate-600">·</span>
                <span>1st live expert mock interview free</span>
                <span className="mx-2 text-slate-600">·</span>
                <span>Private Google sign-in required</span>
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#0D111A] aspect-[16/10] shadow-2xl shadow-black/50">
                <img
                  src={ASSET_IMAGES.heroCampus}
                  alt="Indian university students preparing for campus placements together with laptops in a sunlit library atrium"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07090E]/70 via-transparent to-transparent pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Proof Strip Below Hero Split */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-y border-white/[0.08] py-6">
            {PROOF_METRICS.map((item) => (
              <div key={item.label} className="space-y-1 px-1">
                <p className="text-2xl font-bold font-mono-num text-slate-50">{item.value}</p>
                <p className="text-sm font-semibold text-cyan-300">{item.label}</p>
                <p className="text-xs text-slate-400">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: Platform Capabilities — Asymmetric Editorial Bento Grid with Real Photography */}
        <section id="platform" className="py-12 lg:py-16 space-y-8 scroll-mt-20">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-cyan-300">End-to-End Architecture</p>
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50"
              style={{ textWrap: 'balance' }}
            >
              Five connected engines built for campus placement season.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every diagnostic, timed assessment, daily drill, and mock interview feeds directly
              into your live 0–100 Placement Readiness Index once you sign in.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 01. Large Visual Feature Card */}
            <article className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#0D111A] overflow-hidden flex flex-col justify-between">
              <div className="h-52 w-full bg-[#111622] overflow-hidden border-b border-white/[0.07]">
                <img
                  src={ASSET_IMAGES.featureResume}
                  alt="Printed resume, fountain pen, notebook, and laptop on a sunlit walnut desk"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 lg:p-7 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono-num text-cyan-300">01. Dual AI Resume Audit</span>
                    <FileSearch className="w-4 h-4 text-indigo-400" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-50">
                    Line-by-line ATS scoring and instant skill-gap extraction
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Upload any PDF or DOCX resume to benchmark formatting, action verbs, and
                    quantified impact metrics against Indian product companies and global MNC
                    rubrics. Claimed skills sort cleanly into Strong, Needs Verification, and
                    Missing.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                  <span className="text-xs text-slate-400">
                    PDF & DOCX parser · Actionable bullet rewrites
                  </span>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('onboarding')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
                  >
                    Open Resume Diagnostic
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>

            {/* 02. Companion Card */}
            <article className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#0D111A] overflow-hidden flex flex-col justify-between">
              <div className="h-52 w-full bg-[#111622] overflow-hidden border-b border-white/[0.07]">
                <img
                  src={ASSET_IMAGES.roadmapData}
                  alt="Indian data analyst reviewing structured performance metrics on a clean desk monitor"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 lg:p-7 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono-num text-cyan-300">02. Manual Role Override</span>
                    <Compass className="w-4 h-4 text-emerald-400" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-50">
                    Full autonomy to pivot across degrees
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Review resume-matched tracks with fresher INR salary bands, or override freely
                    to target Product Management, Business Analytics, Consulting, or AI/ML
                    regardless of your university branch.
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                  <span className="text-xs text-slate-400">Tech · Non-Tech · Hybrid</span>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('roles')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
                  >
                    Explore Role Matcher
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>

            {/* 03. Skill Arena */}
            <article className="lg:col-span-4 rounded-xl border border-white/[0.08] bg-[#0D111A] overflow-hidden flex flex-col justify-between">
              <div className="h-40 w-full bg-[#111622] overflow-hidden border-b border-white/[0.07]">
                <img
                  src={ASSET_IMAGES.roadmapConsulting}
                  alt="Young Indian strategy analysts reviewing structured case materials in a modern Mumbai office"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num text-cyan-300">03. Verification Arena</span>
                    <ShieldCheck className="w-4 h-4 text-indigo-400" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-50">
                    Timed assessments & adaptive 30-day drills
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Prove resume claims through coding and business-case tests, earn verified
                    scorecards, and track weekly checkpoint curves.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('skills')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap self-start"
                >
                  Enter Skill Arena
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            {/* 04. Live Mock Interviews */}
            <article className="lg:col-span-4 rounded-xl border border-white/[0.08] bg-[#0D111A] overflow-hidden flex flex-col justify-between">
              <div className="h-40 w-full bg-[#111622] overflow-hidden border-b border-white/[0.07]">
                <img
                  src={ASSET_IMAGES.featureInterview}
                  alt="Indian graduate speaking during a one-on-one mock interview in a modern Bengaluru conference room"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num text-cyan-300">04. Live Expert Mocks</span>
                    <Video className="w-4 h-4 text-emerald-400" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-50">
                    First mock free + dual post-interview scorecard
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Receive structured interview scoring (STAR clarity, domain depth) plus expert
                    resume annotations based on how you defended your projects.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('interviews')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap self-start"
                >
                  Book 1st Free Mock
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            {/* 05. Global Language Studio */}
            <article className="lg:col-span-4 rounded-xl border border-white/[0.08] bg-[#0D111A] overflow-hidden flex flex-col justify-between">
              <div className="h-40 w-full bg-[#111622] overflow-hidden border-b border-white/[0.07]">
                <img
                  src={ASSET_IMAGES.featureGlobal}
                  alt="Modern international financial and technology business district skyline at golden hour"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num text-cyan-300">05. Global Studio</span>
                    <Globe2 className="w-4 h-4 text-cyan-300" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-50">
                    International hiring markets & language prep
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Prepare for Munich, Tokyo, Paris, Madrid, and London placements with audio
                    pronunciation drills and cultural etiquette—or hide it anytime in Settings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('languages')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap self-start"
                >
                  Open Language Studio
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* Section 3: Dual-Track Career Coverage (Tech & Non-Tech INR Benchmarks) */}
        <section id="tracks" className="py-12 lg:py-16 space-y-6 scroll-mt-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-cyan-300">Dual-Track Role Intelligence</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
                Built equally for Tech engineering and Non-Tech business placements.
              </h2>
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-[#0D111A] border border-white/[0.08] self-start">
              {(['all', 'tech', 'non-tech'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTrackFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    trackFilter === tab
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab === 'all' ? 'Featured Tracks' : tab === 'tech' ? 'Tech Roles' : 'Non-Tech Roles'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedRoles.map((role) => (
              <article
                key={role.id}
                className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <p className="text-xs text-slate-400">
                    <span className={role.domain === 'tech' ? 'text-indigo-300' : 'text-emerald-300'}>
                      {role.domain === 'tech' ? 'Tech' : 'Non-Tech'}
                    </span>
                    <span className="mx-1.5 text-slate-600">·</span>
                    <span>{role.category}</span>
                    <span className="mx-1.5 text-slate-600">·</span>
                    <span>{role.demandLevel} Demand</span>
                  </p>
                  <h3 className="text-base font-semibold text-slate-100">{role.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{role.summary}</p>
                </div>

                <div className="border-t border-white/[0.07] pt-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono-num font-semibold text-emerald-300">
                      {role.salaryRangeLpa}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {role.keyCompanies.slice(0, 3).join(' · ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTargetRole(role.id)}
                    className="text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
                  >
                    Target Track →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 4: Vetted Industry Mentors & Mock Panel */}
        <section id="mentors" className="py-12 lg:py-16 space-y-8 scroll-mt-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-cyan-300">Industry Interviewers & Mentors</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
                Practice directly with hiring managers across engineering, product, and consulting.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorkspace('roadmaps')}
              className="text-sm font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap self-start md:self-auto"
            >
              Explore Roadmaps & Mentors →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {MENTORS.map((mentor) => (
              <article
                key={mentor.id}
                className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-5 flex flex-col justify-between space-y-4 hover:border-indigo-400/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-900 border border-white/10 shrink-0">
                      <img
                        src={mentor.avatar}
                        alt={`${mentor.name}, ${mentor.role} at ${mentor.company}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-100 truncate">{mentor.name}</p>
                      <p className="text-xs text-cyan-300 truncate">{mentor.company}</p>
                      <p className="text-[11px] text-slate-400 truncate">{mentor.role}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{mentor.bio}</p>
                </div>
                <div className="flex items-center justify-between text-xs border-t border-white/[0.07] pt-3">
                  <span className="inline-flex items-center gap-1 font-mono-num text-amber-300">
                    <Star className="w-3.5 h-3.5 fill-amber-300" />
                    {mentor.rating.toFixed(1)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onBookMentor(mentor.id)}
                    className="font-medium text-indigo-300 hover:text-indigo-200 whitespace-nowrap"
                  >
                    Book Mock →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 5: Transparent Student-Friendly INR Pricing */}
        <section id="pricing" className="py-12 lg:py-16 space-y-8 scroll-mt-20">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-cyan-300">Student-Friendly INR Pricing</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
              Start free with your first live mock, upgrade only when you need Pro depth.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* Free Starter */}
            <article className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-400">For Getting Started</p>
                  <p className="text-3xl font-bold font-mono-num text-slate-50 mt-1">
                    ₹0 <span className="text-xs font-normal text-slate-400">forever</span>
                  </p>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  {[
                    '2 AI resume audits & ATS compatibility checks',
                    'Full Tech & Non-Tech role matcher with manual override',
                    'Command center, core Study Vault & Smart Job Feed',
                    '1st Live Expert Mock Interview 100% FREE',
                    '1 active weekly skill checkpoint tracker',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onEnterWorkspace('onboarding')}
                className="w-full py-2.5 px-4 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-100 transition-colors"
              >
                Start Free Diagnostic
              </button>
            </article>

            {/* Pingal Pro */}
            <article className="rounded-xl border border-indigo-400/50 bg-indigo-500/[0.06] p-6 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-cyan-300">
                    For Active Placement Season · Pingal Pro
                  </p>
                  <p className="text-3xl font-bold font-mono-num text-slate-50 mt-1">
                    ₹499 <span className="text-xs font-normal text-slate-400">/ month</span>
                  </p>
                  <p className="text-xs font-mono-num text-emerald-300 mt-1">
                    Or ₹1,499 / semester (Save 50%)
                  </p>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-200">
                  {[
                    'Unlimited AI resume scans & line-by-line bullet rewrites',
                    'Dedicated 1-on-1 personal industry mentor',
                    '2 free live mock interviews every month + 40% off extras',
                    'Unlimited simultaneous weekly skill trackers & AI plans',
                    'Unlimited "Feeling Confused?" priority expert doubt calls',
                    '25% off all roadmap courses + full CEFR/JLPT Language Studio',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onOpenPricing('Pingal Pro Student Membership')}
                className="w-full py-2.5 px-4 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
              >
                {currentPlan === 'pro' ? 'Pro Plan Active · Manage' : 'Upgrade to Pro'}
              </button>
            </article>

            {/* À La Carte */}
            <article className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-400">For Targeted Prep · À La Carte</p>
                  <p className="text-3xl font-bold font-mono-num text-slate-50 mt-1">
                    ₹299 <span className="text-xs font-normal text-slate-400">starting</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Pay only for what you need</p>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  {[
                    'Single Live Expert Mock Pass: ₹299 – ₹499 / session',
                    'Dual Post-Interview Scorecard + Resume Review included',
                    'Structured Roadmap Courses: ₹799 – ₹2,499 / course',
                    'Free preview station unlocked on every course',
                    'Transparent INR student pricing',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onEnterWorkspace('roadmaps')}
                className="w-full py-2.5 px-4 rounded-lg border border-white/15 hover:border-cyan-400/50 text-xs font-semibold text-slate-100 transition-colors"
              >
                Browse Courses & Mocks
              </button>
            </article>
          </div>
        </section>

        {/* Section 6: Campus Placement Cell & Student Cohort Onboarding Form */}
        <section id="campus" className="py-12 lg:py-16 scroll-mt-20">
          <div className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-medium text-cyan-300">
                University Placement Cells & Student Cohorts
              </p>
              <h2 className="text-2xl font-bold text-slate-50">
                Bring Pingal to your campus placement season.
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Request a college cohort walkthrough for Training & Placement Officers (TPOs) or
                reserve subsidized semester passes for your student club.
              </p>
              <p className="text-xs text-slate-400 pt-2">
                <span>Response within 24 hours</span>
                <span className="mx-2 text-slate-600">·</span>
                <span>Dedicated Tech & Non-Tech onboarding</span>
              </p>
            </div>

            <div className="lg:col-span-7">
              {contactSubmitted ? (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-6 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-300 text-sm font-semibold">
                    <CheckCircle2 className="w-5 h-5" />
                    Campus walkthrough request received
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Thank you, <span className="font-semibold">{contactName}</span>. Our campus
                    partnerships team will reach out to{' '}
                    <span className="font-mono-num text-cyan-200">{contactEmail}</span> for{' '}
                    {contactCollege} within one business day.
                  </p>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('onboarding')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
                  >
                    Sign In to Student Workspace
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="landing-name" className="block text-xs text-slate-300 mb-1.5">
                        Full Name
                      </label>
                      <input
                        id="landing-name"
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full rounded-lg border border-white/15 bg-[#07090E] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                      />
                    </div>
                    <div>
                      <label htmlFor="landing-email" className="block text-xs text-slate-300 mb-1.5">
                        University Email
                      </label>
                      <input
                        id="landing-email"
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="you@university.edu.in"
                        className="w-full rounded-lg border border-white/15 bg-[#07090E] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="landing-college" className="block text-xs text-slate-300 mb-1.5">
                        University / College
                      </label>
                      <input
                        id="landing-college"
                        type="text"
                        value={contactCollege}
                        onChange={(e) => setContactCollege(e.target.value)}
                        placeholder="Enter your college or university"
                        className="w-full rounded-lg border border-white/15 bg-[#07090E] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                      />
                    </div>
                    <div>
                      <label htmlFor="landing-role" className="block text-xs text-slate-300 mb-1.5">
                        Role
                      </label>
                      <select
                        id="landing-role"
                        value={contactRole}
                        onChange={(e) => setContactRole(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#07090E] px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-400"
                      >
                        <option value="Final-Year Student">Final-Year Student</option>
                        <option value="Pre-Final Year Student">Pre-Final Year Student</option>
                        <option value="Placement Cell Coordinator / TPO">
                          Placement Cell Coordinator / TPO
                        </option>
                        <option value="Postgraduate / MBA Candidate">
                          Postgraduate / MBA Candidate
                        </option>
                      </select>
                    </div>
                  </div>

                  {contactError && (
                    <p role="alert" className="text-xs text-rose-300">
                      {contactError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-slate-400">
                      Individual student accounts start free with Google Sign-In.
                    </span>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap"
                    >
                      Request Campus Walkthrough
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.08] mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-sm font-bold text-slate-100">Pingal</span>
            <span className="font-devanagari text-xs font-semibold text-cyan-300">पिंगल</span>
            <span className="text-slate-600">·</span>
            <span>University Career & Placement Ecosystem</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onEnterWorkspace('onboarding')}
              className="hover:text-slate-100 transition-colors"
            >
              Resume Diagnostic
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('dashboard')}
              className="hover:text-slate-100 transition-colors"
            >
              Command Center
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('interviews')}
              className="hover:text-slate-100 transition-colors"
            >
              Mock Interviews
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('languages')}
              className="hover:text-slate-100 transition-colors"
            >
              Language Studio
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
