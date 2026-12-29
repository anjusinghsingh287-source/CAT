import { useMemo, useState } from 'react';
import { ExternalLink, Info } from 'lucide-react';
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
  calculateIimEstimates,
  targetPercentileToNumber,
} from '../lib/iimEngine';
import { AssessmentRecord, UserProfile } from '../types/cat';

interface IimPredictorViewProps {
  profile: UserProfile;
  assessments: AssessmentRecord[];
}

const LIKELIHOOD_COLOR: Record<string, string> = {
  Strong: 'text-[#15803d]',
  Competitive: 'text-[#0f766e]',
  Reach: 'text-[#b45309]',
  Stretch: 'text-[#b91c1c]',
};

export function IimPredictorView({ profile, assessments }: IimPredictorViewProps) {
  const defaultSim = assessments[0]?.estimatedPercentile
    ? Math.max(80, assessments[0].estimatedPercentile)
    : targetPercentileToNumber(profile.targetPercentile);
  const [simulatedPercentile, setSimulatedPercentile] = useState(
    Math.min(99.9, Math.max(70, Math.round(defaultSim * 10) / 10))
  );
  const [filterCat, setFilterCat] = useState<'ALL' | 'BLACKI' | 'New IIM' | 'Non-IIM Peer'>('ALL');

  const estimates = useMemo(
    () => calculateIimEstimates(profile, simulatedPercentile),
    [profile, simulatedPercentile]
  );

  const visible = estimates.filter((e) =>
    filterCat === 'ALL' ? true : e.categoryLabel === filterCat
  );

  const chartData = estimates.map((e) => ({
    name: e.shortName,
    required: e.requiredPercentile,
    simulated: simulatedPercentile,
  }));

  const featured = estimates.filter((e) => e.imageUrl);

  return (
    <div className="space-y-8">
      {/* Header & Simulator */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 lg:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#0f766e] mb-1">
              Agent 14 · IIM Admission Predictor
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
              College-Specific Shortlist Intelligence
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Each IIM weighs CAT, 10th/12th/UG marks, work experience, and diversity separately. Adjust the simulated CAT percentile below to see your profile-adjusted shortlist outlook.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-5 py-4 min-w-[260px]">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
              <span>Simulated CAT Percentile</span>
              <span className="font-mono font-semibold text-base text-[#0f766e] tabular-nums">
                {simulatedPercentile.toFixed(1)}%ile
              </span>
            </div>
            <input
              type="range"
              min={70}
              max={99.9}
              step={0.1}
              value={simulatedPercentile}
              onChange={(e) => setSimulatedPercentile(Number(e.target.value))}
              className="w-full accent-[#0f766e] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
              <span>70.0</span>
              <span>Target: {profile.targetPercentile}</span>
              <span>99.9</span>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg text-xs text-slate-600">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span>
            Estimates reference published 2027–29 admission policies (CAT 2026 cycle) for illustrative planning. Official CAT 2027 policies will supersede these weights once released. Profile used: {profile.tenthPercent}% / {profile.twelfthPercent}% / {profile.graduationPercent}% · {profile.graduationStream} · {profile.gender} · {profile.workExMonths}m work ex · {profile.category.replace('_', '-').toUpperCase()}.
          </span>
        </div>
      </div>

      {/* Featured Campus Cards: IIM A / B / C */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {featured.map((c) => (
          <div key={c.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] relative bg-slate-900">
              <img
                src={c.imageUrl}
                alt={`${c.name} inspired campus architecture`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent p-5 flex flex-col justify-end text-white">
                <div className="text-xs text-teal-200">{c.location}</div>
                <div className="text-xl font-semibold">{c.name}</div>
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <div className="text-[11px] text-slate-500">Est. Cutoff</div>
                    <div className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                      {c.requiredPercentile}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Composite</div>
                    <div className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                      {c.compositeScore}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Outlook</div>
                    <div className={`text-sm font-semibold ${LIKELIHOOD_COLOR[c.likelihood]}`}>
                      {c.likelihood}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{c.policyNote}</p>
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                Weights: CAT {c.catWeight}% · Acad {c.academicsWeight}% · WorkEx {c.workExWeight}% · Div {c.diversityWeight}%
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Comparative Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-1">
          Simulated Percentile vs. Estimated Shortlist Threshold
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          Compare your simulated {simulatedPercentile.toFixed(1)}%ile against each institute&apos;s estimated cutoff for your academic profile.
        </p>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis domain={[70, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="required" name="Est. Required %ile" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="simulated" name="Simulated %ile" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Full Comparison Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-900">Shortlist Matrix</h3>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['ALL', 'BLACKI', 'New IIM', 'Non-IIM Peer'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  filterCat === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-6 font-medium">Institute</th>
                <th className="py-3 px-4 font-medium">Weights (C/A/W/D)</th>
                <th className="py-3 px-4 font-medium">Sectional Ref.</th>
                <th className="py-3 px-4 font-medium text-right">Est. Cutoff</th>
                <th className="py-3 px-4 font-medium text-right">Gap</th>
                <th className="py-3 px-4 font-medium text-right">Composite</th>
                <th className="py-3 px-6 font-medium text-right">Outlook</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-6">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900">{c.name}</span>
                      <a
                        href={c.policyUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Official website for ${c.name}`}
                        className="text-slate-400 hover:text-[#0f766e]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <div className="text-xs text-slate-500">{c.categoryLabel} · {c.location}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums">
                    {c.catWeight} / {c.academicsWeight} / {c.workExWeight} / {c.diversityWeight}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">{c.sectionalCutoff}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {c.requiredPercentile.toFixed(1)}%
                  </td>
                  <td
                    className={`py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium ${
                      c.gapPercentiles >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                    }`}
                  >
                    {c.gapPercentiles >= 0 ? `+${c.gapPercentiles}` : c.gapPercentiles}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {c.compositeScore}
                  </td>
                  <td
                    className={`py-3.5 px-6 text-right text-xs font-semibold ${
                      LIKELIHOOD_COLOR[c.likelihood]
                    }`}
                  >
                    {c.likelihood}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
