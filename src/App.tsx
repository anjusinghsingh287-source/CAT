import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  BarChart3,
  Bot,
  CalendarDays,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquareText,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  advanceMistakeRevision,
  createAssessment,
  createJournalEntry,
  createMistake,
  createStrategy,
  createTask,
  createWatPiSession,
  deleteMistake,
  deleteTask,
  fetchAssessments,
  fetchJournal,
  fetchMistakes,
  fetchStrategies,
  fetchTasks,
  fetchUserProfile,
  fetchWatPiSessions,
  saveNewUserProfile,
  toggleTaskStatus,
  updateProfileMetrics,
  updateProfileSettings,
  updateStrategyStatus,
} from './lib/catData';
import { getTodayIso } from './lib/iimEngine';
import { exportStudyPlanPdf } from './lib/pdfExport';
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
} from './types/cat';
import { AuthGate } from './components/AuthGate';
import { OnboardingWizard } from './components/OnboardingWizard';
import { DashboardView } from './components/DashboardView';
import { PracticeArenaView } from './components/PracticeArenaView';
import { IimPredictorView } from './components/IimPredictorView';
import { RoadmapView } from './components/RoadmapView';
import { AnalyticsView } from './components/AnalyticsView';
import { AgentsConsoleView } from './components/AgentsConsoleView';
import { WatPiCoachView } from './components/WatPiCoachView';

type NavTab =
  | 'dashboard'
  | 'roadmap'
  | 'practice'
  | 'analytics'
  | 'iim'
  | 'agents'
  | 'watpi';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'roadmap', label: '2027 Roadmap', icon: CalendarDays },
  { id: 'practice', label: 'Practice Arena', icon: Target },
  { id: 'analytics', label: 'Analytics & Errors', icon: BarChart3 },
  { id: 'iim', label: 'IIM Predictor', icon: GraduationCap },
  { id: 'agents', label: '15 AI Agents', icon: Bot },
  { id: 'watpi', label: 'WAT-PI Coach', icon: MessageSquareText },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loadingData, setLoadingData] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [mistakes, setMistakes] = useState<MistakeEntry[]>([]);
  const [strategies, setStrategies] = useState<StrategyPlan[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [watpiSessions, setWatpiSessions] = useState<WatPiSession[]>([]);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [editingProfile, setEditingProfile] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [generatingStrategy, setGeneratingStrategy] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const showToast = useCallback((kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadWorkspace = useCallback(async (uid: string) => {
    setLoadingData(true);
    try {
      const p = await fetchUserProfile(uid);
      setProfile(p);
      if (p) {
        const [t, a, m, s, j, w] = await Promise.all([
          fetchTasks(uid),
          fetchAssessments(uid),
          fetchMistakes(uid),
          fetchStrategies(uid),
          fetchJournal(uid),
          fetchWatPiSessions(uid),
        ]);
        setTasks(t);
        setAssessments(a);
        setMistakes(m);
        setStrategies(s);
        setJournal(j);
        setWatpiSessions(w);
      }
    } catch (e) {
      showToast('err', e instanceof Error ? e.message : 'Unable to load workspace data.');
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProfile(null);
      setTasks([]);
      setAssessments([]);
      setMistakes([]);
      setStrategies([]);
      setJournal([]);
      setWatpiSessions([]);
      return;
    }
    loadWorkspace(user.uid);
  }, [authReady, user, loadWorkspace]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Google Sign-In failed.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('dashboard');
    setEditingProfile(false);
  };

  const bumpActivityMetrics = async (
    nextTasks: StudyTask[],
    nextAssessments: AssessmentRecord[],
    diagnosticDone?: boolean
  ) => {
    if (!user || !profile) return;
    const today = getTodayIso();
    let streak = profile.studyStreak;
    if (profile.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      streak = profile.lastActiveDate === yesterday ? streak + 1 : 1;
    } else if (streak === 0) {
      streak = 1;
    }

    const doneCount = nextTasks.filter((t) => t.status === 'completed').length;
    const taskPart = nextTasks.length > 0 ? (doneCount / nextTasks.length) * 50 : 0;
    const testPart = Math.min(35, nextAssessments.length * 7);
    const diagPart = diagnosticDone || profile.diagnosticCompleted ? 15 : 0;
    const progress = Math.min(100, Math.round((taskPart + testPart + diagPart) * 10) / 10);

    await updateProfileMetrics(user.uid, {
      studyStreak: streak,
      preparationProgress: progress,
      lastActiveDate: today,
      diagnosticCompleted: diagnosticDone ?? profile.diagnosticCompleted,
    });
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            studyStreak: streak,
            preparationProgress: progress,
            lastActiveDate: today,
            diagnosticCompleted: diagnosticDone ?? prev.diagnosticCompleted,
          }
        : prev
    );
  };

  const handleSaveProfile = async (
    input: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    if (profile) {
      await updateProfileSettings(user.uid, input);
      setProfile({ ...profile, ...input });
      setEditingProfile(false);
      showToast('ok', 'Aspirant profile and strategy settings updated.');
    } else {
      const created = await saveNewUserProfile(user.uid, input);
      setProfile(created);
      showToast('ok', 'Profile saved. Your CAT 2027 strategy workspace is ready.');
    }
  };

  const handleGenerateStrategy = async () => {
    if (!user || !profile) return;
    setGeneratingStrategy(true);
    try {
      const assessmentsSummary = assessments.length
        ? assessments
            .slice(0, 5)
            .map(
              (a) =>
                `${a.title}: raw ${a.rawScore}, acc ${a.accuracyPercent}%, est ${a.estimatedPercentile}%ile`
            )
            .join('; ')
        : 'Baseline starting state — no diagnostics completed yet.';
      const weakTopics = Array.from(
        new Set([
          ...assessments.flatMap((a) => a.weakTopics),
          ...mistakes.filter((m) => !m.resolved).map((m) => m.topic),
        ])
      ).slice(0, 12);

      const resp = await fetch('/api/ai/strategy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: {
            displayName: profile.displayName,
            targetPercentile: profile.targetPercentile,
            preparationDepth: profile.preparationDepth,
            operatingMode: profile.operatingMode,
            currentLevel: profile.currentLevel,
            graduationStream: profile.graduationStream,
            category: profile.category,
            gender: profile.gender,
            tenthPercent: profile.tenthPercent,
            twelfthPercent: profile.twelfthPercent,
            graduationPercent: profile.graduationPercent,
            workExMonths: profile.workExMonths,
            dailyStudyHours: profile.dailyStudyHours,
          },
          assessmentsSummary,
          weakTopics,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not generate strategy.');

      const status =
        profile.operatingMode === 'autonomous_approval' ? 'proposed' : 'approved';
      const newPlan = await createStrategy(user.uid, {
        title: String(data.title || 'CAT 2027 Adaptive Plan'),
        status,
        targetPercentile: profile.targetPercentile,
        phaseFocus: String(data.phaseFocus || 'Foundation'),
        rationale: String(data.rationale || ''),
        varcTarget: Number(data.varcTarget) || 38,
        dilrTarget: Number(data.dilrTarget) || 28,
        qaTarget: Number(data.qaTarget) || 32,
        priorityTopics: Array.isArray(data.priorityTopics) ? data.priorityTopics : [],
        weeklyHoursSplit: String(data.weeklyHoursSplit || 'VARC 35% / DILR 30% / QA 35%'),
        nextBestAction: String(data.nextBestAction || 'Complete baseline diagnostic.'),
      });
      setStrategies((prev) => [newPlan, ...prev]);

      if (Array.isArray(data.dailyTasks) && data.dailyTasks.length > 0) {
        const createdTasks: StudyTask[] = [];
        for (const t of data.dailyTasks.slice(0, 5)) {
          const ct = await createTask(user.uid, {
            title: String(t.title || 'CAT Practice Session'),
            section: (['VARC', 'DILR', 'QA', 'MOCK', 'REVISION', 'WAT_PI'].includes(t.section)
              ? t.section
              : 'QA') as TaskSection,
            topic: String(t.topic || 'Core'),
            estimatedMinutes: Number(t.estimatedMinutes) || 45,
            priority: (['high', 'medium', 'low'].includes(t.priority)
              ? t.priority
              : 'medium') as TaskPriority,
            sourceAgent: String(t.sourceAgent || 'Strategy Architect'),
            notes: String(t.notes || ''),
          });
          createdTasks.push(ct);
        }
        setTasks((prev) => [...createdTasks, ...prev]);
      }

      showToast(
        'ok',
        status === 'proposed'
          ? 'New strategy plan proposed with daily tasks. Review and approve above.'
          : 'Adaptive strategy and daily study tasks added to your dashboard.'
      );
    } catch (e) {
      showToast('err', e instanceof Error ? e.message : 'Strategy generation failed.');
    } finally {
      setGeneratingStrategy(false);
    }
  };

  const handleStrategyDecision = async (
    strategyId: string,
    status: 'approved' | 'archived'
  ) => {
    if (!user) return;
    await updateStrategyStatus(user.uid, strategyId, status);
    setStrategies((prev) =>
      prev.map((s) => (s.id === strategyId ? { ...s, status } : s))
    );
    showToast('ok', status === 'approved' ? 'Strategy approved as active plan.' : 'Proposal dismissed.');
  };

  const handleToggleTask = async (task: StudyTask) => {
    if (!user) return;
    const nextStatus: 'pending' | 'completed' =
      task.status === 'completed' ? 'pending' : 'completed';
    await toggleTaskStatus(user.uid, task.id, nextStatus);
    const updated: StudyTask[] = tasks.map((t) =>
      t.id === task.id ? { ...t, status: nextStatus } : t
    );
    setTasks(updated);
    await bumpActivityMetrics(updated, assessments);
  };

  const handleAddTask = async (input: {
    title: string;
    section: TaskSection;
    topic: string;
    estimatedMinutes: number;
    priority: TaskPriority;
  }) => {
    if (!user) return;
    const created = await createTask(user.uid, input);
    const updated = [created, ...tasks];
    setTasks(updated);
    showToast('ok', 'Task added to your plan.');
  };

  const handleDeleteTask = async (id: string) => {
    if (!user) return;
    await deleteTask(user.uid, id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSaveAssessment = async (
    record: Omit<AssessmentRecord, 'id' | 'ownerId' | 'createdAt'>
  ) => {
    if (!user) return;
    const saved = await createAssessment(user.uid, record);
    const updated = [saved, ...assessments];
    setAssessments(updated);
    await bumpActivityMetrics(
      tasks,
      updated,
      record.type === 'diagnostic' ? true : undefined
    );
    showToast('ok', `${record.title} saved to performance history.`);
  };

  const handleLogMistake = async (input: {
    section: 'VARC' | 'DILR' | 'QA';
    topic: string;
    questionSummary: string;
    errorType: ErrorType;
    correctionNote: string;
  }) => {
    if (!user) return;
    const created = await createMistake(user.uid, input);
    setMistakes((prev) => [created, ...prev]);
    showToast('ok', 'Logged to spaced revision error log.');
  };

  const handleAdvanceMistake = async (mistake: MistakeEntry, resolved: boolean) => {
    if (!user) return;
    await advanceMistakeRevision(user.uid, mistake, resolved);
    setMistakes((prev) =>
      prev.map((m) =>
        m.id === mistake.id
          ? { ...m, revisionStage: Math.min(5, m.revisionStage + 1), resolved }
          : m
      )
    );
  };

  const handleDeleteMistake = async (id: string) => {
    if (!user) return;
    await deleteMistake(user.uid, id);
    setMistakes((prev) => prev.filter((m) => m.id !== id));
  };

  const handleAddJournal = async (input: {
    hoursStudied: number;
    mood: JournalEntry['mood'];
    reflection: string;
  }) => {
    if (!user || !profile) return;
    let tip = 'Consistent reflection builds exam temperament. Prioritize one weak topic before mocks tomorrow.';
    try {
      const resp = await fetch('/api/ai/journal-tip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hoursStudied: input.hoursStudied,
          mood: input.mood,
          reflection: input.reflection,
          targetPercentile: profile.targetPercentile,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as { tip?: string };
        if (data.tip) tip = data.tip;
      }
    } catch {
      // Keep neutral fallback tip if coaching endpoint unavailable
    }
    const created = await createJournalEntry(user.uid, {
      date: getTodayIso(),
      hoursStudied: input.hoursStudied,
      mood: input.mood,
      reflection: input.reflection,
      aiCoachingTip: tip,
    });
    setJournal((prev) => [created, ...prev]);
    await bumpActivityMetrics(tasks, assessments);
    showToast('ok', 'Journal entry saved.');
  };

  const handleSaveWatPi = async (
    session: Omit<WatPiSession, 'id' | 'ownerId' | 'createdAt'>
  ) => {
    if (!user) return;
    const saved = await createWatPiSession(user.uid, session);
    setWatpiSessions((prev) => [saved, ...prev]);
    showToast('ok', `${session.mode} evaluation saved.`);
  };

  const handleExportPdf = () => {
    if (!profile) return;
    try {
      const filename = exportStudyPlanPdf({
        profile,
        strategies,
        tasks,
        assessments,
        mistakes,
      });
      showToast('ok', `Downloaded ${filename}`);
    } catch (e) {
      showToast('err', e instanceof Error ? e.message : 'Unable to export PDF.');
    }
  };

  if (!authReady || (user && loadingData && !profile)) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-6 h-6 animate-spin text-[#0f766e]" />
        <span className="text-sm font-medium">Loading CAT Strategy AI 2027...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthGate onSignIn={handleSignIn} error={authError} />;
  }

  if (!profile || editingProfile) {
    return (
      <OnboardingWizard
        initialDisplayName={user.displayName || 'CAT Aspirant'}
        existingProfile={editingProfile ? profile : null}
        onSave={handleSaveProfile}
        onCancel={editingProfile ? () => setEditingProfile(false) : undefined}
      />
    );
  }

  const activeNavLabel = NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[252px] shrink-0 bg-slate-900 text-slate-200 flex-col justify-between sticky top-0 h-screen border-r border-slate-800">
        <div>
          <div className="px-6 h-16 flex items-center border-b border-slate-800">
            <span
              className="text-lg font-bold tracking-tight text-white whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              CAT Strategy AI
            </span>
          </div>
          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0f766e] text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="px-2">
            <div className="text-sm font-medium text-white truncate">{profile.displayName}</div>
            <div className="text-xs text-slate-400 truncate">
              Target {profile.targetPercentile} · {profile.graduationStream}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <button
              onClick={() => setEditingProfile(true)}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white rounded-lg cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Profile & Settings
            </button>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Nav Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative w-64 bg-slate-900 text-slate-200 flex flex-col justify-between p-4 z-10">
            <div>
              <div className="flex items-center justify-between pb-4 mb-3 border-b border-slate-800">
                <span className="text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  CAT Strategy AI
                </span>
                <button
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation"
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                        active ? 'bg-[#0f766e] text-white' : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="space-y-1 pt-4 border-t border-slate-800">
              <button
                onClick={() => {
                  setEditingProfile(true);
                  setMobileNavOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 rounded-lg"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Profile & Settings
              </button>
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:bg-slate-800 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate">
              CAT 2027 <span className="mx-1.5 text-slate-300">/</span>{' '}
              <span className="font-medium text-slate-900">{activeNavLabel}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setEditingProfile(true)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Target {profile.targetPercentile}
            </button>
          </div>
        </header>

        {toast && (
          <div
            className={`mx-4 sm:mx-8 mt-4 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-3 border ${
              toast.kind === 'ok'
                ? 'bg-[#f0fdfa] border-[#0f766e]/30 text-[#0f766e]'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{toast.text}</span>
            <button
              onClick={() => setToast(null)}
              aria-label="Dismiss message"
              className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              profile={profile}
              tasks={tasks}
              assessments={assessments}
              strategies={strategies}
              journal={journal}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onGenerateStrategy={handleGenerateStrategy}
              generatingStrategy={generatingStrategy}
              onStrategyDecision={handleStrategyDecision}
              onAddJournal={handleAddJournal}
              onNavigate={(tab) => setActiveTab(tab as NavTab)}
              onExportPdf={handleExportPdf}
            />
          )}

          {activeTab === 'roadmap' && (
            <RoadmapView
              profile={profile}
              strategies={strategies}
              onGenerateStrategy={handleGenerateStrategy}
              generating={generatingStrategy}
              onStrategyDecision={handleStrategyDecision}
              onExportPdf={handleExportPdf}
            />
          )}

          {activeTab === 'practice' && (
            <PracticeArenaView
              profile={profile}
              onSaveAssessment={handleSaveAssessment}
              onLogMistake={handleLogMistake}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              assessments={assessments}
              mistakes={mistakes}
              onAddMistake={handleLogMistake}
              onAdvanceMistake={handleAdvanceMistake}
              onDeleteMistake={handleDeleteMistake}
            />
          )}

          {activeTab === 'iim' && (
            <IimPredictorView profile={profile} assessments={assessments} />
          )}

          {activeTab === 'agents' && (
            <AgentsConsoleView profile={profile} assessments={assessments} />
          )}

          {activeTab === 'watpi' && (
            <WatPiCoachView
              profile={profile}
              sessions={watpiSessions}
              onSaveSession={handleSaveWatPi}
            />
          )}
        </main>
      </div>
    </div>
  );
}
