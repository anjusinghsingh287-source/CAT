export type UsageMode = 'personal' | 'saas' | 'both';
export type PlatformScope = 'web' | 'web_mobile' | 'all';
export type OperatingMode = 'manual' | 'ai_assisted' | 'autonomous_approval';
export type TargetPercentile = '90+' | '95+' | '99+' | '99.9+';
export type PreparationDepth = 'foundation' | 'complete' | 'advanced';
export type CurrentLevel = 'beginner' | 'intermediate' | 'advanced';
export type GraduationStream =
  | 'engineering'
  | 'commerce'
  | 'arts'
  | 'science'
  | 'management'
  | 'other';
export type ReservationCategory = 'general' | 'obc_ncl' | 'ews' | 'sc' | 'st' | 'pwd';
export type Gender = 'male' | 'female' | 'other';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  usageMode: UsageMode;
  platformScope: PlatformScope;
  operatingMode: OperatingMode;
  targetPercentile: TargetPercentile;
  preparationDepth: PreparationDepth;
  currentLevel: CurrentLevel;
  graduationStream: GraduationStream;
  category: ReservationCategory;
  gender: Gender;
  tenthPercent: number;
  twelfthPercent: number;
  graduationPercent: number;
  workExMonths: number;
  dailyStudyHours: number;
  studyStreak: number;
  preparationProgress: number;
  lastActiveDate: string;
  diagnosticCompleted: boolean;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TaskSection = 'VARC' | 'DILR' | 'QA' | 'MOCK' | 'REVISION' | 'WAT_PI';
export type TaskPriority = 'high' | 'medium' | 'low';

export interface StudyTask {
  id: string;
  ownerId: string;
  title: string;
  section: TaskSection;
  topic: string;
  estimatedMinutes: number;
  priority: TaskPriority;
  status: 'pending' | 'completed';
  scheduledDate: string;
  sourceAgent: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssessmentRecord {
  id: string;
  ownerId: string;
  title: string;
  type: 'diagnostic' | 'sectional' | 'mock' | 'practice';
  section: 'ALL' | 'VARC' | 'DILR' | 'QA';
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  rawScore: number;
  estimatedPercentile: number;
  varcScore: number;
  dilrScore: number;
  qaScore: number;
  durationMinutes: number;
  accuracyPercent: number;
  weakTopics: string[];
  aiSummary: string;
  createdAt?: unknown;
}

export type ErrorType = 'conceptual' | 'silly' | 'time_pressure' | 'misread' | 'option_trap';

export interface MistakeEntry {
  id: string;
  ownerId: string;
  section: 'VARC' | 'DILR' | 'QA';
  topic: string;
  questionSummary: string;
  errorType: ErrorType;
  correctionNote: string;
  revisionStage: number;
  nextReviewDate: string;
  resolved: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StrategyPlan {
  id: string;
  ownerId: string;
  title: string;
  status: 'proposed' | 'approved' | 'archived';
  targetPercentile: string;
  phaseFocus: string;
  rationale: string;
  varcTarget: number;
  dilrTarget: number;
  qaTarget: number;
  priorityTopics: string[];
  weeklyHoursSplit: string;
  nextBestAction: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JournalEntry {
  id: string;
  ownerId: string;
  date: string;
  hoursStudied: number;
  mood: 'focused' | 'confident' | 'steady' | 'fatigued';
  reflection: string;
  aiCoachingTip: string;
  createdAt?: unknown;
}

export interface WatPiSession {
  id: string;
  ownerId: string;
  mode: 'WAT' | 'PI';
  prompt: string;
  response: string;
  score: number;
  feedback: string;
  createdAt?: unknown;
}

export interface GeneratedQuestion {
  id: string;
  section: 'VARC' | 'DILR' | 'QA';
  topic: string;
  difficulty: 'foundation' | 'moderate' | 'cat_level';
  passageOrContext?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  timeTargetSeconds: number;
  pyqPatternRef?: string;
}

export interface SpecializedAgent {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  responsibility: string;
  category: 'Profiling' | 'Section Experts' | 'Testing & PYQ' | 'Analytics' | 'Admissions';
  samplePrompt: string;
}

export const SPECIALIZED_AGENTS: SpecializedAgent[] = [
  {
    id: 1,
    slug: 'student-profile',
    name: 'Student Profile Agent',
    shortName: 'Profile',
    responsibility: 'Analyze academics, graduation stream, diversity, and work experience baseline.',
    category: 'Profiling',
    samplePrompt: 'Evaluate my academic profile strengths and diversity advantage for top IIMs.',
  },
  {
    id: 2,
    slug: 'cat-syllabus',
    name: 'CAT Syllabus Agent',
    shortName: 'Syllabus',
    responsibility: 'Map complete VARC, DILR, and QA topic weightage using CAT 2026 as reference.',
    category: 'Profiling',
    samplePrompt: 'List the highest-ROI QA and DILR topics for my target percentile.',
  },
  {
    id: 3,
    slug: 'diagnostic',
    name: 'Diagnostic Agent',
    shortName: 'Diagnostic',
    responsibility: 'Assess baseline section-wise ability, accuracy ceiling, and time traps.',
    category: 'Profiling',
    samplePrompt: 'Interpret my latest diagnostic scores and suggest where to focus first.',
  },
  {
    id: 4,
    slug: 'strategy-architect',
    name: 'Strategy Architect',
    shortName: 'Strategy',
    responsibility: 'Build the monthly preparation roadmap and daily time-blocked execution plan.',
    category: 'Profiling',
    samplePrompt: 'Redesign my weekly study hours split to close my weakest section gap.',
  },
  {
    id: 5,
    slug: 'varc-expert',
    name: 'VARC Expert Agent',
    shortName: 'VARC',
    responsibility: 'Deep reading comprehension strategy, inference elimination, and VA accuracy.',
    category: 'Section Experts',
    samplePrompt: 'Give me an elimination framework for dense philosophy RC passages.',
  },
  {
    id: 6,
    slug: 'dilr-expert',
    name: 'DILR Expert Agent',
    shortName: 'DILR',
    responsibility: 'Set selection heuristics, arrangement grids, games, and data interpretation.',
    category: 'Section Experts',
    samplePrompt: 'How should I choose the first 2 sets in the opening 5 minutes of DILR?',
  },
  {
    id: 7,
    slug: 'qa-expert',
    name: 'QA Expert Agent',
    shortName: 'QA',
    responsibility: 'Arithmetic, algebra, geometry, and number system shortcuts and round strategy.',
    category: 'Section Experts',
    samplePrompt: 'Outline the 3-round QA attempt strategy to push beyond 99 percentile.',
  },
  {
    id: 8,
    slug: 'question-generator',
    name: 'Question Generator',
    shortName: 'Generator',
    responsibility: 'Generate calibrated CAT-level practice questions with option-trap explanations.',
    category: 'Testing & PYQ',
    samplePrompt: 'Generate a tricky CAT-level Mixtures & Alligations problem with trap analysis.',
  },
  {
    id: 9,
    slug: 'pyq-intelligence',
    name: 'PYQ Intelligence Agent',
    shortName: 'PYQ Intel',
    responsibility: 'Track recurring patterns across CAT 2021–2026 reference papers and slot shifts.',
    category: 'Testing & PYQ',
    samplePrompt: 'Summarize how DILR set difficulty shifted across recent CAT cycles.',
  },
  {
    id: 10,
    slug: 'mock-test',
    name: 'Mock Test Agent',
    shortName: 'Mocks',
    responsibility: 'Design timed sectional tests and full-length mock pacing blueprints.',
    category: 'Testing & PYQ',
    samplePrompt: 'Build a pacing schedule for a 40-minute VARC sectional test.',
  },
  {
    id: 11,
    slug: 'performance-analyst',
    name: 'Performance Analyst',
    shortName: 'Analytics',
    responsibility: 'Analyze score trends, speed vs. accuracy curves, and percentile readiness.',
    category: 'Analytics',
    samplePrompt: 'Compare my accuracy against optimal attempt counts for 99+ percentile.',
  },
  {
    id: 12,
    slug: 'weakness-detector',
    name: 'Weakness Detector',
    shortName: 'Weakness',
    responsibility: 'Cluster recurring errors by conceptual gap, misread, silly error, or time pressure.',
    category: 'Analytics',
    samplePrompt: 'Diagnose why I lose marks to option traps and time pressure.',
  },
  {
    id: 13,
    slug: 'revision',
    name: 'Revision Agent',
    shortName: 'Revision',
    responsibility: 'Schedule spaced repetition intervals for error logs, formulas, and core sets.',
    category: 'Analytics',
    samplePrompt: 'Create a 7-day spaced revision loop for my logged mistakes.',
  },
  {
    id: 14,
    slug: 'iim-admission-predictor',
    name: 'IIM Admission Predictor',
    shortName: 'Admissions',
    responsibility: 'Estimate separate shortlist probabilities using college-specific selection weights.',
    category: 'Admissions',
    samplePrompt: 'What CAT percentile do I realistically need for IIM A, B, and C calls?',
  },
  {
    id: 15,
    slug: 'wat-pi-coach',
    name: 'WAT-PI Coach',
    shortName: 'WAT-PI',
    responsibility: 'Coach essays, structured opinion framing, HR answers, and interview defenses.',
    category: 'Admissions',
    samplePrompt: 'Prepare 5 likely PI questions based on my graduation stream and work experience.',
  },
];

export interface RoadmapPhase {
  period: string;
  phase: string;
  summary: string;
  milestones: string[];
  monthIndices: number[];
}

export const CAT_2027_ROADMAP: RoadmapPhase[] = [
  {
    period: 'Jan–Feb 2027',
    phase: 'Foundation',
    summary: 'Build arithmetic, algebra, and geometry basics alongside daily reading comprehension habits.',
    milestones: [
      'Complete baseline VARC, DILR, and QA diagnostics',
      'Establish daily 40-minute editorial reading comprehension log',
      'Master Arithmetic core (Percentages, Ratios, TSD, Time & Work)',
      'Solve 2 beginner arrangement and table-DI sets daily',
    ],
    monthIndices: [0, 1],
  },
  {
    period: 'Mar–Apr 2027',
    phase: 'Concept Mastery',
    summary: 'Complete core syllabus coverage with escalating difficulty and weekly sectional tests.',
    milestones: [
      'Finish Algebra (Equations, Inequalities, Functions, Logarithms)',
      'Cover Geometry & Mensuration high-yield theorems',
      'Transition to multi-constraint DILR puzzles and Venn diagrams',
      'Take 1 timed sectional test per week with full error tagging',
    ],
    monthIndices: [2, 3],
  },
  {
    period: 'May–Jun 2027',
    phase: 'Application',
    summary: 'Shift to CAT-level problem solving, previous-year questions (2021–2026), and timed sets.',
    milestones: [
      'Solve topic-wise CAT PYQs from 2021 through 2026 reference papers',
      'Practice 40-minute mixed DILR blocks emphasizing set selection',
      'Build a personal formula sheet and trap-option error notebook',
      'Reach 75%+ accuracy on moderate VARC inference sets',
    ],
    monthIndices: [4, 5],
  },
  {
    period: 'Jul–Aug 2027',
    phase: 'Performance Building',
    summary: 'Introduce full-length mocks, optimize speed-accuracy balance, and submit exam registrations.',
    milestones: [
      'Attempt 1 full-length mock weekly under simulated exam timing',
      'Eliminate bottom-quartile weak topics using error-log clusters',
      'Complete CAT 2027 and non-IIM form registration tracking',
      'Stabilize sectional cutoffs across all three sections',
    ],
    monthIndices: [6, 7],
  },
  {
    period: 'Sep–Oct 2027',
    phase: 'Advanced Preparation',
    summary: 'Peak mock cadence of 2–3 full tests weekly with forensic post-mock review.',
    milestones: [
      'Take 2–3 full mocks weekly adjusted to fatigue and error trends',
      'Lock 3-round QA attempt order and 2+1 DILR selection rule',
      'Conduct deep analysis of every skipped-vs-wrong decision',
      'Run spaced revision loops on high-error question archetypes',
    ],
    monthIndices: [8, 9],
  },
  {
    period: 'Nov 2027',
    phase: 'Final Preparation',
    summary: 'Sharpen exam-day temperament, targeted revision, and peak cognitive freshness.',
    milestones: [
      'Complete final 2 confidence mocks early in the month',
      'Revise personal error logs and core formulas only (no new topics)',
      'Align sleep cycle to your assigned CAT 2027 exam slot',
      'Execute calm slot-day question triage strategy',
    ],
    monthIndices: [10],
  },
  {
    period: 'Dec 2027–Mar 2028',
    phase: 'IIM Admission Prep',
    summary: 'Convert shortlists through college-specific applications, WAT essays, and mock interviews.',
    milestones: [
      'Evaluate profile-specific composite score cutoffs post-result',
      'Draft tailored SOPs and application forms for target B-schools',
      'Practice 20-minute timed WAT essays with AI evaluation',
      'Complete domain, academic, and HR mock PI rounds',
    ],
    monthIndices: [11],
  },
];

export interface TopIimImageMap {
  ahmedabad: string;
  bangalore: string;
  calcutta: string;
  studyDesk: string;
}

export const GENERATED_IMAGES: TopIimImageMap = {
  ahmedabad: '/src/assets/images/iim_campus_hero_1798455859783.jpg',
  bangalore: '/src/assets/images/iim_bangalore_arch_1798455859777.jpg',
  calcutta: '/src/assets/images/iim_calcutta_lake_1798455859465.jpg',
  studyDesk: '/src/assets/images/study_rc_desk_1798455857690.jpg',
};
