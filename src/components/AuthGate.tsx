import { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass } from 'lucide-react';
import { GENERATED_IMAGES, SPECIALIZED_AGENTS } from '../types/cat';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  error: string | null;
}

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Aspirant Profiling',
    detail: 'Academics, graduation stream, category, work experience, and target percentile calibration.',
  },
  {
    step: '02',
    title: 'Baseline Diagnostics',
    detail: 'Timed VARC, DILR, and QA diagnostics assessing accuracy ceiling and question triage.',
  },
  {
    step: '03',
    title: 'Adaptive Strategy Engine',
    detail: 'Personalized monthly roadmap, weekly hour split, and daily tasks coordinated by AI.',
  },
  {
    step: '04',
    title: 'IIM Admission Intelligence',
    detail: 'Separate composite score estimates for IIM A, B, C, L, K, I, Amritsar, and FMS.',
  },
];

export function AuthGate({ onSignIn, error }: AuthGateProps) {
  const [signingIn, setSigningIn] = useState(false);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      {/* Strict 3-zone top bar */}
      <header className="w-full max-w-[1280px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8 border-b border-slate-200/80">
        <a
          href="#top"
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          CAT Strategy AI
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <a href="#workflow" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Workflow
          </a>
          <a href="#agents" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            15 Agents
          </a>
          <a href="#colleges" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            IIM Predictor
          </a>
          <a href="#roadmap" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            2027 Roadmap
          </a>
        </nav>

        <div className="shrink-0">
          <button
            onClick={handleLogin}
            disabled={signingIn}
            className="px-4 py-2 text-sm font-medium text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            {signingIn ? 'Signing in...' : 'Sign In'}
          </button>
        </div>
      </header>

      <main id="top" className="flex-1 w-full max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-20">
        {/* Hero Split — equal height */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium tracking-wide text-[#0f766e]">
              CAT 2027 Preparation · IIM Admission Strategy
            </p>
            <h1 className="text-[clamp(2.3rem,4.2vw,3.6rem)] font-semibold leading-[1.08] tracking-tight text-slate-900">
              Build a strategy that earns both the percentile and the call.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              An AI-powered workspace coordinating 15 specialized agents across VARC, DILR, QA,
              previous-year analysis, mock diagnostics, spaced revision, and college-specific IIM
              shortlisting—calibrated to your real academic profile.
            </p>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={handleLogin}
                disabled={signingIn}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {signingIn ? 'Connecting Google Account...' : 'Start With Google'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#workflow"
                className="px-4 py-3 text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                Explore the 6-Step Engine
              </a>
            </div>
            <p className="text-xs text-slate-500">
              Uses CAT 2026 pattern and admission policies as reference until official CAT 2027 notifications release.
            </p>
          </div>

          <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[420px] rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
            <img
              src={GENERATED_IMAGES.ahmedabad}
              alt="Red-brick modernist Indian management institute campus courtyard in morning sunlight"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex flex-col justify-end p-6 lg:p-8 text-white">
              <p className="text-xs font-medium text-teal-200 mb-1">
                Dual Optimization · Score + Shortlist
              </p>
              <p className="text-lg font-medium leading-snug max-w-md">
                A 99.5 percentile does not guarantee identical calls across IIM Ahmedabad, Bangalore, Calcutta, and Indore.
              </p>
            </div>
          </div>
        </section>

        {/* Full-width 4-column summary strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {[
            { label: 'Specialized Agents', value: '15', note: 'Central Strategy Orchestrator' },
            { label: 'Target Tracks', value: '90–99.9+', note: 'Percentile calibrated' },
            { label: 'B-School Models', value: '8', note: 'Separate composite formulas' },
            { label: 'Reference Cycle', value: 'CAT 2026', note: 'Updates when 2027 releases' },
          ].map((item) => (
            <div key={item.label} className="py-6 lg:px-6 first:lg:pl-0 last:lg:pr-0">
              <div className="text-xs text-slate-500 mb-1">{item.label}</div>
              <div className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
                {item.value}
              </div>
              <div className="text-xs text-slate-500 mt-1">{item.note}</div>
            </div>
          ))}
        </section>

        {/* 6-Step Workflow */}
        <section id="workflow" className="space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#0f766e] mb-2">Workflow Architecture</p>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
              From baseline diagnostic to interview room readiness
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">{item.step}</span>
                  <h3 className="text-lg font-semibold text-slate-900 mt-2 mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* IIM Campus Preview Split */}
        <section id="colleges" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[
            {
              title: 'IIM Ahmedabad',
              desc: 'Application Rating integrates 10th, 12th, graduation scores, and stream diversity before shortlisting.',
              img: GENERATED_IMAGES.ahmedabad,
              alt: 'IIM Ahmedabad inspired red-brick courtyard architecture',
            },
            {
              title: 'IIM Bangalore',
              desc: 'Consistent academic record and 24–36 months of work experience strongly shift required percentile.',
              img: GENERATED_IMAGES.bangalore,
              alt: 'IIM Bangalore inspired granite pergola corridor',
            },
            {
              title: 'IIM Calcutta',
              desc: 'Prioritizes raw CAT score in shortlisting with high points for 80%+ in 10th and 12th boards.',
              img: GENERATED_IMAGES.calcutta,
              alt: 'IIM Calcutta inspired lakeside campus at dusk',
            },
          ].map((c) => (
            <div key={c.title} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                <img
                  src={c.img}
                  alt={c.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1">
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{c.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{c.desc}</p>
              </div>
            </div>
          ))}
        </section>

        {/* 15 Specialized Agents Preview */}
        <section id="agents" className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#0f766e] mb-2">Multi-Agent System</p>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
                15 specialized agents, one Strategy Orchestrator
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-sm">
              Every recommendation flows into your workspace with autonomous strategy proposals awaiting your approval.
            </p>
          </div>
          <div className="border border-slate-200 rounded-xl bg-white divide-y divide-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
              {SPECIALIZED_AGENTS.slice(0, 6).map((agent) => (
                <div key={agent.id} className="p-5">
                  <div className="text-xs text-slate-500 font-mono tabular-nums mb-1">
                    Agent {String(agent.id).padStart(2, '0')} · {agent.category}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mb-1">{agent.name}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{agent.responsibility}</p>
                </div>
              ))}
            </div>
            <div className="p-5 flex flex-wrap items-center justify-between gap-4 bg-slate-50/70">
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <Compass className="w-4 h-4 text-[#0f766e]" />
                <span>
                  Plus 9 more agents: QA Expert, Question Generator, PYQ Intel, Mock Test, Analytics, Weakness Detector, Revision, IIM Predictor, and WAT-PI Coach.
                </span>
              </div>
              <button
                onClick={handleLogin}
                className="text-sm font-semibold text-[#0f766e] hover:text-[#115e59] whitespace-nowrap cursor-pointer"
              >
                Open Full Console
              </button>
            </div>
          </div>
        </section>

        {/* Roadmap Anchor */}
        <section id="roadmap" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-slate-900 text-white rounded-xl p-8 lg:p-12">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-medium text-teal-300">January 2027 – March 2028</p>
            <h2 className="text-3xl font-semibold tracking-tight">
              Structured preparation across seven deliberate phases
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              Begin with Foundation and Concept Mastery, transition into CAT-level PYQs and
              performance-calibrated full mocks, and carry momentum directly into WAT-PI admission
              preparation once CAT concludes.
            </p>
            <div className="pt-2 flex flex-wrap gap-6 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                Cloud-synced across sessions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                Adaptive student-approved plans
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                Private per-aspirant workspace
              </span>
            </div>
          </div>
          <div className="lg:col-span-5 flex lg:justify-end">
            <button
              onClick={handleLogin}
              disabled={signingIn}
              className="px-6 py-3.5 text-sm font-semibold bg-[#0f766e] hover:bg-[#115e59] text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              Configure Your CAT 2027 Plan
            </button>
          </div>
        </section>
      </main>

      <footer className="w-full max-w-[1280px] mx-auto px-6 lg:px-10 py-8 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
        <span>CAT Strategy AI 2027 · Independent preparation workspace</span>
        <span>Reference patterns based on CAT 2026 published data until CAT 2027 releases.</span>
      </footer>
    </div>
  );
}
