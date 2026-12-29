import { useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AssessmentRecord, ErrorType, MistakeEntry } from '../types/cat';

interface AnalyticsViewProps {
  assessments: AssessmentRecord[];
  mistakes: MistakeEntry[];
  onAddMistake: (mistake: {
    section: 'VARC' | 'DILR' | 'QA';
    topic: string;
    questionSummary: string;
    errorType: ErrorType;
    correctionNote: string;
  }) => Promise<void>;
  onAdvanceMistake: (mistake: MistakeEntry, resolved: boolean) => Promise<void>;
  onDeleteMistake: (id: string) => Promise<void>;
}

export function AnalyticsView({
  assessments,
  mistakes,
  onAddMistake,
  onAdvanceMistake,
  onDeleteMistake,
}: AnalyticsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [section, setSection] = useState<'VARC' | 'DILR' | 'QA'>('QA');
  const [topic, setTopic] = useState('');
  const [questionSummary, setQuestionSummary] = useState('');
  const [errorType, setErrorType] = useState<ErrorType>('conceptual');
  const [correctionNote, setCorrectionNote] = useState('');
  const [filterSection, setFilterSection] = useState<'ALL' | 'VARC' | 'DILR' | 'QA'>('ALL');
  const [saving, setSaving] = useState(false);

  const ordered = [...assessments].reverse();
  const trendData = ordered.map((a, idx) => ({
    label: `#${idx + 1}`,
    percentile: a.estimatedPercentile,
    accuracy: a.accuracyPercent,
    rawScore: a.rawScore,
  }));

  const errorCounts = mistakes.reduce<Record<string, number>>((acc, m) => {
    acc[m.errorType] = (acc[m.errorType] || 0) + 1;
    return acc;
  }, {});

  const visibleMistakes = mistakes.filter((m) =>
    filterSection === 'ALL' ? true : m.section === filterSection
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !questionSummary.trim()) return;
    setSaving(true);
    try {
      await onAddMistake({
        section,
        topic: topic.trim(),
        questionSummary: questionSummary.trim(),
        errorType,
        correctionNote: correctionNote.trim(),
      });
      setTopic('');
      setQuestionSummary('');
      setCorrectionNote('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Performance Trajectory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-xs font-medium text-[#0f766e] mb-1">
            Agents 11 & 12 · Performance Analyst
          </p>
          <h2 className="text-xl font-semibold text-slate-900">
            Estimated Percentile & Accuracy Trajectory
          </h2>
          {trendData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-sm text-slate-500">
              Complete a diagnostic or practice set to populate your trend curve.
            </div>
          ) : (
            <div className="h-[240px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="percentile"
                    name="Est. Percentile"
                    stroke="#0f766e"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    name="Accuracy %"
                    stroke="#64748b"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <p className="text-xs font-medium text-[#0f766e] mb-1">Weakness Detector</p>
            <h3 className="text-lg font-semibold text-slate-900">Error Pattern Breakdown</h3>
          </div>
          {mistakes.length === 0 ? (
            <p className="text-sm text-slate-500">
              No mistakes logged yet. Add errors from mocks or the Practice Arena to identify recurring patterns.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {[
                { key: 'conceptual', label: 'Conceptual gap' },
                { key: 'option_trap', label: 'Option trap' },
                { key: 'time_pressure', label: 'Time pressure' },
                { key: 'misread', label: 'Misread clue' },
                { key: 'silly', label: 'Silly calculation error' },
              ].map((row) => (
                <li key={row.key} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="text-slate-700">{row.label}</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {errorCounts[row.key] || 0}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Assessment History Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-900">Assessment History</h3>
        </div>
        {assessments.length === 0 ? (
          <div className="p-8 text-sm text-slate-500 text-center">
            No diagnostic, sectional, or mock tests recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-6 font-medium">Test</th>
                  <th className="py-3 px-4 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium text-right">Raw Score</th>
                  <th className="py-3 px-4 font-medium text-right">Accuracy</th>
                  <th className="py-3 px-4 font-medium text-right">Est. %ile</th>
                  <th className="py-3 px-6 font-medium">Weak Topics</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assessments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 font-medium text-slate-900">{a.title}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 capitalize">{a.type}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {a.rawScore}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {a.accuracyPercent}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0f766e]">
                      {a.estimatedPercentile}
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-600">
                      {a.weakTopics.length > 0 ? a.weakTopics.join(', ') : 'None flagged'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Spaced Revision Error Log */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0f766e] mb-0.5">
              Agent 13 · Revision Agent
            </p>
            <h3 className="text-lg font-semibold text-slate-900">Spaced Revision Error Log</h3>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
              {(['ALL', 'VARC', 'DILR', 'QA'] as const).map((sec) => (
                <button
                  key={sec}
                  onClick={() => setFilterSection(sec)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    filterSection === sec
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Error
            </button>
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={section}
                onChange={(e) => setSection(e.target.value as 'VARC' | 'DILR' | 'QA')}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="VARC">VARC</option>
                <option value="DILR">DILR</option>
                <option value="QA">QA</option>
              </select>
              <input
                type="text"
                required
                maxLength={80}
                placeholder="Topic (e.g. Time Speed Distance)"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <select
                value={errorType}
                onChange={(e) => setErrorType(e.target.value as ErrorType)}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="conceptual">Conceptual gap</option>
                <option value="option_trap">Option trap</option>
                <option value="time_pressure">Time pressure</option>
                <option value="misread">Misread clue</option>
                <option value="silly">Silly error</option>
              </select>
            </div>
            <input
              type="text"
              required
              maxLength={400}
              placeholder="Brief summary of the question or mistake"
              value={questionSummary}
              onChange={(e) => setQuestionSummary(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            />
            <textarea
              rows={2}
              maxLength={600}
              placeholder="Key correction / mental rule to avoid repeating it"
              value={correctionNote}
              onChange={(e) => setCorrectionNote(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3 py-1.5 text-xs text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Error Entry'}
              </button>
            </div>
          </form>
        )}

        {visibleMistakes.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No logged errors in this section yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {visibleMistakes.map((m) => (
              <li key={m.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="text-xs text-slate-500">
                    {m.section} · {m.topic} · {m.errorType.replace('_', ' ')} · Stage {m.revisionStage}/5 · Next review{' '}
                    <span className="font-mono tabular-nums">{m.nextReviewDate}</span>
                    {m.resolved ? ' · Resolved' : ''}
                  </div>
                  <div className="text-sm font-medium text-slate-900">{m.questionSummary}</div>
                  {m.correctionNote && (
                    <p className="text-xs text-slate-600 leading-relaxed">{m.correctionNote}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onAdvanceMistake(m, m.revisionStage >= 4 ? true : m.resolved)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#0f766e] bg-[#f0fdfa] hover:bg-teal-100/70 rounded-lg cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Reviewed
                  </button>
                  <button
                    onClick={() => onDeleteMistake(m.id)}
                    aria-label="Delete mistake"
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
