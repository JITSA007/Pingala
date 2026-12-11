import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  BillingCycle,
  DomainTrack,
  MockInterviewBooking,
  ModuleVisibility,
  ResumeAuditResult,
  SkillNode,
  StudentWorkspaceState,
  SubscriptionPlan,
} from '../types/pingal';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function signInWithGoogle(): Promise<User> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;
function toSafeId(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned.length > 0 && SAFE_ID_RE.test(cleaned) ? cleaned : fallback;
}

function buildUserRootCreatePayload(
  uid: string,
  state: StudentWorkspaceState,
  track: DomainTrack,
  readinessIndex: number,
) {
  const boundedCourses = state.unlockedCourseIds.slice(0, 10).map((s) => s.slice(0, 80));
  return {
    ownerId: uid,
    displayName: state.displayName.trim().slice(0, 100) || 'Student',
    college: state.college.trim().slice(0, 120) || 'Not specified',
    degree: state.degree.trim().slice(0, 80) || 'Not specified',
    graduationYear: Math.min(2035, Math.max(2020, Math.round(state.graduationYear))),
    track,
    primaryRoleId: toSafeId(state.primaryRoleId, 'swe-fullstack'),
    secondaryRoleId: toSafeId(state.secondaryRoleId, 'apm-product'),
    plan: state.plan,
    planCycle: state.planCycle,
    scansUsed: Math.min(10000, Math.max(0, Math.round(state.scansUsed))),
    mockInterviewsCompleted: Math.min(500, Math.max(0, Math.round(state.mockInterviewsCompleted))),
    mockInterviewCredits: Math.min(500, Math.max(0, Math.round(state.mockInterviewCredits))),
    streakDays: Math.min(3650, Math.max(0, Math.round(state.streakDays))),
    readinessIndex: Math.min(100, Math.max(0, Math.round(readinessIndex))),
    assignedMentorId: toSafeId(state.assignedMentorId, 'mentor-arjun'),
    unlockedCourseIds: boundedCourses,
    moduleVisibility: {
      languageStudio: Boolean(state.moduleVisibility.languageStudio),
      courseMarketplace: Boolean(state.moduleVisibility.courseMarketplace),
      studyVault: Boolean(state.moduleVisibility.studyVault),
      jobFeed: Boolean(state.moduleVisibility.jobFeed),
      mockInterviews: Boolean(state.moduleVisibility.mockInterviews),
      analytics: Boolean(state.moduleVisibility.analytics),
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

/**
 * Hydrates saved student workspace data from Firestore when signing in on any device.
 * Returns null if this is the user's first time syncing to cloud.
 */
export async function loadWorkspaceFromCloud(
  uid: string,
): Promise<Partial<StudentWorkspaceState> | null> {
  const userRef = doc(db, 'users', uid);
  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return null;

    const u = userSnap.data();
    const patch: Partial<StudentWorkspaceState> = {
      displayName: typeof u.displayName === 'string' ? u.displayName : undefined,
      college:
        typeof u.college === 'string' && u.college !== 'Not specified' ? u.college : '',
      degree:
        typeof u.degree === 'string' && u.degree !== 'Not specified' ? u.degree : '',
      graduationYear: typeof u.graduationYear === 'number' ? u.graduationYear : undefined,
      primaryRoleId: typeof u.primaryRoleId === 'string' ? u.primaryRoleId : undefined,
      secondaryRoleId: typeof u.secondaryRoleId === 'string' ? u.secondaryRoleId : undefined,
      plan: (u.plan === 'pro' ? 'pro' : 'free') as SubscriptionPlan,
      planCycle: (
        u.planCycle === 'monthly' || u.planCycle === 'semester' ? u.planCycle : 'none'
      ) as BillingCycle,
      scansUsed: typeof u.scansUsed === 'number' ? u.scansUsed : undefined,
      mockInterviewsCompleted:
        typeof u.mockInterviewsCompleted === 'number' ? u.mockInterviewsCompleted : undefined,
      mockInterviewCredits:
        typeof u.mockInterviewCredits === 'number' ? u.mockInterviewCredits : undefined,
      streakDays: typeof u.streakDays === 'number' ? u.streakDays : undefined,
      assignedMentorId: typeof u.assignedMentorId === 'string' ? u.assignedMentorId : undefined,
      unlockedCourseIds: Array.isArray(u.unlockedCourseIds) ? u.unlockedCourseIds : undefined,
      moduleVisibility:
        u.moduleVisibility && typeof u.moduleVisibility === 'object'
          ? (u.moduleVisibility as ModuleVisibility)
          : undefined,
    };

    const progressSnap = await getDoc(doc(db, 'users', uid, 'dailyProgress', 'current'));
    if (progressSnap.exists()) {
      const p = progressSnap.data();
      if (Array.isArray(p.completedDayIds)) patch.completedDayIds = p.completedDayIds;
      if (Array.isArray(p.completedDrills)) patch.completedDrillIds = p.completedDrills;
      if (Array.isArray(p.appliedJobIds)) patch.appliedJobIds = p.appliedJobIds;
    }

    // Load recent mock bookings owned by this user
    const bookingsQuery = query(
      collection(db, 'users', uid, 'mockBookings'),
      where('ownerId', '==', uid),
    );
    const bookingsSnap = await getDocs(bookingsQuery);
    if (!bookingsSnap.empty) {
      patch.mockBookings = bookingsSnap.docs.map((d) => {
        const b = d.data();
        return {
          id: d.id,
          interviewerId: String(b.interviewerId || 'mentor-arjun'),
          interviewerName: String(b.interviewerName || 'Industry Mentor'),
          interviewerRole: 'Vetted Industry Interviewer',
          domain: b.domain === 'non-tech' ? 'non-tech' : 'tech',
          slotLabel: String(b.slotLabel || 'Scheduled Slot'),
          status: b.status === 'completed' ? 'completed' : 'scheduled',
          isFreeFirst: Boolean(b.isFreeFirst),
          bookedAt: new Date().toISOString().slice(0, 10),
        };
      });
    }

    return patch;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function syncWorkspaceToCloud(
  uid: string,
  state: StudentWorkspaceState,
  track: DomainTrack,
  readinessIndex: number,
): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  try {
    const existingSnap = await getDoc(userRef);
    const boundedCourses = state.unlockedCourseIds.slice(0, 10).map((s) => s.slice(0, 80));

    if (!existingSnap.exists()) {
      await setDoc(userRef, buildUserRootCreatePayload(uid, state, track, readinessIndex));
    } else {
      // Action 1: Profile & role preferences
      await updateDoc(userRef, {
        displayName: state.displayName.trim().slice(0, 100) || 'Student',
        college: state.college.trim().slice(0, 120) || 'Not specified',
        degree: state.degree.trim().slice(0, 80) || 'Not specified',
        graduationYear: Math.min(2035, Math.max(2020, Math.round(state.graduationYear))),
        track,
        primaryRoleId: toSafeId(state.primaryRoleId, 'swe-fullstack'),
        secondaryRoleId: toSafeId(state.secondaryRoleId, 'apm-product'),
        moduleVisibility: {
          languageStudio: Boolean(state.moduleVisibility.languageStudio),
          courseMarketplace: Boolean(state.moduleVisibility.courseMarketplace),
          studyVault: Boolean(state.moduleVisibility.studyVault),
          jobFeed: Boolean(state.moduleVisibility.jobFeed),
          mockInterviews: Boolean(state.moduleVisibility.mockInterviews),
          analytics: Boolean(state.moduleVisibility.analytics),
        },
        updatedAt: serverTimestamp(),
      });

      // Action 2: Progression metrics
      await updateDoc(userRef, {
        scansUsed: Math.min(10000, Math.max(0, Math.round(state.scansUsed))),
        mockInterviewsCompleted: Math.min(
          500,
          Math.max(0, Math.round(state.mockInterviewsCompleted)),
        ),
        mockInterviewCredits: Math.min(500, Math.max(0, Math.round(state.mockInterviewCredits))),
        streakDays: Math.min(3650, Math.max(0, Math.round(state.streakDays))),
        readinessIndex: Math.min(100, Math.max(0, Math.round(readinessIndex))),
        updatedAt: serverTimestamp(),
      });

      // Action 3: Plan entitlements & mentor assignment
      await updateDoc(userRef, {
        plan: state.plan,
        planCycle: state.planCycle,
        mockInterviewCredits: Math.min(500, Math.max(0, Math.round(state.mockInterviewCredits))),
        assignedMentorId: toSafeId(state.assignedMentorId, 'mentor-arjun'),
        unlockedCourseIds: boundedCourses,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const progressPath = `users/${uid}/dailyProgress/current`;
  const progressRef = doc(db, 'users', uid, 'dailyProgress', 'current');
  try {
    const progressSnap = await getDoc(progressRef);
    const completedDayIds = state.completedDayIds.slice(0, 60).map((s) => s.slice(0, 80));
    const completedDrills = state.completedDrillIds.slice(0, 40).map((s) => s.slice(0, 80));
    const appliedJobIds = state.appliedJobIds.slice(0, 50).map((s) => s.slice(0, 80));

    if (progressSnap.exists()) {
      await updateDoc(progressRef, {
        completedDayIds,
        completedDrills,
        appliedJobIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(progressRef, {
        ownerId: uid,
        completedDayIds,
        completedDrills,
        appliedJobIds,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, progressPath);
  }
}

async function ensureParentUserDoc(
  uid: string,
  state?: StudentWorkspaceState,
  track: DomainTrack = 'hybrid',
  readinessIndex = 50,
): Promise<boolean> {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  if (snap.exists()) return true;
  if (!state) return false;
  await setDoc(userRef, buildUserRootCreatePayload(uid, state, track, readinessIndex));
  return true;
}

export async function logResumeAuditToCloud(
  uid: string,
  audit: ResumeAuditResult,
  state?: StudentWorkspaceState,
  track: DomainTrack = 'hybrid',
  readinessIndex = 50,
): Promise<void> {
  const safeId = toSafeId(audit.id, `audit_${Date.now()}`);
  const path = `users/${uid}/resumes/${safeId}`;
  try {
    const hasParent = await ensureParentUserDoc(uid, state, track, readinessIndex);
    if (!hasParent) return;
    await setDoc(doc(db, 'users', uid, 'resumes', safeId), {
      ownerId: uid,
      fileName: audit.fileName.slice(0, 160),
      atsScore: Math.min(100, Math.max(0, Math.round(audit.atsScore))),
      summary: audit.summary.slice(0, 1200),
      strongSkills: audit.strongSkills.slice(0, 20).map((s) => s.slice(0, 80)),
      verifySkills: audit.verifySkills.slice(0, 20).map((s) => s.slice(0, 80)),
      missingSkills: audit.missingSkills.slice(0, 20).map((s) => s.slice(0, 80)),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function logSkillAssessmentToCloud(
  uid: string,
  skill: SkillNode,
  state?: StudentWorkspaceState,
  track: DomainTrack = 'hybrid',
  readinessIndex = 50,
): Promise<void> {
  const safeId = toSafeId(`${skill.id}_${Date.now()}`, `skill_${Date.now()}`);
  const path = `users/${uid}/skillAssessments/${safeId}`;
  try {
    const hasParent = await ensureParentUserDoc(uid, state, track, readinessIndex);
    if (!hasParent) return;
    await setDoc(doc(db, 'users', uid, 'skillAssessments', safeId), {
      ownerId: uid,
      skillName: skill.name.slice(0, 80),
      domain: skill.domain,
      score: Math.min(100, Math.max(0, Math.round(skill.score))),
      tier: skill.tier ?? 'Industry Ready',
      weekNumber: Math.min(52, Math.max(1, skill.weeklyScores.length)),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function logMockBookingToCloud(
  uid: string,
  booking: MockInterviewBooking,
  state?: StudentWorkspaceState,
  track: DomainTrack = 'hybrid',
  readinessIndex = 50,
): Promise<void> {
  const safeId = toSafeId(booking.id, `mock_${Date.now()}`);
  const path = `users/${uid}/mockBookings/${safeId}`;
  const bookingRef = doc(db, 'users', uid, 'mockBookings', safeId);
  try {
    const hasParent = await ensureParentUserDoc(uid, state, track, readinessIndex);
    if (!hasParent) return;
    const existingSnap = await getDoc(bookingRef);
    if (existingSnap.exists()) {
      await updateDoc(bookingRef, {
        status: booking.status,
        interviewScore: Math.min(
          100,
          Math.max(0, Math.round(booking.evaluation?.overallScore ?? 0)),
        ),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(bookingRef, {
        ownerId: uid,
        interviewerId: toSafeId(booking.interviewerId, 'mentor-arjun'),
        interviewerName: booking.interviewerName.slice(0, 100),
        domain: booking.domain.slice(0, 80),
        slotLabel: booking.slotLabel.slice(0, 80),
        status: 'scheduled',
        isFreeFirst: Boolean(booking.isFreeFirst),
        interviewScore: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
