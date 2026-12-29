import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AssessmentRecord,
  ErrorType,
  JournalEntry,
  MistakeEntry,
  StrategyPlan,
  StudyTask,
  TaskPriority,
  TaskSection,
  UserProfile,
  WatPiSession,
} from '../types/cat';
import { getTodayIso } from './iimEngine';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveNewUserProfile(
  uid: string,
  input: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const payload = {
    ownerId: uid,
    displayName: (input.displayName || 'CAT Aspirant').trim().slice(0, 100),
    usageMode: input.usageMode,
    platformScope: input.platformScope,
    operatingMode: input.operatingMode,
    targetPercentile: input.targetPercentile,
    preparationDepth: input.preparationDepth,
    currentLevel: input.currentLevel,
    graduationStream: input.graduationStream,
    category: input.category,
    gender: input.gender,
    tenthPercent: clamp(Number(input.tenthPercent), 0, 100),
    twelfthPercent: clamp(Number(input.twelfthPercent), 0, 100),
    graduationPercent: clamp(Number(input.graduationPercent), 0, 100),
    workExMonths: Math.round(clamp(Number(input.workExMonths), 0, 120)),
    dailyStudyHours: clamp(Number(input.dailyStudyHours), 1, 14),
    studyStreak: Math.round(clamp(Number(input.studyStreak), 0, 365)),
    preparationProgress: clamp(Number(input.preparationProgress), 0, 100),
    lastActiveDate: (input.lastActiveDate || getTodayIso()).slice(0, 20),
    diagnosticCompleted: Boolean(input.diagnosticCompleted),
    onboardingCompleted: Boolean(input.onboardingCompleted),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid), payload);
    return { ...input, ownerId: uid };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateProfileSettings(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'usageMode'
      | 'platformScope'
      | 'operatingMode'
      | 'targetPercentile'
      | 'preparationDepth'
      | 'currentLevel'
      | 'graduationStream'
      | 'category'
      | 'gender'
      | 'tenthPercent'
      | 'twelfthPercent'
      | 'graduationPercent'
      | 'workExMonths'
      | 'dailyStudyHours'
      | 'onboardingCompleted'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.displayName !== undefined) clean.displayName = updates.displayName.trim().slice(0, 100) || 'CAT Aspirant';
  if (updates.usageMode !== undefined) clean.usageMode = updates.usageMode;
  if (updates.platformScope !== undefined) clean.platformScope = updates.platformScope;
  if (updates.operatingMode !== undefined) clean.operatingMode = updates.operatingMode;
  if (updates.targetPercentile !== undefined) clean.targetPercentile = updates.targetPercentile;
  if (updates.preparationDepth !== undefined) clean.preparationDepth = updates.preparationDepth;
  if (updates.currentLevel !== undefined) clean.currentLevel = updates.currentLevel;
  if (updates.graduationStream !== undefined) clean.graduationStream = updates.graduationStream;
  if (updates.category !== undefined) clean.category = updates.category;
  if (updates.gender !== undefined) clean.gender = updates.gender;
  if (updates.tenthPercent !== undefined) clean.tenthPercent = clamp(Number(updates.tenthPercent), 0, 100);
  if (updates.twelfthPercent !== undefined) clean.twelfthPercent = clamp(Number(updates.twelfthPercent), 0, 100);
  if (updates.graduationPercent !== undefined) clean.graduationPercent = clamp(Number(updates.graduationPercent), 0, 100);
  if (updates.workExMonths !== undefined) clean.workExMonths = Math.round(clamp(Number(updates.workExMonths), 0, 120));
  if (updates.dailyStudyHours !== undefined) clean.dailyStudyHours = clamp(Number(updates.dailyStudyHours), 1, 14);
  if (updates.onboardingCompleted !== undefined) clean.onboardingCompleted = Boolean(updates.onboardingCompleted);

  try {
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateProfileMetrics(
  uid: string,
  metrics: Partial<
    Pick<UserProfile, 'studyStreak' | 'preparationProgress' | 'lastActiveDate' | 'diagnosticCompleted'>
  >
): Promise<void> {
  const path = `users/${uid}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (metrics.studyStreak !== undefined) clean.studyStreak = Math.round(clamp(metrics.studyStreak, 0, 365));
  if (metrics.preparationProgress !== undefined)
    clean.preparationProgress = clamp(Math.round(metrics.preparationProgress * 10) / 10, 0, 100);
  if (metrics.lastActiveDate !== undefined) clean.lastActiveDate = metrics.lastActiveDate.slice(0, 20);
  if (metrics.diagnosticCompleted !== undefined) clean.diagnosticCompleted = Boolean(metrics.diagnosticCompleted);

  try {
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Study Tasks ---
export async function fetchTasks(uid: string): Promise<StudyTask[]> {
  const path = `users/${uid}/tasks`;
  try {
    const q = query(
      collection(db, 'users', uid, 'tasks'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyTask, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createTask(
  uid: string,
  input: {
    title: string;
    section: TaskSection;
    topic: string;
    estimatedMinutes: number;
    priority: TaskPriority;
    scheduledDate?: string;
    sourceAgent?: string;
    notes?: string;
  }
): Promise<StudyTask> {
  const id = makeId('task');
  const path = `users/${uid}/tasks/${id}`;
  const scheduledDate = (input.scheduledDate || getTodayIso()).slice(0, 20);
  const clean = {
    ownerId: uid,
    title: input.title.trim().slice(0, 140) || 'Study Task',
    section: input.section,
    topic: input.topic.trim().slice(0, 80) || 'General',
    estimatedMinutes: Math.round(clamp(input.estimatedMinutes, 5, 300)),
    priority: input.priority,
    status: 'pending' as const,
    scheduledDate,
    sourceAgent: (input.sourceAgent || 'Strategy Architect').trim().slice(0, 60),
    notes: (input.notes || '').trim().slice(0, 500),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'tasks', id), clean);
    return { id, ...clean, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleTaskStatus(
  uid: string,
  taskId: string,
  status: 'pending' | 'completed'
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteTask(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Assessments ---
export async function fetchAssessments(uid: string): Promise<AssessmentRecord[]> {
  const path = `users/${uid}/assessments`;
  try {
    const q = query(
      collection(db, 'users', uid, 'assessments'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssessmentRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createAssessment(
  uid: string,
  input: Omit<AssessmentRecord, 'id' | 'ownerId' | 'createdAt'>
): Promise<AssessmentRecord> {
  const id = makeId('asmt');
  const path = `users/${uid}/assessments/${id}`;
  const clean = {
    ownerId: uid,
    title: input.title.trim().slice(0, 120) || 'CAT Assessment',
    type: input.type,
    section: input.section,
    totalQuestions: Math.round(clamp(input.totalQuestions, 1, 100)),
    correctCount: Math.round(clamp(input.correctCount, 0, 100)),
    wrongCount: Math.round(clamp(input.wrongCount, 0, 100)),
    skippedCount: Math.round(clamp(input.skippedCount, 0, 100)),
    rawScore: clamp(input.rawScore, -100, 300),
    estimatedPercentile: clamp(input.estimatedPercentile, 0, 100),
    varcScore: clamp(input.varcScore, -30, 100),
    dilrScore: clamp(input.dilrScore, -30, 100),
    qaScore: clamp(input.qaScore, -30, 100),
    durationMinutes: Math.round(clamp(input.durationMinutes, 1, 240)),
    accuracyPercent: clamp(input.accuracyPercent, 0, 100),
    weakTopics: input.weakTopics.map((w) => String(w).slice(0, 60)).slice(0, 10),
    aiSummary: input.aiSummary.trim().slice(0, 1500),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'assessments', id), clean);
    return { id, ...clean, createdAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// --- Mistakes / Error Log ---
export async function fetchMistakes(uid: string): Promise<MistakeEntry[]> {
  const path = `users/${uid}/mistakes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'mistakes'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MistakeEntry, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createMistake(
  uid: string,
  input: {
    section: 'VARC' | 'DILR' | 'QA';
    topic: string;
    questionSummary: string;
    errorType: ErrorType;
    correctionNote: string;
  }
): Promise<MistakeEntry> {
  const id = makeId('mist');
  const path = `users/${uid}/mistakes/${id}`;
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const clean = {
    ownerId: uid,
    section: input.section,
    topic: input.topic.trim().slice(0, 80) || 'General',
    questionSummary: input.questionSummary.trim().slice(0, 400) || 'Error entry',
    errorType: input.errorType,
    correctionNote: input.correctionNote.trim().slice(0, 600),
    revisionStage: 1,
    nextReviewDate: tomorrow,
    resolved: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'mistakes', id), clean);
    return { id, ...clean, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function advanceMistakeRevision(
  uid: string,
  mistake: MistakeEntry,
  resolved: boolean
): Promise<void> {
  const path = `users/${uid}/mistakes/${mistake.id}`;
  const intervals = [1, 3, 7, 14, 21, 30];
  const nextStage = Math.min(5, mistake.revisionStage + 1);
  const days = intervals[nextStage] ?? 14;
  const nextDate = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  try {
    await updateDoc(doc(db, 'users', uid, 'mistakes', mistake.id), {
      revisionStage: nextStage,
      nextReviewDate: nextDate,
      resolved,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMistake(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/mistakes/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'mistakes', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Strategies ---
export async function fetchStrategies(uid: string): Promise<StrategyPlan[]> {
  const path = `users/${uid}/strategies`;
  try {
    const q = query(
      collection(db, 'users', uid, 'strategies'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StrategyPlan, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createStrategy(
  uid: string,
  input: Omit<StrategyPlan, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<StrategyPlan> {
  const id = makeId('strat');
  const path = `users/${uid}/strategies/${id}`;
  const clean = {
    ownerId: uid,
    title: input.title.trim().slice(0, 120) || 'Adaptive Strategy',
    status: input.status,
    targetPercentile: input.targetPercentile.trim().slice(0, 10) || '99+',
    phaseFocus: input.phaseFocus.trim().slice(0, 120) || 'Foundation',
    rationale: input.rationale.trim().slice(0, 1200),
    varcTarget: clamp(input.varcTarget, 0, 100),
    dilrTarget: clamp(input.dilrTarget, 0, 100),
    qaTarget: clamp(input.qaTarget, 0, 100),
    priorityTopics: input.priorityTopics.map((t) => String(t).slice(0, 60)).slice(0, 12),
    weeklyHoursSplit: input.weeklyHoursSplit.trim().slice(0, 120),
    nextBestAction: input.nextBestAction.trim().slice(0, 300),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'strategies', id), clean);
    return { id, ...clean, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateStrategyStatus(
  uid: string,
  strategyId: string,
  status: 'approved' | 'archived'
): Promise<void> {
  const path = `users/${uid}/strategies/${strategyId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'strategies', strategyId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Journal ---
export async function fetchJournal(uid: string): Promise<JournalEntry[]> {
  const path = `users/${uid}/journal`;
  try {
    const q = query(
      collection(db, 'users', uid, 'journal'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JournalEntry, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createJournalEntry(
  uid: string,
  input: Omit<JournalEntry, 'id' | 'ownerId' | 'createdAt'>
): Promise<JournalEntry> {
  const id = makeId('jrnl');
  const path = `users/${uid}/journal/${id}`;
  const clean = {
    ownerId: uid,
    date: (input.date || getTodayIso()).slice(0, 20),
    hoursStudied: clamp(input.hoursStudied, 0, 24),
    mood: input.mood,
    reflection: input.reflection.trim().slice(0, 1200),
    aiCoachingTip: input.aiCoachingTip.trim().slice(0, 800),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'journal', id), clean);
    return { id, ...clean, createdAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// --- WAT-PI Sessions ---
export async function fetchWatPiSessions(uid: string): Promise<WatPiSession[]> {
  const path = `users/${uid}/watpi`;
  try {
    const q = query(
      collection(db, 'users', uid, 'watpi'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WatPiSession, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createWatPiSession(
  uid: string,
  input: Omit<WatPiSession, 'id' | 'ownerId' | 'createdAt'>
): Promise<WatPiSession> {
  const id = makeId('watpi');
  const path = `users/${uid}/watpi/${id}`;
  const clean = {
    ownerId: uid,
    mode: input.mode,
    prompt: input.prompt.trim().slice(0, 500),
    response: input.response.trim().slice(0, 3000),
    score: clamp(input.score, 0, 100),
    feedback: input.feedback.trim().slice(0, 2000),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'watpi', id), clean);
    return { id, ...clean, createdAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
