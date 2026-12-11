export type DomainTrack = 'tech' | 'non-tech' | 'hybrid';

export type SubscriptionPlan = 'free' | 'pro';
export type BillingCycle = 'none' | 'monthly' | 'semester';

export type NavSection =
  | 'onboarding'
  | 'roles'
  | 'dashboard'
  | 'skills'
  | 'roadmaps'
  | 'interviews'
  | 'languages'
  | 'analytics'
  | 'settings';

export interface ResumeSuggestion {
  id: string;
  section: string;
  severity: 'high' | 'medium' | 'low';
  issue: string;
  rewrite: string;
  impactNote: string;
}

export interface ResumeAuditResult {
  id: string;
  fileName: string;
  auditedAt: string;
  atsScore: number;
  formattingScore: number;
  impactMetricsScore: number;
  actionVerbsScore: number;
  completenessScore: number;
  summary: string;
  strongSkills: string[];
  verifySkills: string[];
  missingSkills: string[];
  suggestions: ResumeSuggestion[];
  topRoleIds: string[];
  source: 'gemini';
}

export interface CareerRole {
  id: string;
  title: string;
  domain: 'tech' | 'non-tech';
  category: string;
  salaryRangeLpa: string;
  minLpa: number;
  maxLpa: number;
  demandLevel: 'Very High' | 'High' | 'Growing';
  matchScore: number;
  hiringHubs: string[];
  coreSkills: string[];
  keyCompanies: string[];
  summary: string;
}

export interface StudyResource {
  id: string;
  title: string;
  domain: 'tech' | 'non-tech';
  category: string;
  duration: string;
  level: 'Core' | 'Interview Ready' | 'Advanced';
  isPro?: boolean;
  summary: string;
  checklist: string[];
  codeOrFrameworkSnippet: string;
}

export interface JobListing {
  id: string;
  company: string;
  roleTitle: string;
  domain: 'tech' | 'non-tech';
  type: 'Full-Time' | 'Internship' | 'PPO Track';
  location: string;
  ctcLpa: string;
  minReadiness: number;
  matchPercent: number;
  deadline: string;
  skillsRequired: string[];
  companyInsight: string;
  hiringProcess: string[];
  applicationChecklist: string[];
  isPriorityAlert?: boolean;
}

export interface SkillNode {
  id: string;
  name: string;
  domain: 'tech' | 'non-tech';
  status: 'strong' | 'needs-verification' | 'missing' | 'verified';
  score: number;
  weeklyScores: number[];
  tier?: 'Foundational' | 'Industry Ready' | 'Distinction';
  weakConcepts: string[];
  strongConcepts: string[];
  isTrackedWeekly: boolean;
}

export interface AssessmentQuestion {
  id: string;
  type: 'mcq' | 'scenario' | 'code' | 'case';
  prompt: string;
  context?: string;
  codeTemplate?: string;
  options: string[];
  correctIndex: number;
  concept: string;
  explanation: string;
}

export interface SkillTestDefinition {
  id: string;
  skillId: string;
  skillName: string;
  domain: 'tech' | 'non-tech';
  durationMinutes: number;
  formatLabel: string;
  questions: AssessmentQuestion[];
}

export interface DailyPlanItem {
  id: string;
  day: number;
  phase: string;
  title: string;
  skillTarget: string;
  domain: 'tech' | 'non-tech';
  durationMinutes: number;
  drillPrompt: string;
  resourceLabel: string;
  isProAdaptive?: boolean;
}

export interface RoadmapStation {
  id: string;
  week: string;
  title: string;
  deliverable: string;
  freePreview?: boolean;
}

export interface RoadmapCourse {
  id: string;
  title: string;
  subtitle: string;
  domain: 'tech' | 'non-tech';
  durationWeeks: number;
  priceInr: number;
  bannerImage?: string;
  accentHex: string;
  outcomes: string[];
  stations: RoadmapStation[];
}

export interface MentorProfile {
  id: string;
  name: string;
  role: string;
  company: string;
  domain: 'tech' | 'non-tech';
  experienceYears: number;
  college: string;
  avatar: string;
  specialties: string[];
  rating: number;
  sessionsCompleted: number;
  singleSessionInr: number;
  availableSlots: string[];
  bio: string;
}

export interface MockInterviewEvaluation {
  overallScore: number;
  communication: number;
  domainDepth: number;
  problemSolving: number;
  bodyLanguage: number;
  starClarity: number;
  performanceSummary: string;
  resumeAnnotations: {
    section: string;
    finding: string;
    recommendedEdit: string;
  }[];
}

export interface MockInterviewBooking {
  id: string;
  interviewerId: string;
  interviewerName: string;
  interviewerRole: string;
  domain: 'tech' | 'non-tech';
  slotLabel: string;
  status: 'scheduled' | 'completed';
  isFreeFirst: boolean;
  bookedAt: string;
  evaluation?: MockInterviewEvaluation;
}

export interface LanguageDrill {
  id: string;
  phrase: string;
  transliteration?: string;
  meaning: string;
  workplaceContext: string;
  etiquetteTip: string;
  isPro?: boolean;
}

export interface LanguageTrack {
  id: string;
  language: string;
  nativeName: string;
  certification: string;
  targetMarkets: string[];
  globeCoords: { lat: number; lon: number; hub: string }[];
  salaryPremium: string;
  levelLabel: string;
  drills: LanguageDrill[];
}

export interface ModuleVisibility {
  languageStudio: boolean;
  courseMarketplace: boolean;
  studyVault: boolean;
  jobFeed: boolean;
  mockInterviews: boolean;
  analytics: boolean;
}

export interface StudentWorkspaceState {
  displayName: string;
  college: string;
  degree: string;
  graduationYear: number;
  onboardingComplete: boolean;
  primaryRoleId: string;
  secondaryRoleId: string;
  plan: SubscriptionPlan;
  planCycle: BillingCycle;
  scansUsed: number;
  mockInterviewsCompleted: number;
  mockInterviewCredits: number;
  streakDays: number;
  assignedMentorId: string;
  unlockedCourseIds: string[];
  completedStationIds: string[];
  completedDayIds: string[];
  completedDrillIds: string[];
  appliedJobIds: string[];
  appliedMockAnnotationBookingIds: string[];
  moduleVisibility: ModuleVisibility;
  latestAudit: ResumeAuditResult | null;
  skills: SkillNode[];
  mockBookings: MockInterviewBooking[];
  customDailyPlan?: DailyPlanItem[];
}
