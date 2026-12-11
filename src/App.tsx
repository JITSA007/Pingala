import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Check,
  Compass,
  FileSearch,
  Globe2,
  Home,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import {
  CAREER_ROLES,
  createFreshWorkspaceState,
  DAILY_PLAN_ITEMS,
  JOB_FEED,
  MENTORS,
  STUDY_VAULT_RESOURCES,
} from './data/pingalData';
import {
  addSkillDrillToPlan,
  computeDynamicJobMatches,
  computeDynamicRoleMatches,
  computePlacementReadiness,
  evaluateEntitlements,
  getNextRecommendedMilestone,
  matchSkillNameToCanonicalId,
  mergeInterviewAnnotationsIntoAudit,
  resolveDomainTrack,
  syncSkillsFromResumeAudit,
} from './lib/careerEngine';
import {
  auth,
  loadWorkspaceFromCloud,
  logMockBookingToCloud,
  logResumeAuditToCloud,
  logSkillAssessmentToCloud,
  signInWithGoogle,
  signOutAccount,
  syncWorkspaceToCloud,
} from './lib/firebase';
import type {
  BillingCycle,
  DailyPlanItem,
  MentorProfile,
  MockInterviewBooking,
  MockInterviewEvaluation,
  ModuleVisibility,
  NavSection,
  ResumeAuditResult,
  RoadmapCourse,
  StudentWorkspaceState,
} from './types/pingal';
import { ErrorBoundary } from './components/ui/MotionPrimitives';
import { LandingPageView } from './components/views/LandingPageView';
import { OnboardingAuditView } from './components/views/OnboardingAuditView';
import { RoleMatcherView } from './components/views/RoleMatcherView';
import { CommandCenterView } from './components/views/CommandCenterView';
import { SkillArenaView } from './components/views/SkillArenaView';
import { RoadmapsMentorshipView } from './components/views/RoadmapsMentorshipView';
import { MockInterviewsView } from './components/views/MockInterviewsView';
import { LanguageStudioView } from './components/views/LanguageStudioView';
import { AnalyticsSettingsView } from './components/views/AnalyticsSettingsView';
import {
  PricingCheckoutModal,
  type CheckoutIntent,
} from './components/modals/PricingCheckoutModal';
import { AuthGateModal } from './components/modals/AuthGateModal';

const STORAGE_PREFIX = 'pingal_workspace_v2_';

function loadCachedWorkspaceForUser(user: User): StudentWorkspaceState {
  const fresh = createFreshWorkspaceState({ displayName: user.displayName });
  if (typeof window === 'undefined') return fresh;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${user.uid}`);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<StudentWorkspaceState>;
    return {
      ...fresh,
      ...parsed,
      displayName: parsed.displayName?.trim() || fresh.displayName,
      skills: Array.isArray(parsed.skills) && parsed.skills.length > 0 ? parsed.skills : fresh.skills,
      completedDayIds: Array.isArray(parsed.completedDayIds) ? parsed.completedDayIds : [],
      completedDrillIds: Array.isArray(parsed.completedDrillIds) ? parsed.completedDrillIds : [],
      completedStationIds: Array.isArray(parsed.completedStationIds)
        ? parsed.completedStationIds
        : [],
      appliedJobIds: Array.isArray(parsed.appliedJobIds) ? parsed.appliedJobIds : [],
      mockBookings: Array.isArray(parsed.mockBookings) ? parsed.mockBookings : [],
      appliedMockAnnotationBookingIds: Array.isArray(parsed.appliedMockAnnotationBookingIds)
        ? parsed.appliedMockAnnotationBookingIds
        : [],
      unlockedCourseIds: Array.isArray(parsed.unlockedCourseIds) ? parsed.unlockedCourseIds : [],
      latestAudit: parsed.latestAudit ?? null,
      moduleVisibility: {
        ...fresh.moduleVisibility,
        ...(parsed.moduleVisibility ?? {}),
      },
    };
  } catch {
    return fresh;
  }
}

const SECTION_LABELS: Record<NavSection, string> = {
  onboarding: 'Resume Diagnostic',
  roles: 'Role Matcher',
  dashboard: 'Command Center',
  skills: 'Skill Verification Arena',
  roadmaps: 'Roadmaps & Mentors',
  interviews: 'Live Mock Interviews',
  languages: 'Global Language Studio',
  analytics: 'Progress Analytics',
  settings: 'Workspace Settings',
};

interface AuthModalState {
  open: boolean;
  reason: string;
  loading: boolean;
  error: string | null;
}

function PingalWorkspace() {
  const [state, setState] = useState<StudentWorkspaceState>(() => createFreshWorkspaceState());
  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [activeNav, setActiveNav] = useState<NavSection>('onboarding');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkoutIntent, setCheckoutIntent] = useState<CheckoutIntent | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [initialTestSkillId, setInitialTestSkillId] = useState<string | null>(null);
  const [highlightedRoleId, setHighlightedRoleId] = useState<string | null>(null);
  const [focusedMentorId, setFocusedMentorId] = useState<string | null>(null);
  const [initialVaultResourceId, setInitialVaultResourceId] = useState<string | null>(null);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authModal, setAuthModal] = useState<AuthModalState>({
    open: false,
    reason: 'Sign in with your Google account to access your private Pingal career workspace.',
    loading: false,
    error: null,
  });

  const cloudHydratedRef = useRef<boolean>(false);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const id = window.setTimeout(() => setToastMsg(null), 3600);
    return () => clearTimeout(id);
  }, [toastMsg]);

  // Persist locally scoped strictly to the authenticated user's UID
  useEffect(() => {
    if (!cloudUser) return;
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${cloudUser.uid}`, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [cloudUser, state]);

  // Firebase Auth listener with per-user cache + two-way cloud hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
      if (!user) {
        cloudHydratedRef.current = false;
        setState(createFreshWorkspaceState());
        setShowLanding(true);
        setCheckoutIntent(null);
        setMobileMenuOpen(false);
        return;
      }

      cloudHydratedRef.current = false;
      setState(loadCachedWorkspaceForUser(user));

      void loadWorkspaceFromCloud(user.uid)
        .then((cloudPatch) => {
          if (cloudPatch) {
            setState((prev) => {
              const merged: StudentWorkspaceState = { ...prev };
              const target = merged as unknown as Record<string, unknown>;
              for (const [k, v] of Object.entries(cloudPatch)) {
                if (v !== undefined && k !== 'moduleVisibility') {
                  target[k] = v;
                }
              }
              if (cloudPatch.moduleVisibility) {
                merged.moduleVisibility = {
                  ...prev.moduleVisibility,
                  ...cloudPatch.moduleVisibility,
                };
              }
              return merged;
            });
          }
        })
        .catch(() => {
          // Non-fatal if first sign-in or offline; user still gets clean personal workspace
        })
        .finally(() => {
          cloudHydratedRef.current = true;
        });
    });
    return unsub;
  }, []);

  // Mandatory Auth Gate helper — blocks any workspace action until signed in
  const requireAuth = useCallback(
    (reason: string, action: () => void) => {
      if (cloudUser) {
        action();
        return;
      }
      pendingActionRef.current = action;
      setAuthModal({
        open: true,
        reason,
        loading: false,
        error: null,
      });
    },
    [cloudUser],
  );

  // Dynamically rank all career roles from the student's latest resume audit & verified skills
  const dynamicRoles = useMemo(
    () => computeDynamicRoleMatches(CAREER_ROLES, state.latestAudit, state.skills),
    [state.latestAudit, state.skills],
  );

  const primaryRole = useMemo(
    () => dynamicRoles.find((r) => r.id === state.primaryRoleId) ?? dynamicRoles[0],
    [dynamicRoles, state.primaryRoleId],
  );
  const secondaryRole = useMemo(
    () =>
      dynamicRoles.find((r) => r.id === state.secondaryRoleId && r.id !== primaryRole?.id) ??
      dynamicRoles.find((r) => r.id !== primaryRole?.id) ??
      dynamicRoles[1],
    [dynamicRoles, state.secondaryRoleId, primaryRole?.id],
  );
  const domainTrack = useMemo(
    () => resolveDomainTrack(primaryRole, secondaryRole),
    [primaryRole, secondaryRole],
  );

  const activePlanItems = useMemo(
    () =>
      state.customDailyPlan && state.customDailyPlan.length > 0
        ? state.customDailyPlan
        : DAILY_PLAN_ITEMS,
    [state.customDailyPlan],
  );
  const totalPlanDays = activePlanItems.length;
  const existingPlanTargets = useMemo(
    () => activePlanItems.map((i) => i.skillTarget),
    [activePlanItems],
  );

  const completedMockScores = useMemo(
    () =>
      state.mockBookings
        .filter((b) => b.status === 'completed' && b.evaluation)
        .map((b) => b.evaluation!.overallScore),
    [state.mockBookings],
  );

  const readiness = useMemo(
    () =>
      computePlacementReadiness({
        atsScore: state.latestAudit?.atsScore ?? 0,
        skills: state.skills,
        completedDayCount: state.completedDayIds.length,
        totalDayCount: totalPlanDays,
        completedMockScores,
      }),
    [
      state.latestAudit?.atsScore,
      state.skills,
      state.completedDayIds.length,
      totalPlanDays,
      completedMockScores,
    ],
  );

  const matchedJobs = useMemo(
    () =>
      computeDynamicJobMatches(
        JOB_FEED,
        primaryRole,
        secondaryRole,
        state.skills,
        readiness.overall,
      ),
    [primaryRole, secondaryRole, state.skills, readiness.overall],
  );

  const nextMilestone = useMemo(
    () =>
      getNextRecommendedMilestone({
        hasAudit: Boolean(state.latestAudit),
        skills: state.skills,
        mockBookings: state.mockBookings,
        appliedJobIds: state.appliedJobIds,
        completedDayIds: state.completedDayIds,
      }),
    [
      state.latestAudit,
      state.skills,
      state.mockBookings,
      state.appliedJobIds,
      state.completedDayIds,
    ],
  );

  const assignedMentor = useMemo(() => {
    const picked = MENTORS.find((m) => m.id === state.assignedMentorId);
    if (state.plan === 'pro' && picked) return picked;
    return MENTORS.find((m) => m.domain === primaryRole?.domain) ?? picked ?? MENTORS[0];
  }, [state.assignedMentorId, state.plan, primaryRole?.domain]);

  const upcomingMock = useMemo(
    () => state.mockBookings.find((b) => b.status === 'scheduled'),
    [state.mockBookings],
  );

  const entitlements = useMemo(
    () =>
      evaluateEntitlements({
        plan: state.plan,
        scansUsed: state.scansUsed,
        mockInterviewsCompleted: state.mockInterviewsCompleted,
        mockInterviewCredits: state.mockInterviewCredits,
        freeMockClaimed: state.mockBookings.some((b) => b.isFreeFirst),
      }),
    [
      state.plan,
      state.scansUsed,
      state.mockInterviewsCompleted,
      state.mockInterviewCredits,
      state.mockBookings,
    ],
  );

  // Debounced Cloud Sync when signed in with Google (only after initial cloud hydration)
  useEffect(() => {
    if (!cloudUser || !cloudHydratedRef.current) return;
    const timer = window.setTimeout(() => {
      void syncWorkspaceToCloud(cloudUser.uid, state, domainTrack, readiness.overall).catch(() => {
        // Error already logged by handleFirestoreError
      });
    }, 1400);
    return () => clearTimeout(timer);
  }, [cloudUser, state, domainTrack, readiness.overall]);

  const navigateTo = useCallback((section: NavSection) => {
    setShowLanding(false);
    setActiveNav(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openLanding = useCallback(() => {
    setShowLanding(true);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Closed-Loop Integrated Handlers
  const handleAuditComplete = (result: ResumeAuditResult) => {
    let nextSnapshot: StudentWorkspaceState | null = null;
    setState((prev) => {
      const syncedSkills = syncSkillsFromResumeAudit(prev.skills, result);
      const nextPrimary = result.topRoleIds[0] || prev.primaryRoleId;
      const candidateSecondary = result.topRoleIds.find((id) => id !== nextPrimary);
      const nextSecondary =
        candidateSecondary ||
        (prev.secondaryRoleId !== nextPrimary ? prev.secondaryRoleId : 'apm-product');

      const next: StudentWorkspaceState = {
        ...prev,
        latestAudit: result,
        skills: syncedSkills,
        scansUsed: prev.scansUsed + 1,
        primaryRoleId: nextPrimary,
        secondaryRoleId: nextSecondary,
      };
      nextSnapshot = next;
      return next;
    });
    if (cloudUser && nextSnapshot) {
      void logResumeAuditToCloud(
        cloudUser.uid,
        result,
        nextSnapshot,
        domainTrack,
        readiness.overall,
      ).catch(() => {});
    }
  };

  const handleSelectRoles = (primaryId: string, secondaryId: string) => {
    const safeSecondary =
      secondaryId === primaryId
        ? dynamicRoles.find((r) => r.id !== primaryId)?.id ?? secondaryId
        : secondaryId;
    setState((prev) => ({
      ...prev,
      primaryRoleId: primaryId,
      secondaryRoleId: safeSecondary,
    }));
    notify('Target job profiles updated — Command Center, Study Vault & Job Feed synced.');
  };

  const handleVerifySkillByName = (skillName: string) => {
    const canonicalId = matchSkillNameToCanonicalId(skillName);
    const fallbackSkill =
      state.skills.find((s) => s.status !== 'verified' && s.domain === primaryRole?.domain) ??
      state.skills.find((s) => s.status !== 'verified') ??
      state.skills[0];
    const targetId = canonicalId ?? fallbackSkill?.id ?? 'sk-sysdesign';
    setInitialTestSkillId(targetId);
    navigateTo('skills');
    notify(`Launching verification test for "${skillName}".`);
  };

  const handleAddMissingSkillToPlan = (skillName: string) => {
    const { items, added } = addSkillDrillToPlan(
      activePlanItems,
      skillName,
      primaryRole?.domain ?? 'tech',
    );
    if (!added) {
      notify(`"${skillName}" is already queued in your 30-Day Improvement Plan.`);
      return;
    }
    setState((prev) => ({ ...prev, customDailyPlan: items }));
    notify(`Added "${skillName}" drill to Day ${items[items.length - 1].day} of your 30-Day Plan.`);
  };

  const handleCompleteSkillTest = (
    skillId: string,
    score: number,
    tier: 'Foundational' | 'Industry Ready' | 'Distinction',
    strongConcepts: string[],
    weakConcepts: string[],
  ) => {
    let updatedSkillForCloud: StudentWorkspaceState['skills'][number] | null = null;
    let nextSnapshot: StudentWorkspaceState | null = null;
    setState((prev) => {
      const nextSkills = prev.skills.map((sk) => {
        if (sk.id !== skillId) return sk;
        const next: StudentWorkspaceState['skills'][number] = {
          ...sk,
          score,
          status: 'verified',
          tier,
          weeklyScores: [...sk.weeklyScores.slice(-3), score],
          strongConcepts: strongConcepts.length > 0 ? strongConcepts : sk.strongConcepts,
          weakConcepts,
        };
        updatedSkillForCloud = next;
        return next;
      });

      // Automatically queue top weak concept into the 30-Day Improvement Plan
      let nextCustomPlan = prev.customDailyPlan;
      if (weakConcepts.length > 0) {
        const basePlan =
          prev.customDailyPlan && prev.customDailyPlan.length > 0
            ? prev.customDailyPlan
            : DAILY_PLAN_ITEMS;
        const targetSkill = nextSkills.find((s) => s.id === skillId);
        const { items, added } = addSkillDrillToPlan(
          basePlan,
          weakConcepts[0],
          targetSkill?.domain ?? 'tech',
        );
        if (added) {
          nextCustomPlan = items;
        }
      }

      const nextState: StudentWorkspaceState = {
        ...prev,
        skills: nextSkills,
        customDailyPlan: nextCustomPlan,
        streakDays: prev.streakDays + 1,
      };
      nextSnapshot = nextState;
      return nextState;
    });
    if (cloudUser && updatedSkillForCloud && nextSnapshot) {
      void logSkillAssessmentToCloud(
        cloudUser.uid,
        updatedSkillForCloud,
        nextSnapshot,
        domainTrack,
        readiness.overall,
      ).catch(() => {});
    }
  };

  const handleToggleWeeklyTrack = (skillId: string) => {
    setState((prev) => ({
      ...prev,
      skills: prev.skills.map((sk) =>
        sk.id === skillId ? { ...sk, isTrackedWeekly: !sk.isTrackedWeekly } : sk,
      ),
    }));
  };

  const handleToggleDayTask = (dayId: string) => {
    setState((prev) => {
      const exists = prev.completedDayIds.includes(dayId);
      const next = exists
        ? prev.completedDayIds.filter((id) => id !== dayId)
        : [...prev.completedDayIds, dayId];
      return { ...prev, completedDayIds: next };
    });
  };

  const handleSaveAdaptivePlan = (items: DailyPlanItem[]) => {
    setState((prev) => ({ ...prev, customDailyPlan: items }));
  };

  const handleOpenPlanResource = (resourceLabel: string, skillTarget: string) => {
    const lower = `${resourceLabel} ${skillTarget}`.toLowerCase();
    if (lower.includes('resume')) {
      navigateTo('onboarding');
      notify(`Opened Resume Diagnostic for "${skillTarget}".`);
      return;
    }
    if (lower.includes('mock') || lower.includes('interview')) {
      navigateTo('interviews');
      notify(`Opened Live Mock Interviews for "${skillTarget}".`);
      return;
    }
    if (lower.includes('arena') || lower.includes('verification')) {
      handleVerifySkillByName(skillTarget);
      return;
    }

    let vaultId = STUDY_VAULT_RESOURCES[0].id;
    if (/system|hld|lld|redis|cache|rate/.test(lower)) vaultId = 'res-sysdesign-primer';
    else if (/github|readme|portfolio/.test(lower)) vaultId = 'res-github-checklist';
    else if (/case|mece|profitability|consult|product|prd/.test(lower)) vaultId = 'res-case-frameworks';
    else if (/guesstimate|sizing|funnel/.test(lower)) vaultId = 'res-guesstimates';
    else if (/sql|excel|cohort|analytics|window/.test(lower)) vaultId = 'res-sql-excel-pack';
    else if (/dsa|coding|pattern|binary|algorithm/.test(lower)) vaultId = 'res-dsa-patterns';

    setInitialVaultResourceId(vaultId);
    navigateTo('dashboard');
    notify(`Opened Study Vault guide: ${resourceLabel}.`);
  };

  const handleApplyJob = (jobId: string) => {
    setState((prev) => {
      if (prev.appliedJobIds.includes(jobId)) return prev;
      return { ...prev, appliedJobIds: [...prev.appliedJobIds, jobId] };
    });
    notify('Job application recorded and added to your funnel tracker.');
  };

  const handleBookInterview = (mentor: MentorProfile, slot: string, isFreeFirst: boolean) => {
    const newBooking: MockInterviewBooking = {
      id: `mock_${Date.now()}`,
      interviewerId: mentor.id,
      interviewerName: mentor.name,
      interviewerRole: `${mentor.role}, ${mentor.company}`,
      domain: mentor.domain,
      slotLabel: slot,
      status: 'scheduled',
      isFreeFirst,
      bookedAt: new Date().toISOString().slice(0, 10),
    };
    let nextSnapshot: StudentWorkspaceState | null = null;
    setState((prev) => {
      const next: StudentWorkspaceState = {
        ...prev,
        mockInterviewCredits: isFreeFirst
          ? prev.mockInterviewCredits
          : Math.max(0, prev.mockInterviewCredits - 1),
        mockBookings: [newBooking, ...prev.mockBookings],
      };
      nextSnapshot = next;
      return next;
    });
    if (cloudUser && nextSnapshot) {
      void logMockBookingToCloud(
        cloudUser.uid,
        newBooking,
        nextSnapshot,
        domainTrack,
        readiness.overall,
      ).catch(() => {});
    }
  };

  const handleCompleteInterview = (bookingId: string, evaluation: MockInterviewEvaluation) => {
    let completedRec: MockInterviewBooking | null = null;
    let nextSnapshot: StudentWorkspaceState | null = null;
    setState((prev) => {
      const nextBookings = prev.mockBookings.map((b) => {
        if (b.id !== bookingId) return b;
        const updated: MockInterviewBooking = { ...b, status: 'completed', evaluation };
        completedRec = updated;
        return updated;
      });
      const next: StudentWorkspaceState = {
        ...prev,
        mockInterviewsCompleted: prev.mockInterviewsCompleted + 1,
        mockBookings: nextBookings,
      };
      nextSnapshot = next;
      return next;
    });
    if (cloudUser && completedRec && nextSnapshot) {
      void logMockBookingToCloud(
        cloudUser.uid,
        completedRec,
        nextSnapshot,
        domainTrack,
        readiness.overall,
      ).catch(() => {});
    }
  };

  const handleApplyMockAnnotations = (booking: MockInterviewBooking) => {
    if (!booking.evaluation) return;
    setState((prev) => {
      if (prev.appliedMockAnnotationBookingIds.includes(booking.id)) return prev;
      const upgradedAudit = mergeInterviewAnnotationsIntoAudit(
        prev.latestAudit,
        booking.interviewerName,
        booking.evaluation!,
      );
      return {
        ...prev,
        latestAudit: upgradedAudit,
        appliedMockAnnotationBookingIds: [...prev.appliedMockAnnotationBookingIds, booking.id],
      };
    });
    notify(
      `Applied ${booking.interviewerName}'s resume annotations — ATS & Placement Readiness Index updated!`,
    );
  };

  const handleProUpgrade = (cycle: BillingCycle) => {
    setState((prev) => ({
      ...prev,
      plan: 'pro',
      planCycle: cycle,
      mockInterviewCredits: prev.mockInterviewCredits + 2,
    }));
    notify(
      `Welcome to Pingal Pro (${cycle === 'semester' ? '₹1,499/semester' : '₹499/month'})! 2 free mock credits + dedicated mentor unlocked.`,
    );
  };

  const handleSingleMockPurchased = () => {
    setState((prev) => ({
      ...prev,
      mockInterviewCredits: prev.mockInterviewCredits + 1,
    }));
    notify('1 Live Mock Interview pass added to your account.');
  };

  const handleCoursePurchased = (courseId: string) => {
    setState((prev) => ({
      ...prev,
      unlockedCourseIds: prev.unlockedCourseIds.includes(courseId)
        ? prev.unlockedCourseIds
        : [...prev.unlockedCourseIds, courseId],
    }));
    notify('Roadmap course unlocked! All metro-map stations are now active.');
  };

  const handleToggleStation = (stationId: string) => {
    setState((prev) => {
      const exists = prev.completedStationIds.includes(stationId);
      return {
        ...prev,
        completedStationIds: exists
          ? prev.completedStationIds.filter((id) => id !== stationId)
          : [...prev.completedStationIds, stationId],
      };
    });
  };

  const handleToggleDrill = (drillId: string) => {
    setState((prev) => {
      const exists = prev.completedDrillIds.includes(drillId);
      return {
        ...prev,
        completedDrillIds: exists
          ? prev.completedDrillIds.filter((d) => d !== drillId)
          : [...prev.completedDrillIds, drillId],
      };
    });
  };

  const handleToggleModule = (key: keyof ModuleVisibility) => {
    setState((prev) => {
      const nextVal = !prev.moduleVisibility[key];
      const nextVis = { ...prev.moduleVisibility, [key]: nextVal };
      return { ...prev, moduleVisibility: nextVis };
    });
    notify('Workspace navigation updated.');
  };

  const handleGoogleSignIn = async () => {
    setAuthModal((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const u = await signInWithGoogle();
      setAuthModal((prev) => ({ ...prev, open: false, loading: false, error: null }));
      notify(`Signed in as ${u.email ?? u.displayName ?? 'your Google account'}.`);
      const pending = pendingActionRef.current;
      pendingActionRef.current = null;
      if (pending) {
        pending();
      } else {
        navigateTo('onboarding');
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      const message =
        code === 'auth/popup-closed-by-user'
          ? 'Sign-in window was closed before completing. Please try again.'
          : code === 'auth/popup-blocked'
            ? 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.'
            : 'Unable to complete Google sign-in right now. Please try again.';
      setAuthModal((prev) => ({ ...prev, loading: false, error: message }));
    }
  };

  const handleGoogleSignOut = async () => {
    pendingActionRef.current = null;
    await signOutAccount();
    setState(createFreshWorkspaceState());
    setShowLanding(true);
    setCheckoutIntent(null);
    setMobileMenuOpen(false);
    notify('Signed out safely. Sign in anytime to resume your saved workspace.');
  };

  // Dynamic Sidebar Navigation Items honoring Modular Feature Visibility Controls
  const navItems: {
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
    visible: boolean;
  }[] = [
    { id: 'onboarding', label: 'Resume Diagnostic', icon: FileSearch, visible: true },
    { id: 'roles', label: 'Role Matcher', icon: Compass, visible: true },
    { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard, visible: true },
    { id: 'skills', label: 'Skill Arena', icon: ShieldCheck, visible: true },
    {
      id: 'roadmaps',
      label: 'Roadmaps & Mentors',
      icon: Map,
      visible: state.moduleVisibility.courseMarketplace,
    },
    {
      id: 'interviews',
      label: 'Mock Interviews',
      icon: Video,
      visible: state.moduleVisibility.mockInterviews,
    },
    {
      id: 'languages',
      label: 'Language Studio',
      icon: Globe2,
      visible: state.moduleVisibility.languageStudio,
    },
    {
      id: 'analytics',
      label: 'Progress Analytics',
      icon: BarChart3,
      visible: state.moduleVisibility.analytics,
    },
    { id: 'settings', label: 'Workspace Settings', icon: Settings, visible: true },
  ];

  const visibleNavItems = navItems.filter((item) => item.visible);

  const handleTargetRoleFromLanding = (roleId: string) => {
    setHighlightedRoleId(roleId);
    const fallbackSecondary =
      dynamicRoles.find((r) => r.id !== roleId)?.id ?? state.secondaryRoleId;
    setState((prev) => ({
      ...prev,
      primaryRoleId: roleId,
      secondaryRoleId: prev.secondaryRoleId === roleId ? fallbackSecondary : prev.secondaryRoleId,
    }));
    navigateTo('roles');
    const roleTitle = dynamicRoles.find((r) => r.id === roleId)?.title;
    if (roleTitle) notify(`Selected ${roleTitle} as your primary target track.`);
  };

  const handleBookMentorFromLanding = (mentorId: string) => {
    setFocusedMentorId(mentorId);
    navigateTo('interviews');
    const mentorName = MENTORS.find((m) => m.id === mentorId)?.name;
    if (mentorName) notify(`Ready to book a live mock interview with ${mentorName}.`);
  };

  // Enforce mandatory authentication before entering ANY workspace module
  const shouldShowLanding = !cloudUser || showLanding;

  if (shouldShowLanding) {
    return (
      <>
        <LandingPageView
          isAuthenticated={Boolean(cloudUser)}
          userDisplayName={cloudUser?.displayName ?? cloudUser?.email ?? null}
          currentPlan={state.plan}
          onRequestSignIn={(reason) => requireAuth(reason, () => navigateTo('onboarding'))}
          onEnterWorkspace={(section) =>
            requireAuth(
              'Sign in with Google to open your private Pingal workspace and save your placement progress.',
              () => navigateTo(section),
            )
          }
          onTargetRole={(roleId) =>
            requireAuth(
              'Sign in with Google to set your target career track and unlock personalized role matching.',
              () => handleTargetRoleFromLanding(roleId),
            )
          }
          onBookMentor={(mentorId) =>
            requireAuth(
              'Sign in with Google to book a live mock interview with a vetted industry hiring manager.',
              () => handleBookMentorFromLanding(mentorId),
            )
          }
          onOpenPricing={(context) =>
            requireAuth(
              'Sign in with Google to view plans and manage your Pingal student subscription.',
              () => setCheckoutIntent({ kind: 'pro', context }),
            )
          }
        />

        <AuthGateModal
          open={authModal.open}
          reason={authModal.reason}
          loading={authModal.loading}
          error={authModal.error}
          onGoogleSignIn={handleGoogleSignIn}
          onClose={() => {
            pendingActionRef.current = null;
            setAuthModal((prev) => ({ ...prev, open: false, loading: false, error: null }));
          }}
        />

        {cloudUser && (
          <PricingCheckoutModal
            intent={checkoutIntent}
            currentPlan={state.plan}
            onClose={() => setCheckoutIntent(null)}
            onCompleteProUpgrade={handleProUpgrade}
            onCompleteSingleMockPurchase={handleSingleMockPurchased}
            onCompleteCoursePurchase={handleCoursePurchased}
          />
        )}

        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-md rounded-lg border border-cyan-400/45 bg-[#0D111A] shadow-xl shadow-black/60 px-4 py-3 text-xs text-slate-100"
          >
            {toastMsg}
          </div>
        )}
      </>
    );
  }

  const userInitial = (state.displayName || cloudUser.displayName || cloudUser.email || 'S')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/[0.08] bg-[#0A0E17] z-30">
        <div className="h-16 px-6 flex items-center justify-between border-b border-white/[0.08]">
          <button
            type="button"
            onClick={openLanding}
            className="flex items-baseline gap-2 text-left whitespace-nowrap shrink-0"
            title="Back to Pingal Overview"
          >
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-50">
              Pingal
            </span>
            <span className="font-devanagari text-sm font-semibold text-cyan-300">पिंगल</span>
          </button>
          <button
            type="button"
            onClick={openLanding}
            aria-label="Back to Landing Page"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] transition-colors"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        <nav
          aria-label="Primary Workspace Navigation"
          className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-500/15 text-white border border-indigo-400/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Compact Account, Readiness & Plan Card in Sidebar Footer */}
        <div className="p-4 border-t border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.06]">
            <div className="flex items-center gap-2.5 min-w-0">
              {cloudUser.photoURL ? (
                <img
                  src={cloudUser.photoURL}
                  alt={state.displayName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-xs font-bold text-indigo-200 shrink-0">
                  {userInitial}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100 truncate">
                  {state.displayName || cloudUser.displayName || 'Student'}
                </p>
                <p className="text-[11px] text-slate-400 truncate">{cloudUser.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleGoogleSignOut}
              title="Sign Out"
              aria-label="Sign out of Pingal"
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-300 hover:bg-white/[0.05] transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Readiness Index</span>
            <span className="font-mono-num font-semibold text-emerald-300">
              {readiness.overall}/100
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400"
              style={{ width: `${readiness.overall}%` }}
            />
          </div>
          {state.plan === 'free' ? (
            <button
              type="button"
              onClick={() => setCheckoutIntent({ kind: 'pro', context: 'Full Student Pro Suite' })}
              className="w-full py-2 px-3 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors"
            >
              Upgrade to Pro · ₹499/mo
            </button>
          ) : (
            <div className="text-xs text-emerald-300 font-medium">
              Pingal Pro Active · {state.planCycle === 'semester' ? 'Semester' : 'Monthly'}
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/75 flex">
          <div className="w-72 max-w-[82vw] bg-[#0A0E17] border-r border-white/10 h-full flex flex-col">
            <div className="h-14 px-5 flex items-center justify-between border-b border-white/[0.08]">
              <span className="font-display text-base font-bold text-slate-50">
                Pingal <span className="font-devanagari text-cyan-300 ml-1">पिंगल</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-indigo-500/15 text-white border border-indigo-400/30'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={handleGoogleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg border border-white/10 text-xs font-medium text-slate-300 hover:text-rose-200 hover:bg-white/[0.04]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out ({cloudUser.email})
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Clean Single-Row Top Bar (Breadcrumb left, 1 primary action right) */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 border-b border-white/[0.08] bg-[#07090E]/95 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-white/[0.06]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">Pingal</span>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <span className="font-medium text-slate-100 truncate">
                {SECTION_LABELS[activeNav]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                setCheckoutIntent({ kind: 'pro', context: 'Student Pro Plan & INR Matrix' })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {state.plan === 'pro' ? 'Pro Plan Active' : 'Compare Plans'}
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
          {/* Integrated Placement Journey Strip connecting Steps 1 → 5 */}
          <nav
            aria-label="Placement Lifecycle Progress"
            className="rounded-xl border border-white/[0.08] bg-[#0D111A] px-3 py-2.5 flex items-center gap-2 overflow-x-auto"
          >
            {[
              {
                nav: 'onboarding' as NavSection,
                label: '1. Resume Audit',
                done: Boolean(state.latestAudit),
                meta: state.latestAudit ? `ATS ${state.latestAudit.atsScore}` : 'Start',
              },
              {
                nav: 'roles' as NavSection,
                label: '2. Target Track',
                done: state.onboardingComplete,
                meta: primaryRole?.category ?? 'Select Track',
              },
              {
                nav: 'dashboard' as NavSection,
                label: '3. Command Center',
                done: state.appliedJobIds.length > 0,
                meta: `${matchedJobs.length} Jobs`,
              },
              {
                nav: 'skills' as NavSection,
                label: '4. Skill Arena',
                done: state.skills.filter((s) => s.status === 'verified').length >= 3,
                meta: `${state.skills.filter((s) => s.status === 'verified').length}/${state.skills.length} Verified`,
              },
              {
                nav: 'interviews' as NavSection,
                label: '5. Live Mock',
                done: state.mockBookings.some((b) => b.status === 'completed'),
                meta:
                  state.mockBookings.length > 0
                    ? `${state.mockBookings.length} Booked`
                    : '1st Free',
              },
            ].map((step) => {
              const isCurrent = activeNav === step.nav;
              return (
                <button
                  key={step.nav}
                  type="button"
                  onClick={() => navigateTo(step.nav)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-indigo-500/20 border border-indigo-400/50 text-white'
                      : 'border border-transparent hover:bg-white/[0.04] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                      step.done
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : isCurrent
                          ? 'bg-indigo-500 text-white'
                          : 'bg-white/[0.06] text-slate-400'
                    }`}
                  >
                    {step.done ? <Check className="w-2.5 h-2.5" /> : step.label[0]}
                  </span>
                  <span className="font-medium">{step.label.slice(3)}</span>
                  <span className="font-mono-num text-[11px] text-cyan-300/90 hidden sm:inline">
                    {step.meta}
                  </span>
                </button>
              );
            })}
          </nav>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeNav}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeNav === 'onboarding' && (
                <OnboardingAuditView
                  audit={state.latestAudit}
                  entitlements={entitlements}
                  isPro={state.plan === 'pro'}
                  existingPlanTargets={existingPlanTargets}
                  onAuditComplete={handleAuditComplete}
                  onVerifySkill={handleVerifySkillByName}
                  onAddMissingSkillToPlan={handleAddMissingSkillToPlan}
                  onContinueToRoles={() => navigateTo('roles')}
                  onOpenPricing={(context) => setCheckoutIntent({ kind: 'pro', context })}
                  onNotify={notify}
                />
              )}

              {activeNav === 'roles' && (
                <RoleMatcherView
                  audit={state.latestAudit}
                  dynamicRoles={dynamicRoles}
                  primaryRoleId={state.primaryRoleId}
                  secondaryRoleId={state.secondaryRoleId}
                  highlightedRoleId={highlightedRoleId}
                  isPro={state.plan === 'pro'}
                  onSelectRoles={handleSelectRoles}
                  onLaunchDashboard={() => {
                    setState((prev) => ({ ...prev, onboardingComplete: true }));
                    navigateTo('dashboard');
                  }}
                  onOpenPricing={(context) => setCheckoutIntent({ kind: 'pro', context })}
                />
              )}

              {activeNav === 'dashboard' && (
                <CommandCenterView
                  displayName={state.displayName}
                  college={state.college}
                  degree={state.degree}
                  track={domainTrack}
                  primaryRole={primaryRole}
                  secondaryRole={secondaryRole}
                  readiness={readiness}
                  streakDays={state.streakDays}
                  skills={state.skills}
                  completedDaysCount={state.completedDayIds.length}
                  totalPlanDays={totalPlanDays}
                  matchedJobs={matchedJobs}
                  appliedJobIds={state.appliedJobIds}
                  nextMilestone={nextMilestone}
                  assignedMentor={assignedMentor}
                  upcomingMock={upcomingMock}
                  initialVaultResourceId={initialVaultResourceId}
                  onClearInitialVaultResource={() => setInitialVaultResourceId(null)}
                  moduleVisibility={state.moduleVisibility}
                  isPro={state.plan === 'pro'}
                  onNavigate={navigateTo}
                  onStartSkillTest={(skillId) => {
                    setInitialTestSkillId(skillId);
                    navigateTo('skills');
                  }}
                  onApplyJob={handleApplyJob}
                  onOpenPricing={(context) => setCheckoutIntent({ kind: 'pro', context })}
                />
              )}

              {activeNav === 'skills' && (
                <SkillArenaView
                  skills={state.skills}
                  completedDayIds={state.completedDayIds}
                  customDailyPlan={state.customDailyPlan}
                  primaryRole={primaryRole}
                  entitlements={entitlements}
                  isPro={state.plan === 'pro'}
                  initialTestSkillId={initialTestSkillId}
                  onClearInitialTest={() => setInitialTestSkillId(null)}
                  onCompleteSkillTest={handleCompleteSkillTest}
                  onToggleWeeklyTrack={handleToggleWeeklyTrack}
                  onToggleDayTask={handleToggleDayTask}
                  onSaveAdaptivePlan={handleSaveAdaptivePlan}
                  onOpenPlanResource={handleOpenPlanResource}
                  onOpenPricing={(context) => setCheckoutIntent({ kind: 'pro', context })}
                  onNotify={notify}
                />
              )}

              {activeNav === 'roadmaps' && (
                <RoadmapsMentorshipView
                  plan={state.plan}
                  primaryRole={primaryRole}
                  secondaryRole={secondaryRole}
                  unlockedCourseIds={state.unlockedCourseIds}
                  completedStationIds={state.completedStationIds}
                  assignedMentorId={state.assignedMentorId}
                  onBuyCourse={(course: RoadmapCourse, finalPriceInr: number) =>
                    setCheckoutIntent({
                      kind: 'course',
                      courseId: course.id,
                      courseTitle: course.title,
                      priceInr: finalPriceInr,
                    })
                  }
                  onToggleStation={handleToggleStation}
                  onAssignMentor={(mentorId) =>
                    setState((prev) => ({ ...prev, assignedMentorId: mentorId }))
                  }
                  onBookMockWithMentor={(mentorId) => {
                    setFocusedMentorId(mentorId);
                    navigateTo('interviews');
                  }}
                  onOpenPricing={(context) => setCheckoutIntent({ kind: 'pro', context })}
                  onNotify={notify}
                />
              )}

              {activeNav === 'interviews' && (
                <MockInterviewsView
                  skills={state.skills}
                  audit={state.latestAudit}
                  primaryRole={primaryRole}
                  bookings={state.mockBookings}
                  entitlements={entitlements}
                  isPro={state.plan === 'pro'}
                  mockCredits={state.mockInterviewCredits}
                  focusedMentorId={focusedMentorId}
                  appliedAnnotationBookingIds={state.appliedMockAnnotationBookingIds}
                  onBookInterview={handleBookInterview}
                  onCompleteInterview={handleCompleteInterview}
                  onApplyAnnotationsToResume={handleApplyMockAnnotations}
                  onGoToSkillArena={() => navigateTo('skills')}
                  onGoToResumeAudit={() => navigateTo('onboarding')}
                  onOpenPaywall={(mentor) =>
                    setCheckoutIntent({
                      kind: 'single-mock',
                      mentorName: mentor.name,
                      priceInr:
                        state.plan === 'pro'
                          ? Math.round(mentor.singleSessionInr * 0.6)
                          : mentor.singleSessionInr,
                    })
                  }
                  onOpenPricing={(context) => setCheckoutIntent({ kind: 'pro', context })}
                  onNotify={notify}
                />
              )}

              {activeNav === 'languages' && (
                <LanguageStudioView
                  completedDrillIds={state.completedDrillIds}
                  isPro={state.plan === 'pro'}
                  onToggleDrill={handleToggleDrill}
                  onOpenPricing={(context) => setCheckoutIntent({ kind: 'pro', context })}
                  onNotify={notify}
                />
              )}

              {(activeNav === 'analytics' || activeNav === 'settings') && (
                <AnalyticsSettingsView
                  mode={activeNav}
                  displayName={state.displayName}
                  college={state.college}
                  degree={state.degree}
                  graduationYear={state.graduationYear}
                  primaryRole={primaryRole}
                  secondaryRole={secondaryRole}
                  readiness={readiness}
                  audit={state.latestAudit}
                  skills={state.skills}
                  completedDaysCount={state.completedDayIds.length}
                  completedDrillsCount={state.completedDrillIds.length}
                  completedStationsCount={state.completedStationIds.length}
                  matchedJobsCount={matchedJobs.length}
                  appliedJobIds={state.appliedJobIds}
                  mockBookings={state.mockBookings}
                  moduleVisibility={state.moduleVisibility}
                  cloudUserEmail={cloudUser.email ?? null}
                  onUpdateProfile={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                  onToggleModule={handleToggleModule}
                  onSignInGoogle={handleGoogleSignIn}
                  onSignOutGoogle={handleGoogleSignOut}
                  onNotify={notify}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Pricing & UPI Checkout Modal */}
      <PricingCheckoutModal
        intent={checkoutIntent}
        currentPlan={state.plan}
        onClose={() => setCheckoutIntent(null)}
        onCompleteProUpgrade={handleProUpgrade}
        onCompleteSingleMockPurchase={handleSingleMockPurchased}
        onCompleteCoursePurchase={handleCoursePurchased}
      />

      {/* Instant Toast Notification (bottom-center so it never obscures top-right controls) */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-md rounded-lg border border-cyan-400/45 bg-[#0D111A] shadow-xl shadow-black/60 px-4 py-3 text-xs text-slate-100"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PingalWorkspace />
    </ErrorBoundary>
  );
}
