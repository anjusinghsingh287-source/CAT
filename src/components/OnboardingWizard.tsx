import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import {
  CurrentLevel,
  Gender,
  GraduationStream,
  OperatingMode,
  PlatformScope,
  PreparationDepth,
  ReservationCategory,
  TargetPercentile,
  UsageMode,
  UserProfile,
} from '../types/cat';
import { getTodayIso } from '../lib/iimEngine';

interface OnboardingWizardProps {
  initialDisplayName: string;
  existingProfile?: UserProfile | null;
  onSave: (profile: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onCancel?: () => void;
}

export function OnboardingWizard({
  initialDisplayName,
  existingProfile,
  onSave,
  onCancel,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Section 9 Configuration
  const [usageMode, setUsageMode] = useState<UsageMode>(existingProfile?.usageMode ?? 'personal');
  const [platformScope, setPlatformScope] = useState<PlatformScope>(
    existingProfile?.platformScope ?? 'web'
  );
  const [operatingMode, setOperatingMode] = useState<OperatingMode>(
    existingProfile?.operatingMode ?? 'autonomous_approval'
  );
  const [targetPercentile, setTargetPercentile] = useState<TargetPercentile>(
    existingProfile?.targetPercentile ?? '99+'
  );
  const [preparationDepth, setPreparationDepth] = useState<PreparationDepth>(
    existingProfile?.preparationDepth ?? 'complete'
  );

  // Section 2 Step 1 — Aspirant Profile
  const [displayName, setDisplayName] = useState(
    existingProfile?.displayName ?? (initialDisplayName || 'CAT Aspirant')
  );
  const [currentLevel, setCurrentLevel] = useState<CurrentLevel>(
    existingProfile?.currentLevel ?? 'beginner'
  );
  const [graduationStream, setGraduationStream] = useState<GraduationStream>(
    existingProfile?.graduationStream ?? 'engineering'
  );
  const [category, setCategory] = useState<ReservationCategory>(
    existingProfile?.category ?? 'general'
  );
  const [gender, setGender] = useState<Gender>(existingProfile?.gender ?? 'male');
  const [tenthPercent, setTenthPercent] = useState(existingProfile?.tenthPercent ?? 88);
  const [twelfthPercent, setTwelfthPercent] = useState(existingProfile?.twelfthPercent ?? 86);
  const [graduationPercent, setGraduationPercent] = useState(
    existingProfile?.graduationPercent ?? 78
  );
  const [workExMonths, setWorkExMonths] = useState(existingProfile?.workExMonths ?? 18);
  const [dailyStudyHours, setDailyStudyHours] = useState(existingProfile?.dailyStudyHours ?? 4);

  const handleSubmit = async () => {
    setError(null);
    if (!displayName.trim()) {
      setError('Please enter your name.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        displayName: displayName.trim(),
        usageMode,
        platformScope,
        operatingMode,
        targetPercentile,
        preparationDepth,
        currentLevel,
        graduationStream,
        category,
        gender,
        tenthPercent: Number(tenthPercent),
        twelfthPercent: Number(twelfthPercent),
        graduationPercent: Number(graduationPercent),
        workExMonths: Math.round(Number(workExMonths)),
        dailyStudyHours: Number(dailyStudyHours),
        studyStreak: existingProfile?.studyStreak ?? 0,
        preparationProgress: existingProfile?.preparationProgress ?? 0,
        lastActiveDate: existingProfile?.lastActiveDate ?? getTodayIso(),
        diagnosticCompleted: existingProfile?.diagnosticCompleted ?? false,
        onboardingCompleted: true,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save your profile.');
    } finally {
      setSaving(false);
    }
  };

  const optionBtnClass = (active: boolean) =>
    `px-3.5 py-2.5 text-left rounded-lg border text-sm transition-colors cursor-pointer ${
      active
        ? 'border-[#0f766e] bg-[#f0fdfa] text-[#0f766e] font-medium'
        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
    }`;

  return (
    <div className="min-h-screen bg-[#f8fafc] py-10 px-6 flex items-start justify-center">
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-[#0f766e] mb-1">
              {existingProfile ? 'Update Strategy Configuration' : 'Step 1 of 2 · Configure CAT Strategy AI 2027'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              {step === 1 ? 'Configure your strategy engine' : 'Build your aspirant profile'}
            </h1>
          </div>
          <div className="text-xs font-mono text-slate-500 tabular-nums">
            {step} / 2
          </div>
        </div>

        {error && (
          <div className="mt-6 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {step === 1 ? (
          <div className="mt-8 space-y-7">
            <div>
              <label className="block text-sm font-medium text-slate-900 mb-2.5">
                1. Who will use this platform?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'personal', label: 'Only my CAT prep' },
                  { id: 'saas', label: 'Multiple aspirants (SaaS)' },
                  { id: 'both', label: 'Personal + multiple' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setUsageMode(opt.id as UsageMode)}
                    className={optionBtnClass(usageMode === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-900 mb-2.5">
                2. Target platform focus
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'web', label: 'Web application' },
                  { id: 'web_mobile', label: 'Web + Android + iOS' },
                  { id: 'all', label: 'All including desktop' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlatformScope(opt.id as PlatformScope)}
                    className={optionBtnClass(platformScope === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-900 mb-2.5">
                3. AI operating mode
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'manual', label: 'Manual control' },
                  { id: 'ai_assisted', label: 'AI-assisted' },
                  { id: 'autonomous_approval', label: 'Autonomous with approval' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOperatingMode(opt.id as OperatingMode)}
                    className={optionBtnClass(operatingMode === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-900 mb-2.5">
                4. Target CAT 2027 percentile
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(['90+', '95+', '99+', '99.9+'] as TargetPercentile[]).map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setTargetPercentile(pct)}
                    className={`${optionBtnClass(targetPercentile === pct)} font-mono tabular-nums text-center`}
                  >
                    {pct}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-900 mb-2.5">
                5. Preparation depth
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'foundation', label: 'Foundation only' },
                  { id: 'complete', label: 'Complete (beginner to adv.)' },
                  { id: 'advanced', label: 'Advanced (top IIM focus)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreparationDepth(opt.id as PreparationDepth)}
                    className={optionBtnClass(preparationDepth === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
              {onCancel ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              ) : (
                <span className="text-xs text-slate-500">You can adjust these settings anytime.</span>
              )}
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Continue to Profile
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Display name
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Current preparation level
                </label>
                <select
                  value={currentLevel}
                  onChange={(e) => setCurrentLevel(e.target.value as CurrentLevel)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                >
                  <option value="beginner">Beginner — starting fresh</option>
                  <option value="intermediate">Intermediate — basics covered</option>
                  <option value="advanced">Advanced — repeater / mock stage</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Graduation stream
                </label>
                <select
                  value={graduationStream}
                  onChange={(e) => setGraduationStream(e.target.value as GraduationStream)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                >
                  <option value="engineering">Engineering / Tech</option>
                  <option value="commerce">Commerce / CA / Finance</option>
                  <option value="arts">Arts / Humanities</option>
                  <option value="science">Pure Sciences</option>
                  <option value="management">BBA / Management</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReservationCategory)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                >
                  <option value="general">General</option>
                  <option value="ews">EWS</option>
                  <option value="obc_ncl">OBC-NCL</option>
                  <option value="sc">SC</option>
                  <option value="st">ST</option>
                  <option value="pwd">PwD</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Gender (for diversity scoring)
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Class 10 percentage (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={tenthPercent}
                  onChange={(e) => setTenthPercent(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Class 12 percentage (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={twelfthPercent}
                  onChange={(e) => setTwelfthPercent(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Graduation percentage (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={graduationPercent}
                  onChange={(e) => setGraduationPercent(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Work experience (months)
                </label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  step={1}
                  value={workExMonths}
                  onChange={(e) => setWorkExMonths(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Daily study commitment (hours/day)
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  step={0.5}
                  value={dailyStudyHours}
                  onChange={(e) => setDailyStudyHours(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0f766e] hover:bg-[#115e59] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                {saving
                  ? 'Saving...'
                  : existingProfile
                  ? 'Save Profile Updates'
                  : 'Finalize CAT Strategy AI 2027'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
