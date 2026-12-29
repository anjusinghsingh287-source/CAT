import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  AssessmentRecord,
  ErrorType,
  GeneratedQuestion,
  UserProfile,
} from '../types/cat';
import { estimatePercentileFromRaw } from '../lib/iimEngine';

interface PracticeArenaViewProps {
  profile: UserProfile;
  onSaveAssessment: (
    record: Omit<AssessmentRecord, 'id' | 'ownerId' | 'createdAt'>
  ) => Promise<void>;
  onLogMistake: (mistake: {
    section: 'VARC' | 'DILR' | 'QA';
    topic: string;
    questionSummary: string;
    errorType: ErrorType;
    correctionNote: string;
  }) => Promise<void>;
}

type TestMode = 'diagnostic' | 'sectional' | 'practice';

export function PracticeArenaView({
  profile,
  onSaveAssessment,
  onLogMistake,
}: PracticeArenaViewProps) {
  const [mode, setMode] = useState<TestMode>(
    profile.diagnosticCompleted ? 'practice' : 'diagnostic'
  );
  const [section, setSection] = useState<'ALL' | 'VARC' | 'DILR' | 'QA'>('ALL');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'foundation' | 'moderate' | 'cat_level'>(
    profile.currentLevel === 'beginner' ? 'foundation' : 'cat_level'
  );
  const [count, setCount] = useState(3);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<{ summary: string; weakTopics: string[] } | null>(
    null
  );
  const [loggedMistakeIds, setLoggedMistakeIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (questions.length === 0 || submitted) return;
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [questions.length, submitted]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleGenerate = async () => {
    setError(null);
    setLoading(true);
    setSubmitted(false);
    setAiAnalysis(null);
    setAnswers({});
    setActiveIndex(0);
    setElapsedSec(0);
    setLoggedMistakeIds(new Set());

    const effectiveSection = mode === 'diagnostic' ? 'ALL' : section;
    const effectiveCount = mode === 'diagnostic' ? 6 : count;

    try {
      const resp = await fetch('/api/ai/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: effectiveSection,
          topic: topic.trim() || undefined,
          difficulty,
          count: effectiveCount,
          targetPercentile: profile.targetPercentile,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to generate questions.');
      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error('No questions were returned. Please retry.');
      }
      setQuestions(data.questions);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to generate test.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitTest = async () => {
    if (questions.length === 0) return;
    setSubmitted(true);
    setAnalyzing(true);
    setError(null);

    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    let varcScore = 0;
    let dilrScore = 0;
    let qaScore = 0;

    const sectionStats = questions.map((q) => {
      const chosen = answers[q.id];
      const isSkipped = chosen === undefined;
      const isCorrect = !isSkipped && chosen === q.correctIndex;
      const delta = isSkipped ? 0 : isCorrect ? 3 : -1;

      if (isSkipped) skippedCount++;
      else if (isCorrect) correctCount++;
      else wrongCount++;

      if (q.section === 'VARC') varcScore += delta;
      if (q.section === 'DILR') dilrScore += delta;
      if (q.section === 'QA') qaScore += delta;

      return {
        section: q.section,
        topic: q.topic,
        correct: isCorrect,
        skipped: isSkipped,
      };
    });

    const rawScore = correctCount * 3 - wrongCount;
    const attempted = correctCount + wrongCount;
    const accuracyPercent = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;
    const estimatedPercentile = estimatePercentileFromRaw(rawScore, questions.length);
    const title =
      mode === 'diagnostic'
        ? 'Baseline VARC / DILR / QA Diagnostic'
        : mode === 'sectional'
        ? `${section} Sectional Test`
        : `${section === 'ALL' ? 'Mixed' : section} Practice Drill`;

    try {
      let summary = `Scored ${rawScore} (${correctCount} correct, ${wrongCount} wrong, ${skippedCount} skipped) with ${accuracyPercent}% accuracy.`;
      let weakTopics: string[] = [];

      const resp = await fetch('/api/ai/analyze-assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          type: mode,
          sectionStats,
          rawScore,
          accuracyPercent,
          targetPercentile: profile.targetPercentile,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as { summary: string; weakTopics: string[] };
        summary = data.summary || summary;
        weakTopics = Array.isArray(data.weakTopics) ? data.weakTopics : [];
      }

      setAiAnalysis({ summary, weakTopics });
      await onSaveAssessment({
        title,
        type: mode,
        section: mode === 'diagnostic' ? 'ALL' : section,
        totalQuestions: questions.length,
        correctCount,
        wrongCount,
        skippedCount,
        rawScore,
        estimatedPercentile,
        varcScore,
        dilrScore,
        qaScore,
        durationMinutes: Math.max(1, Math.round(elapsedSec / 60)),
        accuracyPercent,
        weakTopics,
        aiSummary: summary,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save assessment results.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLogSingleMistake = async (q: GeneratedQuestion) => {
    await onLogMistake({
      section: q.section,
      topic: q.topic,
      questionSummary: q.question.slice(0, 380),
      errorType: 'conceptual',
      correctionNote: q.explanation.slice(0, 580),
    });
    setLoggedMistakeIds((prev) => new Set(prev).add(q.id));
  };

  const currentQuestion = questions[activeIndex];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-medium text-[#0f766e] mb-1">
              Agents 3, 8, 9 & 10 · Diagnostic & Question Generator
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
              Practice Arena & Baseline Diagnostic
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              CAT marking scheme (+3 correct, −1 wrong, 0 skipped). Results feed directly into your analytics and adaptive strategy.
            </p>
          </div>
          {questions.length > 0 && !submitted && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 text-white rounded-lg font-mono text-sm tabular-nums">
              <Clock className="w-4 h-4 text-teal-300" />
              {formatTimer(elapsedSec)}
            </div>
          )}
        </div>

        {/* Config Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg sm:col-span-2 lg:col-span-1">
            {(['diagnostic', 'sectional', 'practice'] as TestMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                disabled={loading}
                className={`flex-1 px-2 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  mode === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m === 'diagnostic' ? 'Diag.' : m === 'sectional' ? 'Sect.' : 'Drill'}
              </button>
            ))}
          </div>

          <select
            value={mode === 'diagnostic' ? 'ALL' : section}
            disabled={mode === 'diagnostic' || loading}
            onChange={(e) => setSection(e.target.value as 'ALL' | 'VARC' | 'DILR' | 'QA')}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg disabled:bg-slate-50"
          >
            <option value="ALL">All Sections (VARC/DILR/QA)</option>
            <option value="VARC">VARC Only</option>
            <option value="DILR">DILR Only</option>
            <option value="QA">QA Only</option>
          </select>

          <input
            type="text"
            maxLength={80}
            placeholder="Topic (e.g. Arithmetic, RC)"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          />

          <select
            value={difficulty}
            onChange={(e) =>
              setDifficulty(e.target.value as 'foundation' | 'moderate' | 'cat_level')
            }
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="foundation">Foundation level</option>
            <option value="moderate">Moderate</option>
            <option value="cat_level">CAT-level</option>
          </select>

          <button
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            {loading
              ? 'Generating...'
              : mode === 'diagnostic'
              ? 'Start 6-Q Diagnostic'
              : `Generate ${count}-Q Test`}
          </button>
        </div>

        {mode !== 'diagnostic' && (
          <div className="mt-3 flex items-center gap-3 text-xs text-slate-600">
            <span>Questions per set:</span>
            {[3, 4, 6].map((n) => (
              <button
                key={n}
                onClick={() => setCount(n)}
                className={`px-2.5 py-1 rounded-md font-mono cursor-pointer ${
                  count === n
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Active Question View */}
      {questions.length === 0 && !loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <h3 className="text-lg font-semibold text-slate-900">Ready when you are</h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {profile.diagnosticCompleted
              ? 'Select a section, topic, and difficulty above to generate authentic CAT-style questions with option-trap explanations.'
              : 'Start the 6-question baseline diagnostic across VARC, DILR, and QA to calibrate your starting percentile and weak topics.'}
          </p>
        </div>
      ) : loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 flex flex-col items-center justify-center gap-3 text-slate-600">
          <Loader2 className="w-6 h-6 animate-spin text-[#0f766e]" />
          <p className="text-sm font-medium">
            Generating calibrated CAT questions and verifying trap explanations...
          </p>
        </div>
      ) : currentQuestion ? (
        <div className="space-y-6">
          {/* Result Summary Banner */}
          {submitted && (
            <div className="bg-[#f0fdfa] border border-[#0f766e]/30 rounded-xl p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#0f766e]">Assessment Recorded</p>
                  <h3 className="text-xl font-semibold text-slate-900 mt-0.5">
                    Raw Score:{' '}
                    <span className="font-mono tabular-nums">
                      {questions.reduce((acc, q) => {
                        const a = answers[q.id];
                        if (a === undefined) return acc;
                        return acc + (a === q.correctIndex ? 3 : -1);
                      }, 0)}{' '}
                      / {questions.length * 3}
                    </span>
                  </h3>
                </div>
                <button
                  onClick={handleGenerate}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  New Test Set
                </button>
              </div>
              {analyzing ? (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0f766e]" />
                  Performance Analyst and Weakness Detector reviewing your attempt...
                </div>
              ) : aiAnalysis ? (
                <div className="space-y-2">
                  <p className="text-sm text-slate-700 leading-relaxed">{aiAnalysis.summary}</p>
                  {aiAnalysis.weakTopics.length > 0 && (
                    <p className="text-xs text-slate-600">
                      Focus topics flagged: {aiAnalysis.weakTopics.join(' · ')}
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Question Navigator + Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                {questions.map((q, idx) => {
                  const chosen = answers[q.id];
                  const isCorrect = submitted && chosen === q.correctIndex;
                  const isWrong = submitted && chosen !== undefined && chosen !== q.correctIndex;
                  return (
                    <button
                      key={q.id}
                      onClick={() => setActiveIndex(idx)}
                      className={`w-9 h-9 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                        idx === activeIndex
                          ? 'bg-slate-900 text-white'
                          : isCorrect
                          ? 'bg-green-100 text-green-800 border border-green-300'
                          : isWrong
                          ? 'bg-red-100 text-red-800 border border-red-300'
                          : chosen !== undefined
                          ? 'bg-[#f0fdfa] text-[#0f766e] border border-[#0f766e]/40'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div className="text-xs text-slate-500">
                {currentQuestion.section} · {currentQuestion.topic} · Target{' '}
                <span className="font-mono tabular-nums">{currentQuestion.timeTargetSeconds}s</span>
                {currentQuestion.pyqPatternRef ? ` · Ref: ${currentQuestion.pyqPatternRef}` : ''}
              </div>
            </div>

            {currentQuestion.passageOrContext && (
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {currentQuestion.passageOrContext}
              </div>
            )}

            <div className="space-y-4">
              <h4 className="text-base font-medium text-slate-900 leading-relaxed">
                Q{activeIndex + 1}. {currentQuestion.question}
              </h4>

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, optIdx) => {
                  const isSelected = answers[currentQuestion.id] === optIdx;
                  const isCorrectOpt = submitted && optIdx === currentQuestion.correctIndex;
                  const isWrongSelected =
                    submitted && isSelected && optIdx !== currentQuestion.correctIndex;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: optIdx,
                        }))
                      }
                      className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-start justify-between gap-3 cursor-pointer disabled:cursor-default ${
                        isCorrectOpt
                          ? 'border-green-600 bg-green-50 text-green-900'
                          : isWrongSelected
                          ? 'border-red-500 bg-red-50 text-red-900'
                          : isSelected
                          ? 'border-[#0f766e] bg-[#f0fdfa] text-slate-900 font-medium'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span>
                        <span className="font-mono text-xs text-slate-400 mr-2">
                          ({String.fromCharCode(65 + optIdx)})
                        </span>
                        {opt}
                      </span>
                      {isCorrectOpt && <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />}
                      {isWrongSelected && <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {submitted && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                <div className="text-xs font-semibold text-slate-900">
                  Solution & Option-Trap Analysis
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {currentQuestion.explanation}
                </p>
                {answers[currentQuestion.id] !== currentQuestion.correctIndex && (
                  <button
                    onClick={() => handleLogSingleMistake(currentQuestion)}
                    disabled={loggedMistakeIds.has(currentQuestion.id)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0f766e] bg-white border border-[#0f766e]/40 rounded-lg hover:bg-[#f0fdfa] cursor-pointer disabled:opacity-60"
                  >
                    {loggedMistakeIds.has(currentQuestion.id)
                      ? 'Saved to Error Log'
                      : 'Add to Spaced Revision Error Log'}
                  </button>
                )}
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  disabled={activeIndex === 0}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  onClick={() =>
                    setActiveIndex((i) => Math.min(questions.length - 1, i + 1))
                  }
                  disabled={activeIndex === questions.length - 1}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next Question
                </button>
              </div>
              {!submitted && (
                <button
                  onClick={handleSubmitTest}
                  className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Submit & Analyze Test
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
