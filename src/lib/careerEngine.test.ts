import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addSkillDrillToPlan,
  buildPlacementPortfolioReport,
  computeDynamicJobMatches,
  computeDynamicRoleMatches,
  computePlacementReadiness,
  evaluateEntitlements,
  getCoursePriceInr,
  getNextRecommendedMilestone,
  gradeSkillAssessment,
  matchSkillNameToCanonicalId,
  mergeInterviewAnnotationsIntoAudit,
  resolveDomainTrack,
  syncSkillsFromResumeAudit,
  validateResumeInput,
} from './careerEngine';
import type {
  AssessmentQuestion,
  CareerRole,
  DailyPlanItem,
  JobListing,
  MockInterviewEvaluation,
  ResumeAuditResult,
  SkillNode,
} from '../types/pingal';

const sampleTechRole: CareerRole = {
  id: 'swe-fullstack',
  title: 'Full-Stack Software Engineer',
  domain: 'tech',
  category: 'Software Engineering',
  salaryRangeLpa: '₹8 – ₹18 LPA',
  minLpa: 8,
  maxLpa: 18,
  demandLevel: 'Very High',
  matchScore: 88,
  hiringHubs: ['Bengaluru', 'Hyderabad'],
  coreSkills: ['TypeScript', 'System Design'],
  keyCompanies: ['Razorpay', 'Atlassian'],
  summary: 'Builds scalable distributed web services.',
};

const sampleNonTechRole: CareerRole = {
  id: 'apm-product',
  title: 'Associate Product Manager',
  domain: 'non-tech',
  category: 'Product Management',
  salaryRangeLpa: '₹10 – ₹22 LPA',
  minLpa: 10,
  maxLpa: 22,
  demandLevel: 'High',
  matchScore: 81,
  hiringHubs: ['Bengaluru', 'Mumbai'],
  coreSkills: ['Product Strategy', 'SQL Analytics'],
  keyCompanies: ['Swiggy', 'Flipkart'],
  summary: 'Owns product roadmap and user funnel metrics.',
};

test('computePlacementReadiness calculates weighted 0-100 score and band accurately', () => {
  const skills: SkillNode[] = [
    {
      id: 's1',
      name: 'React & TypeScript',
      domain: 'tech',
      status: 'verified',
      score: 90,
      weeklyScores: [72, 81, 90],
      tier: 'Distinction',
      weakConcepts: [],
      strongConcepts: ['Hooks'],
      isTrackedWeekly: true,
    },
    {
      id: 's2',
      name: 'System Design',
      domain: 'tech',
      status: 'needs-verification',
      score: 70,
      weeklyScores: [60, 70],
      weakConcepts: ['Caching'],
      strongConcepts: ['REST'],
      isTrackedWeekly: false,
    },
  ];

  const result = computePlacementReadiness({
    atsScore: 80, // 20 pts
    skills, // avg 80 => 32 pts
    completedDayCount: 15,
    totalDayCount: 30, // 50% => 8 pts (7.5 rounded)
    completedMockScores: [85], // 17 pts
  });

  assert.equal(result.atsWeight, 20);
  assert.equal(result.skillWeight, 32);
  assert.equal(result.planWeight, 8);
  assert.equal(result.interviewWeight, 17);
  assert.equal(result.overall, 77);
  assert.equal(result.band, 'Placement Ready');
});

test('resolveDomainTrack classifies tech, non-tech, and hybrid combinations', () => {
  assert.equal(resolveDomainTrack(sampleTechRole, sampleTechRole), 'tech');
  assert.equal(resolveDomainTrack(sampleNonTechRole, sampleNonTechRole), 'non-tech');
  assert.equal(resolveDomainTrack(sampleTechRole, sampleNonTechRole), 'hybrid');
});

test('evaluateEntitlements enforces Free tier limits and Pro tier perks', () => {
  const freeNew = evaluateEntitlements({
    plan: 'free',
    scansUsed: 1,
    mockInterviewsCompleted: 0,
    mockInterviewCredits: 0,
  });
  assert.equal(freeNew.canScanResume, true);
  assert.equal(freeNew.scansRemaining, 1);
  assert.equal(freeNew.nextMockIsFree, true);
  assert.equal(freeNew.canBookMockInterview, true);
  assert.equal(freeNew.nextMockPriceInr, 0);
  assert.equal(freeNew.expertHelpUnlocked, false);
  assert.equal(freeNew.maxActiveWeeklySkills, 1);

  const freeAfterScheduledFirstMock = evaluateEntitlements({
    plan: 'free',
    scansUsed: 1,
    mockInterviewsCompleted: 0,
    mockInterviewCredits: 0,
    freeMockClaimed: true,
    baseMockPriceInr: 399,
  });
  assert.equal(freeAfterScheduledFirstMock.nextMockIsFree, false);
  assert.equal(freeAfterScheduledFirstMock.canBookMockInterview, false);
  assert.equal(freeAfterScheduledFirstMock.nextMockPriceInr, 399);

  const freeAfterFirstMock = evaluateEntitlements({
    plan: 'free',
    scansUsed: 2,
    mockInterviewsCompleted: 1,
    mockInterviewCredits: 0,
    baseMockPriceInr: 399,
  });
  assert.equal(freeAfterFirstMock.canScanResume, false);
  assert.equal(freeAfterFirstMock.nextMockIsFree, false);
  assert.equal(freeAfterFirstMock.canBookMockInterview, false);
  assert.equal(freeAfterFirstMock.nextMockPriceInr, 399);

  const proMember = evaluateEntitlements({
    plan: 'pro',
    scansUsed: 12,
    mockInterviewsCompleted: 3,
    mockInterviewCredits: 2,
    baseMockPriceInr: 400,
  });
  assert.equal(proMember.maxResumeScans, 'unlimited');
  assert.equal(proMember.canBookMockInterview, true);
  assert.equal(proMember.nextMockPriceInr, 240); // 40% off extra sessions
  assert.equal(proMember.courseDiscountPercent, 25);
  assert.equal(proMember.dedicatedMentorUnlocked, true);
  assert.equal(getCoursePriceInr(1999, 'pro'), 1499);
  assert.equal(getCoursePriceInr(1999, 'free'), 1999);
});

test('gradeSkillAssessment computes score, distinction tier, and concept gaps', () => {
  const questions: AssessmentQuestion[] = [
    {
      id: 'q1',
      type: 'mcq',
      prompt: 'Q1',
      options: ['A', 'B'],
      correctIndex: 1,
      concept: 'SQL Joins',
      explanation: 'B is right',
    },
    {
      id: 'q2',
      type: 'scenario',
      prompt: 'Q2',
      options: ['A', 'B'],
      correctIndex: 0,
      concept: 'Cohort Retention',
      explanation: 'A is right',
    },
  ];

  const half = gradeSkillAssessment(questions, { q1: 1, q2: 1 });
  assert.equal(half.score, 50);
  assert.equal(half.tier, 'Foundational');
  assert.deepEqual(half.strongConcepts, ['SQL Joins']);
  assert.deepEqual(half.weakConcepts, ['Cohort Retention']);

  const perfect = gradeSkillAssessment(questions, { q1: 1, q2: 0 });
  assert.equal(perfect.score, 100);
  assert.equal(perfect.tier, 'Distinction');
});

test('validateResumeInput rejects short or empty resumes cleanly', () => {
  assert.equal(validateResumeInput('').valid, false);
  assert.equal(validateResumeInput('Too short text').valid, false);
  assert.equal(
    validateResumeInput(
      'B.Tech Computer Science student at NIT Trichy with projects in TypeScript, Node.js, PostgreSQL, and AWS.',
    ).valid,
    true,
  );
});

test('buildPlacementPortfolioReport outputs student placement summary', () => {
  const audit: ResumeAuditResult = {
    id: 'a1',
    fileName: 'priya_cv.pdf',
    auditedAt: '2026-12-10',
    atsScore: 78,
    formattingScore: 84,
    impactMetricsScore: 72,
    actionVerbsScore: 80,
    completenessScore: 88,
    summary: 'Strong full-stack fundamentals with measurable project impact.',
    strongSkills: ['React'],
    verifySkills: ['System Design'],
    missingSkills: ['Docker'],
    suggestions: [],
    topRoleIds: ['swe-fullstack'],
    source: 'gemini',
  };
  const report = buildPlacementPortfolioReport({
    displayName: 'Priya Nair',
    college: 'IIT Roorkee',
    degree: 'B.Tech CSE',
    graduationYear: 2027,
    primaryRole: sampleTechRole,
    secondaryRole: sampleNonTechRole,
    readiness: {
      overall: 78,
      atsWeight: 20,
      skillWeight: 32,
      planWeight: 10,
      interviewWeight: 16,
      band: 'Placement Ready',
    },
    audit,
    skills: [],
    completedDays: 12,
    appliedJobsCount: 4,
    completedMocksCount: 1,
    completedDrillsCount: 3,
    completedStationsCount: 5,
  });
  assert.ok(report.includes('Priya Nair'));
  assert.ok(report.includes('PLACEMENT READINESS INDEX: 78/100'));
  assert.ok(report.includes('Roadmap Stations Completed: 5'));
  assert.ok(report.includes('Global Language Drills Mastered: 3'));
});

test('syncSkillsFromResumeAudit updates unverified skill nodes while protecting live-verified skills', () => {
  const skills: SkillNode[] = [
    {
      id: 'sk-ts-react',
      name: 'TypeScript & React',
      domain: 'tech',
      status: 'verified',
      score: 94,
      weeklyScores: [70, 78, 86, 94],
      tier: 'Distinction',
      weakConcepts: [],
      strongConcepts: ['Hooks'],
      isTrackedWeekly: true,
    },
    {
      id: 'sk-sql',
      name: 'SQL & Data Analytics',
      domain: 'non-tech',
      status: 'needs-verification',
      score: 60,
      weeklyScores: [55, 60],
      weakConcepts: [],
      strongConcepts: [],
      isTrackedWeekly: false,
    },
    {
      id: 'sk-cloud',
      name: 'Cloud & CI/CD',
      domain: 'tech',
      status: 'needs-verification',
      score: 65,
      weeklyScores: [60, 65],
      weakConcepts: [],
      strongConcepts: [],
      isTrackedWeekly: false,
    },
  ];

  const audit: ResumeAuditResult = {
    id: 'audit-sync-1',
    fileName: 'diya_cv.pdf',
    auditedAt: '2026-12-11',
    atsScore: 84,
    formattingScore: 86,
    impactMetricsScore: 82,
    actionVerbsScore: 85,
    completenessScore: 88,
    summary: 'Strong SQL and analytics background.',
    strongSkills: ['SQL Analytics', 'React'],
    verifySkills: ['TypeScript'],
    missingSkills: ['Kubernetes & CI/CD'],
    suggestions: [],
    topRoleIds: ['apm-product', 'swe-fullstack'],
    source: 'gemini',
  };

  assert.equal(matchSkillNameToCanonicalId('Kubernetes & CI/CD'), 'sk-cloud');
  const synced = syncSkillsFromResumeAudit(skills, audit);
  const tsNode = synced.find((s) => s.id === 'sk-ts-react')!;
  const sqlNode = synced.find((s) => s.id === 'sk-sql')!;
  const cloudNode = synced.find((s) => s.id === 'sk-cloud')!;

  // Live-verified skill with 4 weekly scores stays verified and never drops
  assert.equal(tsNode.status, 'verified');
  assert.equal(tsNode.score, 94);
  // Strong audit skill boosts SQL node
  assert.equal(sqlNode.status, 'strong');
  assert.ok(sqlNode.score >= 84);
  // Missing skill marks Cloud as missing with low gap score
  assert.equal(cloudNode.status, 'missing');
  assert.ok(cloudNode.score <= 46);
});

test('computeDynamicRoleMatches and computeDynamicJobMatches rank tracks dynamically from audit and skills', () => {
  const skills: SkillNode[] = [
    {
      id: 'sk-pm-case',
      name: 'Product & Case Strategy',
      domain: 'non-tech',
      status: 'verified',
      score: 91,
      weeklyScores: [72, 80, 91],
      tier: 'Distinction',
      weakConcepts: [],
      strongConcepts: ['MECE'],
      isTrackedWeekly: true,
    },
    {
      id: 'sk-sql',
      name: 'SQL & Data Analytics',
      domain: 'non-tech',
      status: 'verified',
      score: 88,
      weeklyScores: [70, 88],
      tier: 'Distinction',
      weakConcepts: [],
      strongConcepts: ['Window Functions'],
      isTrackedWeekly: false,
    },
  ];

  const nonTechAudit: ResumeAuditResult = {
    id: 'a-nt',
    fileName: 'srcc.pdf',
    auditedAt: '2026-12-11',
    atsScore: 85,
    formattingScore: 85,
    impactMetricsScore: 85,
    actionVerbsScore: 85,
    completenessScore: 85,
    summary: 'Strong product management and SQL profile.',
    strongSkills: ['Product Strategy', 'SQL Analytics'],
    verifySkills: ['Guesstimates'],
    missingSkills: ['Docker'],
    suggestions: [],
    topRoleIds: ['apm-product'],
    source: 'gemini',
  };

  const rankedRoles = computeDynamicRoleMatches(
    [sampleTechRole, sampleNonTechRole],
    nonTechAudit,
    skills,
  );
  assert.equal(rankedRoles[0].id, 'apm-product');
  assert.ok(rankedRoles[0].matchScore > rankedRoles[1].matchScore);

  const jobs: JobListing[] = [
    {
      id: 'j-tech',
      company: 'Razorpay',
      roleTitle: 'SDE-1',
      domain: 'tech',
      type: 'Full-Time',
      location: 'Bengaluru',
      ctcLpa: '₹18 LPA',
      minReadiness: 70,
      matchPercent: 70,
      deadline: '5d',
      skillsRequired: ['TypeScript', 'System Design'],
      companyInsight: 'Test',
      hiringProcess: [],
      applicationChecklist: [],
    },
    {
      id: 'j-pm',
      company: 'Swiggy',
      roleTitle: 'APM',
      domain: 'non-tech',
      type: 'Full-Time',
      location: 'Bengaluru',
      ctcLpa: '₹18 LPA',
      minReadiness: 70,
      matchPercent: 70,
      deadline: '5d',
      skillsRequired: ['Product Strategy', 'SQL Analytics'],
      companyInsight: 'Test',
      hiringProcess: [],
      applicationChecklist: [],
    },
  ];

  const matchedNonTechOnly = computeDynamicJobMatches(
    jobs,
    sampleNonTechRole,
    sampleNonTechRole,
    skills,
    80,
  );
  assert.equal(matchedNonTechOnly.length, 1);
  assert.equal(matchedNonTechOnly[0].id, 'j-pm');
  assert.ok(matchedNonTechOnly[0].matchPercent >= 90);
});

test('mergeInterviewAnnotationsIntoAudit closes the Step 6 to Step 1 loop with ATS lift and deduplication', () => {
  const baseAudit: ResumeAuditResult = {
    id: 'a-base',
    fileName: 'cv.pdf',
    auditedAt: '2026-12-11',
    atsScore: 76,
    formattingScore: 82,
    impactMetricsScore: 72,
    actionVerbsScore: 80,
    completenessScore: 85,
    summary: 'Solid engineering profile.',
    strongSkills: ['React'],
    verifySkills: ['System Design'],
    missingSkills: [],
    suggestions: [],
    topRoleIds: ['swe-fullstack'],
    source: 'gemini',
  };
  const evalResult: MockInterviewEvaluation = {
    overallScore: 84,
    communication: 86,
    domainDepth: 82,
    problemSolving: 85,
    bodyLanguage: 80,
    starClarity: 88,
    performanceSummary: 'Clear technical defense.',
    resumeAnnotations: [
      {
        section: 'Projects · CampusPay',
        finding: 'Missing p99 latency and concurrency scale metrics.',
        recommendedEdit: 'Add 1,500 concurrent requests/sec and p99 < 180ms.',
      },
    ],
  };

  const upgraded = mergeInterviewAnnotationsIntoAudit(baseAudit, 'Arjun Mehta', evalResult);
  assert.ok(upgraded.atsScore > baseAudit.atsScore);
  assert.equal(upgraded.suggestions.length, 1);
  assert.ok(upgraded.suggestions[0].section.includes('Arjun Mehta'));
});

test('addSkillDrillToPlan queues missing gaps without duplicating existing items and getNextRecommendedMilestone adapts', () => {
  const basePlan: DailyPlanItem[] = [
    {
      id: 'd1',
      day: 1,
      phase: 'Foundation',
      title: 'Practice SQL Window Functions',
      skillTarget: 'SQL & Data Analytics',
      domain: 'non-tech',
      durationMinutes: 30,
      drillPrompt: 'Run 5 queries.',
      resourceLabel: 'SQL Sheet',
    },
  ];

  const addedRes = addSkillDrillToPlan(basePlan, 'Kubernetes & CI/CD', 'tech');
  assert.equal(addedRes.added, true);
  assert.equal(addedRes.items.length, 2);
  assert.equal(addedRes.items[1].day, 2);

  const dupRes = addSkillDrillToPlan(addedRes.items, 'Kubernetes & CI/CD', 'tech');
  assert.equal(dupRes.added, false);
  assert.equal(dupRes.items.length, 2);

  const m1 = getNextRecommendedMilestone({
    hasAudit: false,
    skills: [],
    mockBookings: [],
    appliedJobIds: [],
    completedDayIds: [],
  });
  assert.equal(m1.targetNav, 'onboarding');

  const m2 = getNextRecommendedMilestone({
    hasAudit: true,
    skills: [
      {
        id: 'sk-dsa',
        name: 'DSA & Algorithms',
        domain: 'tech',
        status: 'needs-verification',
        score: 62,
        weeklyScores: [62],
        weakConcepts: [],
        strongConcepts: [],
        isTrackedWeekly: false,
      },
    ],
    mockBookings: [],
    appliedJobIds: [],
    completedDayIds: [],
  });
  assert.equal(m2.targetNav, 'skills');
  assert.equal(m2.targetSkillId, 'sk-dsa');
});

test('fresh zero-state account starts at 0 readiness and 0 role match until resume audit or skill verification', () => {
  const emptySkills: SkillNode[] = [
    {
      id: 'sk-ts-react',
      name: 'TypeScript & React',
      domain: 'tech',
      status: 'needs-verification',
      score: 0,
      weeklyScores: [],
      weakConcepts: [],
      strongConcepts: [],
      isTrackedWeekly: false,
    },
  ];
  const readiness = computePlacementReadiness({
    atsScore: 0,
    skills: emptySkills,
    completedDayCount: 0,
    totalDayCount: 14,
    completedMockScores: [],
  });
  assert.equal(readiness.overall, 0);

  const ranked = computeDynamicRoleMatches([sampleTechRole, sampleNonTechRole], null, emptySkills);
  assert.equal(ranked[0].matchScore, 0);
  assert.equal(ranked[1].matchScore, 0);
});
