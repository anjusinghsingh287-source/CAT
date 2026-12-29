import { ReservationCategory, UserProfile } from '../types/cat';

export interface IimCollegeEstimate {
  id: string;
  name: string;
  shortName: string;
  location: string;
  categoryLabel: 'BLACKI' | 'New IIM' | 'Non-IIM Peer';
  imageUrl?: string;
  catWeight: number;
  academicsWeight: number;
  workExWeight: number;
  diversityWeight: number;
  compositeScore: number;
  requiredPercentile: number;
  sectionalCutoff: string;
  likelihood: 'Strong' | 'Competitive' | 'Reach' | 'Stretch';
  gapPercentiles: number;
  policyNote: string;
  policyUrl: string;
}

const CATEGORY_RELAXATION: Record<ReservationCategory, number> = {
  general: 0,
  ews: 2.0,
  obc_ncl: 4.5,
  sc: 14.0,
  st: 22.0,
  pwd: 23.0,
};

function clamp(num: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, num));
}

function round1(num: number): number {
  return Math.round(num * 10) / 10;
}

function workExScore(months: number, peakStart = 24, peakEnd = 36): number {
  if (months < 6) return 0;
  if (months <= peakStart) return clamp((months / peakStart) * 85, 0, 85);
  if (months <= peakEnd) return 100;
  if (months <= 48) return 85;
  if (months <= 60) return 65;
  return 45;
}

function academicBand(pct: number): number {
  if (pct >= 90) return 100;
  if (pct >= 85) return 88;
  if (pct >= 80) return 75;
  if (pct >= 75) return 62;
  if (pct >= 70) return 50;
  return 35;
}

export function targetPercentileToNumber(target: string): number {
  switch (target) {
    case '99.9+':
      return 99.9;
    case '99+':
      return 99.1;
    case '95+':
      return 95.5;
    default:
      return 91.0;
  }
}

export function calculateIimEstimates(
  profile: UserProfile,
  projectedPercentile: number
): IimCollegeEstimate[] {
  const isNonEngineer = profile.graduationStream !== 'engineering';
  const isFemaleOrOther = profile.gender !== 'male';
  const relaxation = CATEGORY_RELAXATION[profile.category] ?? 0;

  const acad10 = academicBand(profile.tenthPercent);
  const acad12 = academicBand(profile.twelfthPercent);
  const acadGrad = academicBand(profile.graduationPercent);
  const acadComposite = acad10 * 0.35 + acad12 * 0.35 + acadGrad * 0.3;
  const workScore = workExScore(profile.workExMonths);
  const genderDiv = isFemaleOrOther ? 100 : 0;
  const acadDiv = isNonEngineer ? 100 : 0;
  const combinedDiv = genderDiv * 0.55 + acadDiv * 0.45;

  const models = [
    {
      id: 'iim-a',
      name: 'IIM Ahmedabad',
      shortName: 'IIM-A',
      location: 'Ahmedabad, Gujarat',
      categoryLabel: 'BLACKI' as const,
      imageUrl: '/src/assets/images/iim_campus_hero_1798455859783.jpg',
      catWeight: 65,
      academicsWeight: 35,
      workExWeight: 0,
      diversityWeight: 0,
      baseGeneralCutoff: isNonEngineer ? 99.1 : 99.6,
      sectional: '70 / 70 / 70 (min ref.)',
      policyNote:
        'Application Rating (AR) weighs 10th, 12th, graduation marks and academic stream strongly before CAT shortlist stage.',
      policyUrl: 'https://iima.ac.in',
    },
    {
      id: 'iim-b',
      name: 'IIM Bangalore',
      shortName: 'IIM-B',
      location: 'Bengaluru, Karnataka',
      categoryLabel: 'BLACKI' as const,
      imageUrl: '/src/assets/images/iim_bangalore_arch_1798455859777.jpg',
      catWeight: 55,
      academicsWeight: 30,
      workExWeight: 10,
      diversityWeight: 5,
      baseGeneralCutoff: isFemaleOrOther ? 98.8 : 99.4,
      sectional: '75 / 75 / 80 (min ref.)',
      policyNote:
        'Heavily rewards sustained academic consistency (10th/12th/UG) and quality full-time work experience (24–36 months peak).',
      policyUrl: 'https://www.iimb.ac.in',
    },
    {
      id: 'iim-c',
      name: 'IIM Calcutta',
      shortName: 'IIM-C',
      location: 'Kolkata, West Bengal',
      categoryLabel: 'BLACKI' as const,
      imageUrl: '/src/assets/images/iim_calcutta_lake_1798455859465.jpg',
      catWeight: 56,
      academicsWeight: 25,
      workExWeight: 15,
      diversityWeight: 4,
      baseGeneralCutoff: isFemaleOrOther ? 99.4 : 99.7,
      sectional: '80 / 80 / 75 (min ref.)',
      policyNote:
        'Prioritizes raw CAT score in shortlisting; gives high points for 80%+ in 10th and 12th with no UG weight in initial shortlist.',
      policyUrl: 'https://www.iimcal.ac.in',
    },
    {
      id: 'iim-l',
      name: 'IIM Lucknow',
      shortName: 'IIM-L',
      location: 'Lucknow, Uttar Pradesh',
      categoryLabel: 'BLACKI' as const,
      catWeight: 60,
      academicsWeight: 20,
      workExWeight: 10,
      diversityWeight: 10,
      baseGeneralCutoff: isNonEngineer || isFemaleOrOther ? 98.0 : 99.2,
      sectional: '85 / 85 / 85 (min ref.)',
      policyNote:
        'Balanced CAT weight paired with explicit academic and gender diversity points for shortlisting.',
      policyUrl: 'https://www.iiml.ac.in',
    },
    {
      id: 'iim-k',
      name: 'IIM Kozhikode',
      shortName: 'IIM-K',
      location: 'Kozhikode, Kerala',
      categoryLabel: 'BLACKI' as const,
      catWeight: 45,
      academicsWeight: 35,
      workExWeight: 5,
      diversityWeight: 15,
      baseGeneralCutoff: isFemaleOrOther || isNonEngineer ? 97.4 : 98.9,
      sectional: '75 / 75 / 75 (min ref.)',
      policyNote:
        'Strong gender and academic diversity allocation makes it highly favorable for high-scoring non-engineers and women candidates.',
      policyUrl: 'https://www.iimk.ac.in',
    },
    {
      id: 'iim-i',
      name: 'IIM Indore',
      shortName: 'IIM-I',
      location: 'Indore, Madhya Pradesh',
      categoryLabel: 'BLACKI' as const,
      catWeight: 39,
      academicsWeight: 53,
      workExWeight: 0,
      diversityWeight: 8,
      baseGeneralCutoff: acadComposite >= 85 ? 97.6 : 99.1,
      sectional: '80 / 80 / 80 (min ref.)',
      policyNote:
        'Highest weightage on Class 10 and Class 12 marks among older IIMs; strong school academics significantly lower the required CAT score.',
      policyUrl: 'https://www.iimidr.ac.in',
    },
    {
      id: 'iim-amritsar',
      name: 'IIM Amritsar',
      shortName: 'IIM-AMR',
      location: 'Amritsar, Punjab',
      categoryLabel: 'New IIM' as const,
      catWeight: 60,
      academicsWeight: 20,
      workExWeight: 10,
      diversityWeight: 10,
      baseGeneralCutoff: isFemaleOrOther ? 91.5 : 93.8,
      sectional: '70 / 70 / 70 (min ref.)',
      policyNote:
        'Uses sectional CAT performance, academic marks, work experience, and diversity factors in its separate shortlist calculation.',
      policyUrl: 'https://www.iimamritsar.ac.in',
    },
    {
      id: 'fms-delhi',
      name: 'FMS Delhi',
      shortName: 'FMS',
      location: 'New Delhi',
      categoryLabel: 'Non-IIM Peer' as const,
      catWeight: 95,
      academicsWeight: 0,
      workExWeight: 0,
      diversityWeight: 5,
      baseGeneralCutoff: isFemaleOrOther ? 99.0 : 99.5,
      sectional: 'VARC weighted 40%',
      policyNote:
        'Almost pure CAT performance shortlisting (extra weight on VARC) with an exceptionally strong ROI profile.',
      policyUrl: 'https://fms.edu',
    },
  ];

  return models.map((m) => {
    const academicPenalty =
      m.academicsWeight >= 30 && acadComposite < 70
        ? 0.9
        : m.academicsWeight >= 30 && acadComposite >= 88
        ? -0.45
        : 0;
    const workExBonus =
      m.workExWeight >= 10 && profile.workExMonths >= 18 && profile.workExMonths <= 36 ? -0.35 : 0;

    const requiredPercentile = clamp(
      round1(m.baseGeneralCutoff - relaxation + academicPenalty + workExBonus),
      55,
      99.85
    );

    const catScoreNormalized = clamp((projectedPercentile / 100) * 100, 0, 100);
    const compositeScore = round1(
      (catScoreNormalized * m.catWeight +
        acadComposite * m.academicsWeight +
        workScore * m.workExWeight +
        combinedDiv * m.diversityWeight) /
        100
    );

    const gap = round1(projectedPercentile - requiredPercentile);
    let likelihood: IimCollegeEstimate['likelihood'] = 'Stretch';
    if (gap >= 0.4) likelihood = 'Strong';
    else if (gap >= -0.6) likelihood = 'Competitive';
    else if (gap >= -2.2) likelihood = 'Reach';

    return {
      id: m.id,
      name: m.name,
      shortName: m.shortName,
      location: m.location,
      categoryLabel: m.categoryLabel,
      imageUrl: m.imageUrl,
      catWeight: m.catWeight,
      academicsWeight: m.academicsWeight,
      workExWeight: m.workExWeight,
      diversityWeight: m.diversityWeight,
      compositeScore,
      requiredPercentile,
      sectionalCutoff: m.sectional,
      likelihood,
      gapPercentiles: gap,
      policyNote: m.policyNote,
      policyUrl: m.policyUrl,
    };
  });
}

export function estimatePercentileFromRaw(rawScore: number, totalQuestions: number): number {
  const maxPossible = totalQuestions * 3;
  if (maxPossible <= 0) return 0;
  const pct = rawScore / maxPossible;
  if (pct >= 0.62) return 99.6;
  if (pct >= 0.54) return 99.1;
  if (pct >= 0.46) return 97.4;
  if (pct >= 0.39) return 94.5;
  if (pct >= 0.32) return 89.2;
  if (pct >= 0.25) return 81.5;
  if (pct >= 0.18) return 71.0;
  if (pct >= 0.1) return 56.5;
  return clamp(Math.round(pct * 450), 15, 45);
}

export function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
