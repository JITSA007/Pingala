import type {
  AssessmentQuestion,
  CareerRole,
  DailyPlanItem,
  DomainTrack,
  JobListing,
  MockInterviewBooking,
  MockInterviewEvaluation,
  NavSection,
  ResumeAuditResult,
  SkillNode,
  SubscriptionPlan,
} from '../types/pingal';

export interface ReadinessBreakdown {
  overall: number;
  atsWeight: number;
  skillWeight: number;
  planWeight: number;
  interviewWeight: number;
  band: 'Developing' | 'Placement Ready' | 'Top 10% Cohort';
}

export interface EntitlementSummary {
  maxResumeScans: number | 'unlimited';
  canScanResume: boolean;
  scansRemaining: number | 'unlimited';
  maxActiveWeeklySkills: number | 'unlimited';
  canBookMockInterview: boolean;
  nextMockIsFree: boolean;
  nextMockPriceInr: number;
  courseDiscountPercent: number;
  expertHelpUnlocked: boolean;
  dedicatedMentorUnlocked: boolean;
  fullLanguageStudioUnlocked: boolean;
}

export interface NextMilestoneRecommendation {
  title: string;
  description: string;
  actionLabel: string;
  targetNav: NavSection;
  targetSkillId?: string;
}

/**
 * Computes the 0-100 Placement Readiness Index from ATS score, verified skills,
 * daily plan completion, and completed mock interviews.
 */
export function computePlacementReadiness(params: {
  atsScore: number;
  skills: SkillNode[];
  completedDayCount: number;
  totalDayCount: number;
  completedMockScores: number[];
}): ReadinessBreakdown {
  const clampedAts = Math.max(0, Math.min(100, params.atsScore));
  const atsWeight = Math.round(clampedAts * 0.25);

  const verifiedOrStrong = params.skills.filter((s) => s.score > 0);
  const avgSkill =
    verifiedOrStrong.length > 0
      ? verifiedOrStrong.reduce((acc, s) => acc + Math.max(0, Math.min(100, s.score)), 0) /
        verifiedOrStrong.length
      : 0;
  const skillWeight = Math.round(avgSkill * 0.4);

  const planRatio =
    params.totalDayCount > 0
      ? Math.max(0, Math.min(1, params.completedDayCount / params.totalDayCount))
      : 0;
  const planWeight = Math.round(planRatio * 100 * 0.15);

  const avgMock =
    params.completedMockScores.length > 0
      ? params.completedMockScores.reduce((a, b) => a + Math.max(0, Math.min(100, b)), 0) /
        params.completedMockScores.length
      : 0;
  const interviewWeight = Math.round(avgMock * 0.2);

  const overall = Math.max(
    0,
    Math.min(100, atsWeight + skillWeight + planWeight + interviewWeight),
  );

  const band: ReadinessBreakdown['band'] =
    overall >= 82 ? 'Top 10% Cohort' : overall >= 62 ? 'Placement Ready' : 'Developing';

  return {
    overall,
    atsWeight,
    skillWeight,
    planWeight,
    interviewWeight,
    band,
  };
}

/**
 * Resolves whether the student's selected primary + secondary career profiles
 * represent a Tech, Non-Tech, or Hybrid track.
 */
export function resolveDomainTrack(
  primaryRole: CareerRole | undefined,
  secondaryRole: CareerRole | undefined,
): DomainTrack {
  if (!primaryRole && !secondaryRole) return 'tech';
  if (primaryRole && !secondaryRole) return primaryRole.domain;
  if (!primaryRole && secondaryRole) return secondaryRole.domain;
  if (primaryRole!.domain === secondaryRole!.domain) return primaryRole!.domain;
  return 'hybrid';
}

/**
 * Evaluates student monetization entitlements for Free vs Pro plans and à-la-carte passes.
 */
export function evaluateEntitlements(params: {
  plan: SubscriptionPlan;
  scansUsed: number;
  mockInterviewsCompleted: number;
  mockInterviewCredits: number;
  freeMockClaimed?: boolean;
  baseMockPriceInr?: number;
}): EntitlementSummary {
  const isPro = params.plan === 'pro';
  const basePrice = params.baseMockPriceInr ?? 399;

  const maxResumeScans: number | 'unlimited' = isPro ? 'unlimited' : 2;
  const scansRemaining: number | 'unlimited' = isPro
    ? 'unlimited'
    : Math.max(0, 2 - params.scansUsed);
  const canScanResume = isPro || params.scansUsed < 2;

  const nextMockIsFree = params.mockInterviewsCompleted === 0 && !params.freeMockClaimed;
  const hasCredit = params.mockInterviewCredits > 0;
  const canBookMockInterview = nextMockIsFree || hasCredit;

  // Pro members get 40% off extra sessions beyond included credits
  const nextMockPriceInr = nextMockIsFree
    ? 0
    : isPro
      ? Math.round(basePrice * 0.6)
      : basePrice;

  return {
    maxResumeScans,
    canScanResume,
    scansRemaining,
    maxActiveWeeklySkills: isPro ? 'unlimited' : 1,
    canBookMockInterview,
    nextMockIsFree,
    nextMockPriceInr,
    courseDiscountPercent: isPro ? 25 : 0,
    expertHelpUnlocked: isPro,
    dedicatedMentorUnlocked: isPro,
    fullLanguageStudioUnlocked: isPro,
  };
}

/**
 * Computes discounted INR course price given subscription tier.
 */
export function getCoursePriceInr(basePriceInr: number, plan: SubscriptionPlan): number {
  if (plan === 'pro') {
    return Math.round(basePriceInr * 0.75);
  }
  return basePriceInr;
}

/**
 * Grades a completed Skill Verification Test and assigns a verified badge tier
 * plus strong/weak concept breakdowns.
 */
export function gradeSkillAssessment(
  questions: AssessmentQuestion[],
  selectedAnswers: Record<string, number>,
): {
  score: number;
  correctCount: number;
  totalCount: number;
  tier: 'Foundational' | 'Industry Ready' | 'Distinction';
  strongConcepts: string[];
  weakConcepts: string[];
} {
  if (questions.length === 0) {
    return {
      score: 0,
      correctCount: 0,
      totalCount: 0,
      tier: 'Foundational',
      strongConcepts: [],
      weakConcepts: [],
    };
  }

  let correctCount = 0;
  const strongConcepts: string[] = [];
  const weakConcepts: string[] = [];

  for (const q of questions) {
    const picked = selectedAnswers[q.id];
    if (picked === q.correctIndex) {
      correctCount += 1;
      if (!strongConcepts.includes(q.concept)) {
        strongConcepts.push(q.concept);
      }
    } else if (!weakConcepts.includes(q.concept)) {
      weakConcepts.push(q.concept);
    }
  }

  const score = Math.round((correctCount / questions.length) * 100);
  const tier: 'Foundational' | 'Industry Ready' | 'Distinction' =
    score >= 85 ? 'Distinction' : score >= 65 ? 'Industry Ready' : 'Foundational';

  return {
    score,
    correctCount,
    totalCount: questions.length,
    tier,
    strongConcepts,
    weakConcepts,
  };
}

/**
 * Validates raw resume text before submitting to the server AI audit route.
 */
export function validateResumeInput(text: string): { valid: boolean; error?: string } {
  const trimmed = text.trim();
  if (trimmed.length < 40) {
    return {
      valid: false,
      error: 'Please upload a PDF/DOCX resume or paste at least 40 characters of resume text.',
    };
  }
  if (trimmed.length > 30000) {
    return {
      valid: false,
      error: 'Resume text exceeds the 30,000-character limit. Please trim extra pages.',
    };
  }
  return { valid: true };
}

/**
 * Matches a free-text skill label from an AI resume audit to a canonical Pingal skill ID.
 */
export function matchSkillNameToCanonicalId(skillName: string): string | null {
  const lower = skillName.toLowerCase();
  if (/react|typescript|javascript|frontend|node|express|next|full[\s-]?stack|web/.test(lower)) {
    return 'sk-ts-react';
  }
  if (/dsa|algorithm|data structure|leetcode|competitive|c\+\+|java\b|python\b/.test(lower)) {
    return 'sk-dsa';
  }
  if (/system design|distributed|redis|caching|architecture|microservice|scalab|api/.test(lower)) {
    return 'sk-sysdesign';
  }
  if (/sql|postgres|analytics|excel|power bi|tableau|pandas|data|cohort|statistics|a\/b|experiment/.test(lower)) {
    return 'sk-sql';
  }
  if (/product|prd|case|consult|strategy|mece|guesstimate|funnel|growth|marketing|finance|dcf|operations|root[\s-]?cause/.test(lower)) {
    return 'sk-pm-case';
  }
  if (/cloud|aws|gcp|azure|docker|kubernetes|ci\/cd|devops|security|linux|terraform/.test(lower)) {
    return 'sk-cloud';
  }
  return null;
}

/**
 * Synchronizes the student's Skill Constellation nodes directly with a new AI Resume Audit
 * so Step 1 immediately updates Steps 2, 3, 4, and 8.
 */
export function syncSkillsFromResumeAudit(
  existingSkills: SkillNode[],
  audit: ResumeAuditResult,
): SkillNode[] {
  const strongIds = new Set(
    audit.strongSkills.map(matchSkillNameToCanonicalId).filter((id): id is string => Boolean(id)),
  );
  const verifyIds = new Set(
    audit.verifySkills.map(matchSkillNameToCanonicalId).filter((id): id is string => Boolean(id)),
  );
  const missingIds = new Set(
    audit.missingSkills.map(matchSkillNameToCanonicalId).filter((id): id is string => Boolean(id)),
  );

  return existingSkills.map((sk) => {
    // Never downgrade a skill the student already passed via live verification test
    const alreadyVerifiedByTest = sk.status === 'verified' && sk.weeklyScores.length >= 4;

    if (strongIds.has(sk.id)) {
      const boosted = Math.max(sk.score, Math.min(92, Math.max(76, audit.atsScore + 4)));
      return {
        ...sk,
        status: alreadyVerifiedByTest ? 'verified' : 'strong',
        score: boosted,
        tier: boosted >= 85 ? 'Distinction' : 'Industry Ready',
        weeklyScores: [...sk.weeklyScores.slice(-3), boosted],
      };
    }

    if (verifyIds.has(sk.id)) {
      const baseline = alreadyVerifiedByTest ? sk.score : Math.max(58, Math.min(72, sk.score));
      return {
        ...sk,
        status: alreadyVerifiedByTest ? 'verified' : 'needs-verification',
        score: baseline,
        tier: baseline >= 65 ? 'Industry Ready' : 'Foundational',
      };
    }

    if (missingIds.has(sk.id) && !alreadyVerifiedByTest) {
      const gapScore = Math.min(sk.score, 46);
      return {
        ...sk,
        status: 'missing',
        score: gapScore,
        tier: 'Foundational',
      };
    }

    return sk;
  });
}

/**
 * Dynamically ranks and scores all Career Roles against the student's actual Resume Audit
 * and verified skills. Returns 0% match when no resume audit or verified skill data exists yet.
 */
export function computeDynamicRoleMatches(
  roles: CareerRole[],
  audit: ResumeAuditResult | null,
  skills: SkillNode[],
): CareerRole[] {
  const hasAnyVerifiedSkill = skills.some((s) => s.score > 0);
  if (!audit && !hasAnyVerifiedSkill) {
    return roles.map((role) => ({ ...role, matchScore: 0 }));
  }

  const topIndexMap = new Map<string, number>();
  (audit?.topRoleIds ?? []).forEach((id, idx) => topIndexMap.set(id, idx));

  const auditTerms = audit
    ? [...audit.strongSkills, ...audit.verifySkills].map((s) => s.toLowerCase())
    : [];
  const skillById = new Map(skills.map((s) => [s.id, s]));

  return roles
    .map((role) => {
      let score = audit ? 54 : 40;

      // Boost from Gemini's ranked topRoleIds
      const aiRank = topIndexMap.get(role.id);
      if (aiRank !== undefined) {
        score += Math.max(12, 28 - aiRank * 4);
      }

      // Boost from overlapping core skills with audited resume & verified skill nodes
      let skillOverlapPoints = 0;
      for (const req of role.coreSkills) {
        const reqLower = req.toLowerCase();
        const canonicalId = matchSkillNameToCanonicalId(req);
        const node = canonicalId ? skillById.get(canonicalId) : undefined;

        if (node && node.score >= 70) {
          skillOverlapPoints += 5;
        } else if (
          auditTerms.some((t) => reqLower.includes(t) || t.includes(reqLower.split(' ')[0]))
        ) {
          skillOverlapPoints += 3;
        }
      }
      score += Math.min(20, skillOverlapPoints);

      // Gentle ATS calibration when an audit exists
      if (audit) {
        score += Math.round((audit.atsScore - 70) * 0.15);
      }

      return {
        ...role,
        matchScore: Math.max(35, Math.min(98, Math.round(score))),
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * Dynamically computes job match % from the student's target roles, verified skills, and readiness.
 */
export function computeDynamicJobMatches(
  jobs: JobListing[],
  primaryRole: CareerRole | undefined,
  secondaryRole: CareerRole | undefined,
  skills: SkillNode[],
  readinessOverall: number,
): JobListing[] {
  const track = resolveDomainTrack(primaryRole, secondaryRole);
  const skillById = new Map(skills.map((s) => [s.id, s]));
  const hasProgress = readinessOverall > 0 || skills.some((s) => s.score > 0);

  return jobs
    .filter((job) => track === 'hybrid' || job.domain === track)
    .map((job) => {
      if (!hasProgress) {
        return { ...job, matchPercent: 0 };
      }

      let match = 58;

      if (primaryRole && job.domain === primaryRole.domain) match += 14;
      else if (secondaryRole && job.domain === secondaryRole.domain) match += 9;

      let reqMatched = 0;
      for (const req of job.skillsRequired) {
        const cid = matchSkillNameToCanonicalId(req);
        const node = cid ? skillById.get(cid) : undefined;
        if (node) {
          if (node.score >= 75) reqMatched += 1;
          else if (node.score >= 60) reqMatched += 0.6;
        }
      }
      const ratio = job.skillsRequired.length > 0 ? reqMatched / job.skillsRequired.length : 0.5;
      match += Math.round(ratio * 20);

      if (readinessOverall >= job.minReadiness) {
        match += 6;
      } else {
        match -= Math.min(8, Math.round((job.minReadiness - readinessOverall) * 0.25));
      }

      return {
        ...job,
        matchPercent: Math.max(45, Math.min(98, Math.round(match))),
      };
    })
    .sort((a, b) => b.matchPercent - a.matchPercent);
}

/**
 * Merges expert post-interview resume annotations directly back into the student's
 * Resume Diagnostic audit so Step 6 closes the loop with Step 1.
 */
export function mergeInterviewAnnotationsIntoAudit(
  audit: ResumeAuditResult | null,
  interviewerName: string,
  evaluation: MockInterviewEvaluation,
): ResumeAuditResult {
  const existingIssues = new Set((audit?.suggestions ?? []).map((s) => s.issue.toLowerCase()));
  const newSuggestions = evaluation.resumeAnnotations
    .filter((ann) => !existingIssues.has(ann.finding.toLowerCase()))
    .map((ann, idx) => ({
      id: `mock-ann-${Date.now()}-${idx}`,
      section: `${ann.section} (Mock Feedback · ${interviewerName})`,
      severity: 'high' as const,
      issue: ann.finding,
      rewrite: ann.recommendedEdit,
      impactNote: '+4 Interview-Verified ATS Lift',
    }));

  if (!audit) {
    return {
      id: `audit-mock-${Date.now()}`,
      fileName: `Interview_Review_${interviewerName.replace(/\s+/g, '_')}.txt`,
      auditedAt: new Date().toISOString().slice(0, 10),
      atsScore: Math.min(95, Math.max(55, evaluation.overallScore)),
      formattingScore: 75,
      impactMetricsScore: Math.min(95, Math.max(50, evaluation.domainDepth)),
      actionVerbsScore: Math.min(95, Math.max(50, evaluation.communication)),
      completenessScore: 72,
      summary: evaluation.performanceSummary,
      strongSkills: [],
      verifySkills: [],
      missingSkills: [],
      suggestions: newSuggestions,
      topRoleIds: [],
      source: 'gemini',
    };
  }

  const atsLift = newSuggestions.length > 0 ? Math.min(6, newSuggestions.length * 2) : 2;
  return {
    ...audit,
    atsScore: Math.min(98, audit.atsScore + atsLift),
    impactMetricsScore: Math.min(98, audit.impactMetricsScore + atsLift),
    suggestions: [...newSuggestions, ...audit.suggestions].slice(0, 8),
  };
}

/**
 * Appends a targeted daily drill for a missing skill or weak concept into the student's
 * 30-day plan without duplicating existing items.
 */
export function addSkillDrillToPlan(
  currentPlan: DailyPlanItem[],
  skillLabel: string,
  domain: 'tech' | 'non-tech' = 'tech',
): { items: DailyPlanItem[]; added: boolean } {
  const normalized = skillLabel.trim().toLowerCase();
  const exists = currentPlan.some(
    (item) =>
      item.skillTarget.toLowerCase() === normalized ||
      item.title.toLowerCase().includes(normalized),
  );
  if (exists) {
    return { items: currentPlan, added: false };
  }
  const maxDay = currentPlan.reduce((m, item) => Math.max(m, item.day), 0);
  const nextItem: DailyPlanItem = {
    id: `custom-gap-${normalized.replace(/[^a-z0-9]+/g, '-').slice(0, 32)}-${Date.now()}`,
    day: Math.min(35, maxDay + 1),
    phase: 'Targeted Gap Closure',
    title: `Close Resume & Test Gap: ${skillLabel}`,
    skillTarget: skillLabel,
    domain,
    durationMinutes: 40,
    drillPrompt: `Complete 1 hands-on drill and 1 timed verification scenario targeting "${skillLabel}" to lift your Placement Readiness Index.`,
    resourceLabel: 'Skill Verification Arena',
  };
  return {
    items: [...currentPlan, nextItem],
    added: true,
  };
}

/**
 * Computes the single clearest next placement milestone based on real workspace state.
 */
export function getNextRecommendedMilestone(params: {
  hasAudit: boolean;
  skills: SkillNode[];
  mockBookings: MockInterviewBooking[];
  appliedJobIds: string[];
  completedDayIds: string[];
}): NextMilestoneRecommendation {
  if (!params.hasAudit) {
    return {
      title: 'Upload & Audit Your Resume',
      description: 'Upload your PDF or DOCX resume to unlock personalized ATS scoring, role matches, and skill gaps.',
      actionLabel: 'Audit Resume',
      targetNav: 'onboarding',
    };
  }

  const unverifiedSkill = params.skills
    .filter((s) => s.status !== 'verified')
    .sort((a, b) => a.score - b.score)[0];

  if (unverifiedSkill) {
    return {
      title: `Verify ${unverifiedSkill.name}${unverifiedSkill.score > 0 ? ` (${unverifiedSkill.score}/100)` : ''}`,
      description: 'Complete a timed verification test to earn your verified competency badge.',
      actionLabel: `Test ${unverifiedSkill.name.split(' ')[0]}`,
      targetNav: 'skills',
      targetSkillId: unverifiedSkill.id,
    };
  }

  const hasMock = params.mockBookings.length > 0;
  if (!hasMock) {
    return {
      title: 'Book your 1st FREE Live Mock Interview',
      description: 'Rehearse project defense with a hiring manager and earn a dual scorecard.',
      actionLabel: 'Book Free Mock',
      targetNav: 'interviews',
    };
  }

  const scheduledMock = params.mockBookings.find((b) => b.status === 'scheduled');
  if (scheduledMock) {
    return {
      title: `Complete Mock with ${scheduledMock.interviewerName}`,
      description: `Submit your project defense notes for ${scheduledMock.slotLabel} to unlock your dual scorecard.`,
      actionLabel: 'Open Mock Room',
      targetNav: 'interviews',
    };
  }

  if (params.completedDayIds.length < 5) {
    return {
      title: 'Complete your next 30-Day Plan milestone',
      description: 'Finish one focused daily drill to raise your Placement Readiness Index.',
      actionLabel: 'Open 30-Day Plan',
      targetNav: 'skills',
    };
  }

  return {
    title:
      params.appliedJobIds.length < 3
        ? 'Apply to top-matched campus openings'
        : 'Export your Placement Portfolio Report',
    description:
      params.appliedJobIds.length < 3
        ? 'Your readiness index qualifies you for curated Tech & Non-Tech roles below.'
        : 'Download your verified scorecard and review analytics before campus Day-0.',
    actionLabel: params.appliedJobIds.length < 3 ? 'Browse Jobs' : 'View Analytics',
    targetNav: params.appliedJobIds.length < 3 ? 'dashboard' : 'analytics',
  };
}

/**
 * Generates an exportable University Placement Portfolio Report in clean Markdown/Text format.
 */
export function buildPlacementPortfolioReport(params: {
  displayName: string;
  college: string;
  degree: string;
  graduationYear: number;
  primaryRole: CareerRole | undefined;
  secondaryRole: CareerRole | undefined;
  readiness: ReadinessBreakdown;
  audit: ResumeAuditResult | null;
  skills: SkillNode[];
  completedDays: number;
  appliedJobsCount: number;
  completedMocksCount: number;
  completedDrillsCount?: number;
  completedStationsCount?: number;
}): string {
  const verifiedLines = params.skills
    .map(
      (s) =>
        `- ${s.name} (${s.domain === 'tech' ? 'Tech' : 'Non-Tech'}): ${s.score > 0 ? `${s.score}/100 [${s.tier ?? s.status}]` : 'Not verified yet'}`,
    )
    .join('\n');

  return [
    `PINGAL (पिंगल) — UNIVERSITY PLACEMENT PORTFOLIO REPORT`,
    `======================================================`,
    `Candidate: ${params.displayName}`,
    `Institution: ${params.college || 'Not specified'} · ${params.degree || 'Not specified'} (Class of ${params.graduationYear})`,
    `Target Roles: ${params.primaryRole?.title ?? 'Software Engineer'} (Primary) / ${params.secondaryRole?.title ?? 'Product Analyst'} (Secondary)`,
    ``,
    `PLACEMENT READINESS INDEX: ${params.readiness.overall}/100 (${params.readiness.band})`,
    `- Resume ATS Alignment: ${params.audit ? `${params.audit.atsScore}/100` : 'Not audited yet'}`,
    `- Verified Skill Competency: ${params.readiness.skillWeight}/40 pts`,
    `- 30-Day Improvement Plan Completed: ${params.completedDays} milestones`,
    `- Live Expert Mock Interviews Completed: ${params.completedMocksCount}`,
    `- Active Applications Tracked: ${params.appliedJobsCount}`,
    `- Roadmap Stations Completed: ${params.completedStationsCount ?? 0}`,
    `- Global Language Drills Mastered: ${params.completedDrillsCount ?? 0}`,
    ``,
    `VERIFIED SKILL SCORECARD`,
    verifiedLines,
    ``,
    `RESUME DIAGNOSTIC SUMMARY`,
    params.audit?.summary ?? 'No resume uploaded and audited yet.',
  ].join('\n');
}
