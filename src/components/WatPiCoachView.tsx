import { useEffect, useState } from 'react';
import { Clock, Loader2, RefreshCw } from 'lucide-react';
import { UserProfile, WatPiSession } from '../types/cat';

interface WatPiCoachViewProps {
  profile: UserProfile;
  sessions: WatPiSession[];
  onSaveSession: (session: Omit<WatPiSession, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
}

export function WatPiCoachView({
  profile,
  sessions,
  onSaveSession,
}: WatPiCoachViewProps) {
  const [mode, setMode] = useState<'WAT' | 'PI'>('WAT');
  const [prompt, setPrompt] = useState(
    'Should artificial intelligence regulation prioritize rapid innovation or precautionary safety?'
  );
  const [response, setResponse] = useState('');
  const [generatingPrompt, setGeneratingPrompt] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timerActive, setTimerActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(1200);
  const [latestFeedback, setLatestFeedback] = useState<{ score: number; feedback: string } | null>(
    null
  );

  useEffect(() => {
    if (!timerActive || secondsLeft <= 0) return;
    const id = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [timerActive, secondsLeft]);

  const handleNewPrompt = async (nextMode?: 'WAT' | 'PI') => {
    const activeMode = nextMode ?? mode;
    setGeneratingPrompt(true);
    setError(null);
    setLatestFeedback(null);
    try {
      const resp = await fetch('/api/ai/watpi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'prompt',
          mode: activeMode,
          profile: {
            displayName: profile.displayName,
            targetPercentile: profile.targetPercentile,
            preparationDepth: profile.preparationDepth,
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
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not generate prompt.');
      setPrompt(data.prompt);
      setResponse('');
      setSecondsLeft(activeMode === 'WAT' ? 1200 : 180);
      setTimerActive(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to generate prompt.');
    } finally {
      setGeneratingPrompt(false);
    }
  };

  const handleEvaluate = async () => {
    if (response.trim().length < 20) {
      setError('Please write a fuller response (at least 20 characters) before evaluation.');
      return;
    }
    setEvaluating(true);
    setError(null);
    setTimerActive(false);
    try {
      const resp = await fetch('/api/ai/watpi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate',
          mode,
          prompt,
          response: response.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Evaluation failed.');
      setLatestFeedback({ score: data.score, feedback: data.feedback });
      await onSaveSession({
        mode,
        prompt,
        response: response.trim(),
        score: data.score,
        feedback: data.feedback,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to evaluate response.');
    } finally {
      setEvaluating(false);
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0f766e] mb-1">
              Agent 15 · WAT-PI Coach
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
              IIM Interview & Writing Lab
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Practice timed Written Ability Test essays and profile-grounded Personal Interview answers scored out of 100.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['WAT', 'PI'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setMode(m);
                    handleNewPrompt(m);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    mode === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m === 'WAT' ? 'WAT Essay' : 'PI Mock'}
                </button>
              ))}
            </div>
            <button
              onClick={() => setTimerActive((t) => !t)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono bg-slate-900 text-white rounded-lg cursor-pointer tabular-nums"
            >
              <Clock className="w-3.5 h-3.5 text-teal-300" />
              {mm}:{ss} {timerActive ? 'Pause' : 'Start'}
            </button>
          </div>
        </div>

        <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="text-[11px] font-medium text-slate-500">
              {mode === 'WAT' ? 'Essay Topic' : 'Interview Question'}
            </div>
            <p className="text-base font-medium text-slate-900 leading-relaxed">{prompt}</p>
          </div>
          <button
            onClick={() => handleNewPrompt()}
            disabled={generatingPrompt}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            {generatingPrompt ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            New Prompt
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            {error}
          </div>
        )}

        <textarea
          rows={8}
          maxLength={3000}
          placeholder={
            mode === 'WAT'
              ? 'Structure: Opening stance → 2–3 balanced arguments with concrete examples → pragmatic conclusion...'
              : 'Draft your spoken interview response clearly using STAR framing where relevant...'
          }
          value={response}
          onChange={(e) => setResponse(e.target.value)}
          className="w-full p-4 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f766e] leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {response.trim() ? response.trim().split(/\s+/).length : 0} words
          </span>
          <button
            onClick={handleEvaluate}
            disabled={evaluating || response.trim().length < 20}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg cursor-pointer disabled:opacity-50"
          >
            {evaluating && <Loader2 className="w-4 h-4 animate-spin" />}
            {evaluating ? 'Evaluating...' : 'Evaluate & Save Session'}
          </button>
        </div>

        {latestFeedback && (
          <div className="p-5 bg-[#f0fdfa] border border-[#0f766e]/30 rounded-lg space-y-2">
            <div className="text-sm font-semibold text-slate-900">
              Panel Score:{' '}
              <span className="font-mono text-[#0f766e] tabular-nums">
                {latestFeedback.score} / 100
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {latestFeedback.feedback}
            </p>
          </div>
        )}
      </div>

      {/* Past Sessions */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">Saved WAT-PI History</h3>
        {sessions.length === 0 ? (
          <p className="text-sm text-slate-500">
            Completed essays and mock interview answers will appear here.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {sessions.map((s) => (
              <div key={s.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-500">{s.mode} Session</span>
                  <span className="font-mono font-semibold text-[#0f766e] tabular-nums">
                    {s.score} / 100
                  </span>
                </div>
                <div className="text-sm font-medium text-slate-900">{s.prompt}</div>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{s.feedback}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
