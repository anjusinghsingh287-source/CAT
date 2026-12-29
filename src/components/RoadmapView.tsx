import { CheckCircle2, Download, Loader2 } from 'lucide-react';
import { CAT_2027_ROADMAP, StrategyPlan, UserProfile } from '../types/cat';

interface RoadmapViewProps {
  profile: UserProfile;
  strategies: StrategyPlan[];
  onGenerateStrategy: () => Promise<void>;
  generating: boolean;
  onStrategyDecision: (strategyId: string, status: 'approved' | 'archived') => Promise<void>;
  onExportPdf: () => void;
}

export function RoadmapView({
  profile,
  strategies,
  onGenerateStrategy,
  generating,
  onStrategyDecision,
  onExportPdf,
}: RoadmapViewProps) {
  const currentMonth = new Date().getMonth();

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#0f766e] mb-1">
            CAT 2027 Timeline · Reference Schedule
          </p>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Seven-Phase Preparation Roadmap
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Structured assuming CAT 2027 takes place around November 2027 (official dates awaited). Calibrated to your {profile.targetPercentile} target and {profile.dailyStudyHours} hrs/day pace.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={onExportPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </button>
          <button
            onClick={onGenerateStrategy}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {generating && <Loader2 className="w-4 h-4 animate-spin" />}
            {generating ? 'Updating Plan...' : 'Propose Adaptive Revision'}
          </button>
        </div>
      </div>

      {/* Strategy History / Adaptive Plans */}
      {strategies.length > 0 && (
        <section className="space-y-4">
          <h3 className="text-lg font-semibold text-slate-900">Your AI Strategy Plans</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {strategies.map((s) => (
              <div
                key={s.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-500">
                      {s.phaseFocus} · Target {s.targetPercentile}
                    </span>
                    <span
                      className={`font-semibold capitalize ${
                        s.status === 'approved'
                          ? 'text-[#15803d]'
                          : s.status === 'proposed'
                          ? 'text-[#b45309]'
                          : 'text-slate-400'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                  <h4 className="text-base font-semibold text-slate-900">{s.title}</h4>
                  <p className="text-sm text-slate-600 leading-relaxed">{s.rationale}</p>
                  <div className="text-xs font-mono text-slate-500 pt-1">
                    Targets: VARC {s.varcTarget} · DILR {s.dilrTarget} · QA {s.qaTarget}
                  </div>
                  <div className="text-xs text-slate-600">
                    Priorities: {s.priorityTopics.join(', ')}
                  </div>
                </div>
                {s.status === 'proposed' && (
                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      onClick={() => onStrategyDecision(s.id, 'approved')}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => onStrategyDecision(s.id, 'archived')}
                      className="px-3.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      Archive
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Chronological 7-Phase List */}
      <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {CAT_2027_ROADMAP.map((phase, idx) => {
          const isCurrent = phase.monthIndices.includes(currentMonth) || (idx === 0 && currentMonth === 11);
          return (
            <div key={phase.period} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-3">
                <div className="text-xs font-mono text-slate-500 tabular-nums">
                  {String(idx + 1).padStart(2, '0')} · {phase.period}
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mt-1">{phase.phase}</h3>
                {isCurrent && (
                  <p className="text-xs font-medium text-[#0f766e] mt-1">Current focus window</p>
                )}
              </div>
              <div className="lg:col-span-4 text-sm text-slate-600 leading-relaxed">
                {phase.summary}
              </div>
              <ul className="lg:col-span-5 space-y-2">
                {phase.milestones.map((m) => (
                  <li key={m} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-[#0f766e] shrink-0 mt-0.5" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </div>
  );
}
