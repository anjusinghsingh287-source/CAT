import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Circle,
  Download,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AssessmentRecord,
  GENERATED_IMAGES,
  JournalEntry,
  StrategyPlan,
  StudyTask,
  TaskPriority,
  TaskSection,
  UserProfile,
} from '../types/cat';

interface DashboardViewProps {
  profile: UserProfile;
  tasks: StudyTask[];
  assessments: AssessmentRecord[];
  strategies: StrategyPlan[];
  journal: JournalEntry[];
  onToggleTask: (task: StudyTask) => Promise<void>;
  onAddTask: (task: {
    title: string;
    section: TaskSection;
    topic: string;
    estimatedMinutes: number;
    priority: TaskPriority;
  }) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onGenerateStrategy: () => Promise<void>;
  generatingStrategy: boolean;
  onStrategyDecision: (strategyId: string, status: 'approved' | 'archived') => Promise<void>;
  onAddJournal: (entry: {
    hoursStudied: number;
    mood: JournalEntry['mood'];
    reflection: string;
  }) => Promise<void>;
  onNavigate: (tab: string) => void;
  onExportPdf: () => void;
}

export function DashboardView({
  profile,
  tasks,
  assessments,
  strategies,
  journal,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onGenerateStrategy,
  generatingStrategy,
  onStrategyDecision,
  onAddJournal,
  onNavigate,
  onExportPdf,
}: DashboardViewProps) {
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSection, setNewSection] = useState<TaskSection>('QA');
  const [newTopic, setNewTopic] = useState('Arithmetic');
  const [newMinutes, setNewMinutes] = useState(45);
  const [newPriority, setNewPriority] = useState<TaskPriority>('high');
  const [addingTask, setAddingTask] = useState(false);

  const [hoursStudied, setHoursStudied] = useState(profile.dailyStudyHours);
  const [mood, setMood] = useState<JournalEntry['mood']>('focused');
  const [reflection, setReflection] = useState('');
  const [savingJournal, setSavingJournal] = useState(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const mockCount = assessments.filter((a) => a.type === 'mock' || a.type === 'diagnostic').length;

  const latestAssessment = assessments[0];
  const avgSection = (key: 'varcScore' | 'dilrScore' | 'qaScore') => {
    const valid = assessments.filter((a) => a.section === 'ALL' || a[key] !== 0);
    if (!valid.length) return null;
    const sum = valid.reduce((acc, a) => acc + a[key], 0);
    return Math.round((sum / valid.length) * 10) / 10;
  };

  const varcAvg = avgSection('varcScore');
  const dilrAvg = avgSection('dilrScore');
  const qaAvg = avgSection('qaScore');

  const approvedStrategy = strategies.find((s) => s.status === 'approved');
  const pendingStrategy = strategies.find((s) => s.status === 'proposed');

  const filteredTasks = tasks.filter((t) =>
    taskFilter === 'all' ? true : t.status === taskFilter
  );

  const chartData = [
    {
      section: 'VARC',
      score: varcAvg ?? 0,
      target: approvedStrategy?.varcTarget ?? 38,
    },
    {
      section: 'DILR',
      score: dilrAvg ?? 0,
      target: approvedStrategy?.dilrTarget ?? 28,
    },
    {
      section: 'QA',
      score: qaAvg ?? 0,
      target: approvedStrategy?.qaTarget ?? 32,
    },
  ];

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAddingTask(true);
    try {
      await onAddTask({
        title: newTitle.trim(),
        section: newSection,
        topic: newTopic.trim() || 'General',
        estimatedMinutes: newMinutes,
        priority: newPriority,
      });
      setNewTitle('');
      setShowAddTask(false);
    } finally {
      setAddingTask(false);
    }
  };

  const handleJournalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reflection.trim()) return;
    setSavingJournal(true);
    try {
      await onAddJournal({ hoursStudied, mood, reflection: reflection.trim() });
      setReflection('');
    } finally {
      setSavingJournal(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Hero Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-6 lg:p-7 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#0f766e] mb-1">
              CAT 2027 Preparation · {profile.operatingMode.replace(/_/g, ' ')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Welcome back, {profile.displayName}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              {approvedStrategy
                ? `Active phase: ${approvedStrategy.phaseFocus}. Next best action: ${approvedStrategy.nextBestAction}`
                : 'Complete a baseline diagnostic or let the Strategy Orchestrator generate your personalized roadmap and daily tasks.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onGenerateStrategy}
              disabled={generatingStrategy}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {generatingStrategy && <Loader2 className="w-4 h-4 animate-spin" />}
              {generatingStrategy ? 'Orchestrating Strategy...' : 'Generate Adaptive Plan'}
            </button>
            <button
              onClick={() => onNavigate('practice')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {profile.diagnosticCompleted ? 'Take Practice Set' : 'Run Baseline Diagnostic'}
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <button
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Export Plan PDF
            </button>
          </div>
        </div>

        <div className="xl:col-span-4 relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[180px]">
          <img
            src={GENERATED_IMAGES.studyDesk}
            alt="Minimalist CAT preparation study desk with reading comprehension essays and notebook"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent p-5 flex flex-col justify-end text-white">
            <div className="text-xs text-teal-200 mb-0.5">Daily Commitment</div>
            <div className="text-xl font-semibold font-mono tabular-nums">
              {profile.dailyStudyHours} hrs / day
            </div>
            <div className="text-xs text-slate-300 mt-0.5">
              {profile.graduationStream} · {profile.workExMonths}m work ex · {profile.category.replace('_', '-').toUpperCase()}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs text-slate-500">Target Percentile</div>
          <div className="text-3xl font-semibold text-slate-900 font-mono tabular-nums mt-1">
            {profile.targetPercentile}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {latestAssessment
              ? `Latest est: ${latestAssessment.estimatedPercentile}%ile`
              : 'Illustrative target'}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Preparation Progress</div>
          <div className="text-3xl font-semibold text-slate-900 font-mono tabular-nums mt-1">
            {Math.round(profile.preparationProgress)}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {tasks.length > 0
              ? `${completedTasks} of ${tasks.length} tasks done`
              : 'Starting baseline'}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Mock & Diagnostic Tests</div>
          <div className="text-3xl font-semibold text-slate-900 font-mono tabular-nums mt-1">
            {mockCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {assessments.length} total sessions logged
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Study Streak</div>
          <div className="text-3xl font-semibold text-slate-900 font-mono tabular-nums mt-1">
            {profile.studyStreak} <span className="text-base font-normal text-slate-500">days</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">Updated on daily activity</div>
        </div>
      </div>

      {/* Autonomous Strategy Approval Card (when proposed plan exists) */}
      {pendingStrategy && (
        <div className="bg-[#f0fdfa] border border-[#0f766e]/30 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-xs font-semibold text-[#0f766e]">
              Strategy Proposal Awaiting Your Approval · {pendingStrategy.phaseFocus}
            </p>
            <h3 className="text-lg font-semibold text-slate-900">{pendingStrategy.title}</h3>
            <p className="text-sm text-slate-700 leading-relaxed">{pendingStrategy.rationale}</p>
            <p className="text-xs text-slate-600">
              Weekly split: {pendingStrategy.weeklyHoursSplit} · Priorities:{' '}
              {pendingStrategy.priorityTopics.slice(0, 5).join(', ')}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => onStrategyDecision(pendingStrategy.id, 'approved')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              Approve Plan
            </button>
            <button
              onClick={() => onStrategyDecision(pendingStrategy.id, 'archived')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Split: Today's AI Tasks & Section-wise Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tasks Column */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Today&apos;s AI Tasks</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Coordinated by Strategy Architect and section experts
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
                {(['all', 'pending', 'completed'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setTaskFilter(f)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
                      taskFilter === f
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowAddTask((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Task
              </button>
            </div>
          </div>

          {showAddTask && (
            <form
              onSubmit={handleTaskSubmit}
              className="mb-5 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
            >
              <input
                type="text"
                required
                maxLength={140}
                placeholder="e.g., Solve 2 Reading Comprehension passages"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f766e]"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <select
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value as TaskSection)}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="VARC">VARC</option>
                  <option value="DILR">DILR</option>
                  <option value="QA">QA</option>
                  <option value="MOCK">MOCK</option>
                  <option value="REVISION">REVISION</option>
                  <option value="WAT_PI">WAT-PI</option>
                </select>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="Topic"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={newMinutes}
                  onChange={(e) => setNewMinutes(Number(e.target.value))}
                  className="px-2.5 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                />
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="high">High priority</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddTask(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingTask}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg cursor-pointer"
                >
                  {addingTask ? 'Saving...' : 'Save Task'}
                </button>
              </div>
            </form>
          )}

          {filteredTasks.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
              <p className="text-sm text-slate-600 mb-3">
                No study tasks in this view yet.
              </p>
              <button
                onClick={onGenerateStrategy}
                disabled={generatingStrategy}
                className="px-4 py-2 text-xs font-semibold text-[#0f766e] bg-[#f0fdfa] hover:bg-teal-100/70 rounded-lg transition-colors cursor-pointer"
              >
                Generate AI Study Tasks
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredTasks.map((task) => {
                const done = task.status === 'completed';
                return (
                  <li
                    key={task.id}
                    className="py-3.5 flex items-start justify-between gap-3 group"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {done ? (
                        <CheckCircle2 className="w-4.5 h-4.5 text-[#15803d] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4.5 h-4.5 text-slate-300 group-hover:text-[#0f766e] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium ${
                            done ? 'text-slate-400 line-through' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {task.section} · {task.topic} ·{' '}
                          <span className="font-mono tabular-nums">{task.estimatedMinutes} min</span>{' '}
                          · {task.sourceAgent}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 opacity-60 hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Section-wise Performance */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Section-wise Performance</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Current average raw score vs. target strategy benchmarks
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 border-y border-slate-100 py-4">
            {[
              { label: 'VARC', val: varcAvg },
              { label: 'DILR', val: dilrAvg },
              { label: 'QA', val: qaAvg },
            ].map((s) => (
              <div key={s.label}>
                <div className="text-xs text-slate-500">{s.label}</div>
                <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                  {s.val === null ? '—' : s.val}
                </div>
                <div className="text-[11px] text-slate-400">
                  {s.val === null ? 'Awaiting test' : 'avg raw'}
                </div>
              </div>
            ))}
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="section" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" name="Current Score" fill="#0f766e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="target" name="Target Benchmark" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Compact Preparation Journal */}
          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-sm font-semibold text-slate-900 mb-2">Preparation Journal</h4>
            <form onSubmit={handleJournalSubmit} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={24}
                  step={0.5}
                  value={hoursStudied}
                  onChange={(e) => setHoursStudied(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                  aria-label="Hours studied"
                />
                <span className="text-xs text-slate-500">hrs</span>
                <select
                  value={mood}
                  onChange={(e) => setMood(e.target.value as JournalEntry['mood'])}
                  className="ml-auto px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="focused">Focused</option>
                  <option value="confident">Confident</option>
                  <option value="steady">Steady</option>
                  <option value="fatigued">Fatigued</option>
                </select>
              </div>
              <textarea
                rows={2}
                maxLength={1200}
                placeholder="Log what clicked today and what slowed you down..."
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f766e]"
              />
              <button
                type="submit"
                disabled={savingJournal || !reflection.trim()}
                className="w-full py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {savingJournal ? 'Saving & Getting Coaching Note...' : 'Save Journal Entry'}
              </button>
            </form>

            {journal[0] && (
              <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <div className="text-[11px] text-slate-500 mb-1">
                  Latest · {journal[0].date} · {journal[0].hoursStudied} hrs · {journal[0].mood}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{journal[0].aiCoachingTip}</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
