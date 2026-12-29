import { useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { AssessmentRecord, SPECIALIZED_AGENTS, SpecializedAgent, UserProfile } from '../types/cat';

interface AgentsConsoleViewProps {
  profile: UserProfile;
  assessments: AssessmentRecord[];
}

interface ChatTurn {
  role: 'user' | 'agent';
  agentName: string;
  text: string;
}

export function AgentsConsoleView({ profile, assessments }: AgentsConsoleViewProps) {
  const [selectedAgent, setSelectedAgent] = useState<SpecializedAgent>(SPECIALIZED_AGENTS[3]);
  const [category, setCategory] = useState<'ALL' | SpecializedAgent['category']>('ALL');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Record<string, ChatTurn[]>>({});

  const filteredAgents = SPECIALIZED_AGENTS.filter((a) =>
    category === 'ALL' ? true : a.category === category
  );

  const activeTurns = history[selectedAgent.slug] || [];

  const sendMessage = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;
    setError(null);
    setSending(true);
    setInput('');

    const contextSummary = assessments.length
      ? `${assessments.length} tests taken; latest ${assessments[0].estimatedPercentile}%ile (${assessments[0].accuracyPercent}% accuracy); weak topics: ${assessments[0].weakTopics.join(', ') || 'none'}.`
      : 'Baseline starting state (no diagnostics completed yet).';

    setHistory((prev) => ({
      ...prev,
      [selectedAgent.slug]: [
        ...(prev[selectedAgent.slug] || []),
        { role: 'user', agentName: profile.displayName, text },
      ],
    }));

    try {
      const resp = await fetch('/api/ai/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentSlug: selectedAgent.slug,
          message: text,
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
          contextSummary,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Agent consultation failed.');

      setHistory((prev) => ({
        ...prev,
        [selectedAgent.slug]: [
          ...(prev[selectedAgent.slug] || []),
          { role: 'agent', agentName: selectedAgent.name, text: data.reply },
        ],
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to reach agent.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: 15 Agents Directory */}
      <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 space-y-3">
          <div>
            <p className="text-xs font-medium text-[#0f766e]">Multi-Agent Console</p>
            <h2 className="text-lg font-semibold text-slate-900">15 Specialized Agents</h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'Profiling', 'Section Experts', 'Testing & PYQ', 'Analytics', 'Admissions'] as const).map(
              (c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer transition-colors ${
                    category === c
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {c}
                </button>
              )
            )}
          </div>
        </div>
        <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
          {filteredAgents.map((agent) => {
            const active = selectedAgent.slug === agent.slug;
            return (
              <button
                key={agent.id}
                onClick={() => setSelectedAgent(agent)}
                className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer ${
                  active ? 'bg-[#f0fdfa]' : 'hover:bg-slate-50'
                }`}
              >
                <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {String(agent.id).padStart(2, '0')} · {agent.category}
                </div>
                <div
                  className={`text-sm font-semibold mt-0.5 ${
                    active ? 'text-[#0f766e]' : 'text-slate-900'
                  }`}
                >
                  {agent.name}
                </div>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {agent.responsibility}
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right: Consultation Workspace */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col min-h-[560px]">
        <div className="p-6 border-b border-slate-100">
          <div className="text-xs font-mono text-slate-500">
            Agent {String(selectedAgent.id).padStart(2, '0')} · {selectedAgent.category}
          </div>
          <h3 className="text-xl font-semibold text-slate-900 mt-0.5">{selectedAgent.name}</h3>
          <p className="text-sm text-slate-600 mt-1">{selectedAgent.responsibility}</p>
        </div>

        <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[420px]">
          {activeTurns.length === 0 ? (
            <div className="py-10 space-y-4 text-center">
              <p className="text-sm text-slate-500">
                This agent automatically receives your academic profile, target percentile ({profile.targetPercentile}), and latest assessment summary.
              </p>
              <button
                onClick={() => sendMessage(selectedAgent.samplePrompt)}
                disabled={sending}
                className="px-4 py-2.5 text-xs font-medium text-[#0f766e] bg-[#f0fdfa] border border-[#0f766e]/25 hover:bg-teal-100/60 rounded-lg transition-colors cursor-pointer"
              >
                Try: &ldquo;{selectedAgent.samplePrompt}&rdquo;
              </button>
            </div>
          ) : (
            activeTurns.map((turn, i) => (
              <div
                key={i}
                className={`p-4 rounded-xl text-sm leading-relaxed whitespace-pre-line ${
                  turn.role === 'user'
                    ? 'bg-slate-900 text-white ml-8'
                    : 'bg-slate-50 text-slate-800 border border-slate-200 mr-8'
                }`}
              >
                <div
                  className={`text-[11px] font-medium mb-1 ${
                    turn.role === 'user' ? 'text-slate-300' : 'text-[#0f766e]'
                  }`}
                >
                  {turn.agentName}
                </div>
                {turn.text}
              </div>
            ))
          )}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0f766e]" />
              {selectedAgent.name} is preparing your response...
            </div>
          )}
        </div>

        {error && (
          <div className="mx-6 mb-2 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-4 border-t border-slate-100 flex items-center gap-2.5"
        >
          <input
            type="text"
            maxLength={2000}
            placeholder={`Ask ${selectedAgent.name}...`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0f766e]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </section>
    </div>
  );
}
